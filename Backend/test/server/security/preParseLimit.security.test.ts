/**
 * B1 - CWE-770 / CWE-400 / CWE-779: body work used to happen BEFORE throttling.
 *
 * Step 2a (pre-parse per-IP limiter) now sits above Traceability and the body
 * parsers, so a client that is already refused costs ~nothing: no body parse, no
 * Complete line, no audit row, a bounded log line, and a request id for
 * correlation. Token-less POSTs (CSRF would refuse them at step 9) are counted.
 */
import request from "supertest";

async function freshApp(env: Record<string, string>) {
    const saved: Record<string, string | undefined> = {};
    for (const [k, v] of Object.entries(env)) { saved[k] = process.env[k]; process.env[k] = v; }
    vi.resetModules();
    const mod = await import("../../../src/app");
    const { logger } = await import("../../../src/utils/logger");
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    return { app: mod.default, logger };
}

describe("pre-parse limiter (step 2a)", () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.resetModules();
    });

    it("an already-throttled client's 9 MB body is neither parsed nor logged", async () => {
        const { app, logger } = await freshApp({ PRE_PARSE_RATE_LIMIT_MAX: "1", PRE_PARSE_RATE_LIMIT_WINDOW_MS: "600000" });
        const logged: { level: string; bytes: number }[] = [];
        vi.spyOn(logger, "log").mockImplementation(async (level: string, msg: unknown) => {
            logged.push({ level, bytes: String(msg).length });
        });
        await request(app).get("/api/v1/nope"); // spend the 1-request budget

        const small = performance.now();
        const r0 = await request(app).post("/api/v1/nope").set("Content-Type", "application/json").send("{}");
        const smallMs = performance.now() - small;
        expect(r0.status).toBe(429);
        expect(r0.headers["x-request-id"]).toBeTruthy();
        expect(r0.body.requestId).toBe(r0.headers["x-request-id"]);

        const depth = 4_500_000; // legal JSON, ~9 MB nested array
        const deep = "[".repeat(depth) + "]".repeat(depth);
        const t = performance.now();
        const r1 = await request(app).post("/api/v1/nope").set("Content-Type", "application/json").send(deep);
        const deepMs = performance.now() - t;

        logged.length = 0;
        const flat = JSON.stringify({ x: "~".repeat(9_000_000) });
        const r2 = await request(app).post("/api/v1/nope").set("Content-Type", "application/json").send(flat);
        const biggest = logged.length ? Math.max(...logged.map((l) => l.bytes)) : 0;

        expect([r1.status, r2.status]).toEqual([429, 429]);
        expect(deepMs).toBeLessThan(smallMs * 5 + 100);
        expect(biggest).toBeLessThan(64 * 1024);
    }, 120_000);

    it("POSTs that CSRF (step 9) would refuse are counted by the limiter", async () => {
        const { app } = await freshApp({ PRE_PARSE_RATE_LIMIT_MAX: "2", PRE_PARSE_RATE_LIMIT_WINDOW_MS: "600000" });
        const st: number[] = [];
        for (let i = 0; i < 25; i++) st.push((await request(app).post("/api/v1/auth/login").send({ userId: "x", password: "y" })).status);
        expect(st.filter((x) => x === 429).length).toBeGreaterThan(0);
        expect(st.slice(0, 2).every((x) => x === 403)).toBe(true);
    });

    it("a refused request has a request id, a Retry-After and the standard 429 envelope", async () => {
        const { app } = await freshApp({ PRE_PARSE_RATE_LIMIT_MAX: "1", PRE_PARSE_RATE_LIMIT_WINDOW_MS: "600000" });
        await request(app).get("/api/v1/nope");
        const r = await request(app).get("/api/v1/nope");
        expect(r.status).toBe(429);
        expect(Number(r.headers["retry-after"])).toBeGreaterThanOrEqual(1);
        expect(r.body).toMatchObject({ status: "error", code: 429, error: { type: "RateLimitExceeded" } });
        expect(r.body.requestId).toBe(r.headers["x-request-id"]);
    });
});
