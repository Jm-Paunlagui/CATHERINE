/**
 * B4: the Complete line of every response >= 400 carries `[RESPONSE @ <body>]`,
 * in full (no truncation), including refusals raised BEFORE the capture step
 * (CSRF 403) and bodies above the 64 KiB capture cap. Successes carry none.
 */
import express from "express";
import supertest from "supertest";
import { promises as fsp } from "fs";
import app from "../../../src/app";
import { defaultTraceability, TraceabilityMiddleware } from "../../../src/middleware/traceability/TraceabilityMiddleware";
import { defaultErrorHandler } from "../../../src/middleware/errorHandling/ErrorHandlerMiddleware";
import { defaultCompression } from "../../../src/middleware/performance/CompressionMiddleware";
import { logger } from "../../../src/utils/logger";

const L = logger as unknown as { currentLevel: number };

describe("error response logging (Complete line)", () => {
    const saved = L.currentLevel;
    let completes: string[];
    beforeEach(() => {
        L.currentLevel = 6;
        completes = [];
        const real = logger.logCompletedRequest.bind(logger);
        vi.spyOn(logger, "logCompletedRequest").mockImplementation((req, res, ms, msg) => {
            completes.push(String(msg));
            return real(req, res, ms, msg);
        });
        vi.spyOn(fsp, "appendFile").mockResolvedValue(undefined);
        vi.spyOn(fsp, "mkdir").mockResolvedValue(undefined);
        vi.spyOn(fsp, "stat").mockResolvedValue({ size: 0 } as unknown as Awaited<ReturnType<typeof fsp.stat>>);
    });
    afterEach(() => {
        L.currentLevel = saved;
        vi.restoreAllMocks();
    });

    function chain(withCompression: boolean, handler: express.RequestHandler) {
        const a = express();
        a.use(defaultTraceability.handle);
        if (withCompression) a.use(defaultCompression.handle.bind(defaultCompression));
        a.use(express.json({ limit: "1mb" }));
        a.use(defaultTraceability.logIncoming);
        a.use(defaultErrorHandler.captureResponseBody.bind(defaultErrorHandler));
        a.all("/x", handler);
        return supertest(a);
    }

    it("a 4xx route error logs its body", async () => {
        await chain(false, (_req, res) => { res.status(422).json({ status: "error", message: "bad input", code: 422 }); }).post("/x").send({ a: 1 });
        const line = completes.find((l) => l.includes("[POST @ /x]"))!;
        expect(line).toContain("[RESPONSE @ ");
        expect(line).toContain('"message":"bad input"');
    });

    it("a 200 carries no RESPONSE suffix", async () => {
        await chain(false, (_req, res) => { res.json({ ok: true, secretish: "value" }); }).post("/x").send({ a: 1 });
        const line = completes.find((l) => l.includes("[POST @ /x]"))!;
        expect(line).not.toContain("[RESPONSE @");
    });

    it("a refusal BEFORE step 10 (CSRF 403 through the real app) logs its body via the end-chunk fallback", async () => {
        const r = await supertest(app).post("/api/v1/auth/login").send({ userId: "x", password: "y" });
        expect(r.status).toBe(403);
        const line = completes.find((l) => l.includes("/api/v1/auth/login"))!;
        expect(line).toContain("[RESPONSE @ ");
        expect(line).toContain("CSRF_TOKEN_INVALID");
    });

    it("a parser 400 (malformed JSON) logs its body", async () => {
        await chain(false, (_req, res) => { res.json({ ok: true }); }).post("/x").set("Content-Type", "application/json").send("{bad json");
        const line = completes.find((l) => l.includes("[POST @ /x]"))!;
        expect(line).toContain("[RESPONSE @ ");
    });

    it.each([false, true])("a 100 KiB JSON error body appears IN FULL in the Complete line (compression=%s)", async (compress) => {
        const big = "ab".repeat(50 * 1024); // 100 KiB, above the 64 KiB capture cap
        await chain(compress, (_req, res) => { res.status(500).json({ status: "error", detail: big }); }).get("/x");
        const line = completes.find((l) => l.includes("[GET @ /x]"))!;
        expect(line).toContain(big);
        expect(line).toContain("[RESPONSE @ ");
        expect(line.endsWith("}]")).toBe(true);
    });

    it("an error body containing an e-mail is masked on the way to disk", async () => {
        const written: string[] = [];
        (fsp.appendFile as unknown as { mockImplementation: (f: (p: unknown, d: unknown) => Promise<void>) => void }).mockImplementation(async (_p, data) => {
            written.push(String(data));
        });
        await chain(false, (_req, res) => { res.status(400).json({ message: "no account for victim.person@example.com" }); }).get("/x");
        await logger.flush(5000);
        const line = written.find((w) => w.includes("[RESPONSE @"));
        expect(line).toBeDefined();
        expect(line).not.toContain("victim.person@example.com");
    });

    it("an unserialisable/absent body falls back to the placeholder, never throws", async () => {
        await chain(false, (_req, res) => { res.status(404).end(); }).get("/x");
        const line = completes.find((l) => l.includes("[GET @ /x]"))!;
        expect(line).toContain("[RESPONSE @ ");
    });
});

describe("TraceabilityMiddleware.responseBodyText", () => {
    const res = (locals: Record<string, unknown>) => ({ locals }) as unknown as import("express").Response;

    it("prefers locals.body", () => {
        expect(TraceabilityMiddleware.responseBodyText(res({ body: "captured" }), "chunk")).toBe("captured");
    });
    it("falls back to a Buffer or string end chunk, utf8", () => {
        expect(TraceabilityMiddleware.responseBodyText(res({}), Buffer.from("héllo"))).toBe("héllo");
        expect(TraceabilityMiddleware.responseBodyText(res({}), "plain")).toBe("plain");
    });
    it("falls back to the JSON stashed by the json wrapper when there is no captured body or end chunk", () => {
        expect(TraceabilityMiddleware.responseBodyText(res({ __traceResponseJson: '{"a":1}' }), undefined)).toBe('{"a":1}');
    });
    it("reports when nothing was captured", () => {
        expect(TraceabilityMiddleware.responseBodyText(res({}), undefined)).toBe(TraceabilityMiddleware.BODY_NOT_CAPTURED);
        expect(TraceabilityMiddleware.responseBodyText({} as import("express").Response, "")).toBe(TraceabilityMiddleware.BODY_NOT_CAPTURED);
    });
});
