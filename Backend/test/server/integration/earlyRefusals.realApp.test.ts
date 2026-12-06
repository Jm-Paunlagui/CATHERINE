/**
 * QA items 1 and 2 (runtime hardening 2026-12, D1/D3 through the REAL app).
 *
 * The step-2a pre-parse 429 and the SecurityFilter 414 are sent ABOVE the CORS
 * step (7). The unit suite (unit/middleware/refusalCors.test.ts) proves the
 * middleware classes in isolation; this file proves the same contract through
 * the mounted chain of src/app.ts:
 *   1. an allowed Origin gets Access-Control-Allow-Origin on both refusals, a
 *      disallowed Origin gets none;
 *   2. the 2a refusal log line written to disk carries the same request id as
 *      the response body and the X-Request-ID header.
 *
 * Each test loads a fresh app (vi.resetModules) so the 2a limiter singleton is
 * built from the env set here, not from setupEnv's unlimited value.
 */
import request from "supertest";
import { promises as fsp } from "fs";
import type { Express } from "express";

const ALLOWED = "http://localhost:3000";
const DENIED = "https://evil.example";

type FreshApp = {
    app: Express;
    logger: typeof import("../../../src/utils/logger").logger;
};

async function freshApp(env: Record<string, string>): Promise<FreshApp> {
    const saved: Record<string, string | undefined> = {};
    for (const [k, v] of Object.entries(env)) {
        saved[k] = process.env[k];
        process.env[k] = v;
    }
    vi.resetModules();
    const mod = await import("../../../src/app");
    const { logger } = await import("../../../src/utils/logger");
    for (const [k, v] of Object.entries(saved)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
    }
    return { app: mod.default, logger };
}

const PRE_PARSE_ONE = {
    PRE_PARSE_RATE_LIMIT_MAX: "1",
    PRE_PARSE_RATE_LIMIT_WINDOW_MS: "600000",
    PRE_PARSE_REFUSAL_LOG_GAP_MS: "0",
};

afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
});

describe("step-2a 429 through the real app carries CORS for an allowed Origin only", () => {
    it("allowed Origin: 429 echoes the origin and exposes X-Request-ID", async () => {
        const { app } = await freshApp(PRE_PARSE_ONE);
        await request(app).get("/api/v1/nope").set("Origin", ALLOWED); // budget spent
        const r = await request(app).get("/api/v1/nope").set("Origin", ALLOWED);
        expect(r.status).toBe(429);
        expect(r.headers["access-control-allow-origin"]).toBe(ALLOWED);
        expect(String(r.headers["access-control-expose-headers"] ?? "").toLowerCase()).toContain("x-request-id");
        expect(r.headers["retry-after"]).toBeDefined();
    });

    it("disallowed Origin: 429 carries no Access-Control-Allow-Origin", async () => {
        const { app } = await freshApp(PRE_PARSE_ONE);
        await request(app).get("/api/v1/nope").set("Origin", DENIED);
        const r = await request(app).get("/api/v1/nope").set("Origin", DENIED);
        expect(r.status).toBe(429);
        expect(r.headers["access-control-allow-origin"]).toBeUndefined();
    });
});

describe("SecurityFilter 414 through the real app carries CORS for an allowed Origin only", () => {
    const longUrl = `/api/v1/health?q=${"a".repeat(5000)}`; // > SECURITY_FILTER_MAX_URL_CHARS (4096)

    it("allowed Origin: 414 echoes the origin", async () => {
        const { app } = await freshApp({});
        const r = await request(app).get(longUrl).set("Origin", ALLOWED);
        expect(r.status).toBe(414);
        expect(r.body.error?.type).toBe("UriTooLongError");
        expect(r.headers["access-control-allow-origin"]).toBe(ALLOWED);
    });

    it("disallowed Origin: 414 carries no Access-Control-Allow-Origin", async () => {
        const { app } = await freshApp({});
        const r = await request(app).get(longUrl).set("Origin", DENIED);
        expect(r.status).toBe(414);
        expect(r.headers["access-control-allow-origin"]).toBeUndefined();
    });
});

describe("step-2a refusal log line correlates with the response", () => {
    it("the line written to disk carries the request id of the body and the X-Request-ID header", async () => {
        const { app, logger } = await freshApp(PRE_PARSE_ONE);
        logger.currentLevel = 6; // setupEnv uses LOG_LEVEL=error; the refusal is a warning
        const written: string[] = [];
        vi.spyOn(fsp, "appendFile").mockImplementation(async (_p, data) => {
            written.push(String(data));
        });
        vi.spyOn(fsp, "mkdir").mockResolvedValue(undefined);

        await request(app).get("/api/v1/nope");
        written.length = 0;
        const r = await request(app).get("/api/v1/nope");
        await logger.flush(5000);

        expect(r.status).toBe(429);
        const id = r.body.requestId;
        expect(typeof id).toBe("string");
        expect(id.length).toBeGreaterThan(0);
        expect(r.headers["x-request-id"]).toBe(id);
        const refusal = written.join("").split("\n").filter((l) => l.includes("RateLimit:pre-parse") && l.includes("Limit exceeded"));
        expect(refusal).toHaveLength(1);
        expect(refusal[0]).toContain(id);
    });
});
