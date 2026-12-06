/** B1: position and behaviour of the step-2a limiter inside the real chain. */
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

describe("step 2a position", () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.resetModules();
    });

    it("OPTIONS and health probes are exempt", async () => {
        const { app } = await freshApp({ PRE_PARSE_RATE_LIMIT_MAX: "1", PRE_PARSE_RATE_LIMIT_WINDOW_MS: "600000" });
        await request(app).get("/api/v1/nope"); // budget spent
        expect((await request(app).options("/api/v1/nope")).status).not.toBe(429);
        for (let i = 0; i < 5; i++) expect((await request(app).get("/api/v1/health/live")).status).not.toBe(429);
        expect((await request(app).get("/api/v1/nope")).status).toBe(429);
    });

    it("a 429 here writes NO Complete line (above Traceability)", async () => {
        const { app, logger } = await freshApp({ PRE_PARSE_RATE_LIMIT_MAX: "1", PRE_PARSE_RATE_LIMIT_WINDOW_MS: "600000" });
        const complete = vi.spyOn(logger, "logCompletedRequest");
        const incoming = vi.spyOn(logger, "logIncomingRequest");
        await request(app).get("/api/v1/nope");
        complete.mockClear();
        incoming.mockClear();
        const r = await request(app).get("/api/v1/nope");
        expect(r.status).toBe(429);
        expect(complete).not.toHaveBeenCalled();
        expect(incoming).not.toHaveBeenCalled();
    });

    it("sits BELOW the security filter: scanner paths are refused there first and never counted", async () => {
        const { app } = await freshApp({ PRE_PARSE_RATE_LIMIT_MAX: "2", PRE_PARSE_RATE_LIMIT_WINDOW_MS: "600000" });
        const st: number[] = [];
        for (let i = 0; i < 5; i++) st.push((await request(app).get("/.env")).status);
        expect(st.every((s) => s === 404)).toBe(true);
        // the budget (2) is still whole
        expect((await request(app).get("/api/v1/nope")).status).not.toBe(429);
        expect((await request(app).get("/api/v1/nope")).status).not.toBe(429);
        expect((await request(app).get("/api/v1/nope")).status).toBe(429);
    });

    it("suppresses per-request refusal lines under a flood and summarises them (PRE_PARSE_REFUSAL_LOG_GAP_MS)", async () => {
        const { app, logger } = await freshApp({ PRE_PARSE_RATE_LIMIT_MAX: "1", PRE_PARSE_RATE_LIMIT_WINDOW_MS: "600000", PRE_PARSE_REFUSAL_LOG_GAP_MS: "600000" });
        const warn = vi.spyOn(logger, "warning");
        await request(app).get("/api/v1/nope");
        for (let i = 0; i < 12; i++) await request(app).get("/api/v1/nope");
        const lines = warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes("RateLimit:pre-parse"));
        expect(lines.filter((l) => l.includes("Limit exceeded"))).toHaveLength(1);
    });

    it("PRE_PARSE_REFUSAL_LOG_GAP_MS=0 logs every refusal", async () => {
        const { app, logger } = await freshApp({ PRE_PARSE_RATE_LIMIT_MAX: "1", PRE_PARSE_RATE_LIMIT_WINDOW_MS: "600000", PRE_PARSE_REFUSAL_LOG_GAP_MS: "0" });
        const warn = vi.spyOn(logger, "warning");
        await request(app).get("/api/v1/nope");
        for (let i = 0; i < 4; i++) await request(app).get("/api/v1/nope");
        expect(warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes("Limit exceeded"))).toHaveLength(4);
    });
});
