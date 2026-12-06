/**
 * A3 - CWE-290 / CWE-348 (spoofable client IP).
 *
 * `TRUST_PROXY=true` makes Express trust EVERY hop: req.ip becomes the left-most
 * X-Forwarded-For entry, which the client writes. It is now refused (app.ts and
 * bootGuard share config/trustProxy.ts): trust proxy stays OFF and a critical
 * line is logged, so rotating or forging X-Forwarded-For changes nothing.
 */
import request from "supertest";

async function freshApp(env: Record<string, string>) {
    const saved: Record<string, string | undefined> = {};
    for (const [k, v] of Object.entries(env)) { saved[k] = process.env[k]; process.env[k] = v; }
    vi.resetModules();
    const { logger } = await import("../../../src/utils/logger");
    const crit = vi.spyOn(logger, "critical").mockImplementation((() => Promise.resolve()) as never);
    const mod = await import("../../../src/app");
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    return { app: mod.default, crit };
}

describe("TRUST_PROXY=true is refused", () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.resetModules();
    });

    it("rotating X-Forwarded-For does NOT defeat the default per-IP limiter (max 3)", async () => {
        const { app, crit } = await freshApp({ TRUST_PROXY: "true", RATE_LIMIT_MAX: "3", RATE_LIMIT_WINDOW_MS: "60000" });
        const same: number[] = [];
        for (let i = 0; i < 6; i++) same.push((await request(app).get("/api/v1/nope").set("X-Forwarded-For", "198.51.100.1")).status);
        const rotated: number[] = [];
        for (let i = 0; i < 6; i++) rotated.push((await request(app).get("/api/v1/nope").set("X-Forwarded-For", `198.51.100.${10 + i}`)).status);
        expect(same.filter((s) => s === 429).length).toBeGreaterThan(0); // control: limiter works
        expect(rotated.filter((s) => s === 429).length).toBeGreaterThan(0); // was: never limited
        expect(crit).toHaveBeenCalled();
        expect(String(crit.mock.calls[0][0])).toContain("TRUST_PROXY=true");
    });

    it("a forged X-Forwarded-For does not satisfy ALLOWED_IPS", async () => {
        const { app } = await freshApp({ TRUST_PROXY: "true", ENABLE_IP_FILTER: "true", ALLOWED_IPS: "203.0.113.7" });
        const plain = await request(app).get("/api/v1/nope");
        const forged = await request(app).get("/api/v1/nope").set("X-Forwarded-For", "203.0.113.7");
        expect(plain.status).toBe(403); // control: filter is on
        expect(forged.status).toBe(403); // was: admitted (404 = reached routing)
    });

    it("a wide CIDR is refused the same way", async () => {
        const { app, crit } = await freshApp({ TRUST_PROXY: "0.0.0.0/0", ENABLE_IP_FILTER: "true", ALLOWED_IPS: "203.0.113.7" });
        const forged = await request(app).get("/api/v1/nope").set("X-Forwarded-For", "203.0.113.7");
        expect(forged.status).toBe(403);
        expect(crit).toHaveBeenCalled();
    });

    it("control: TRUST_PROXY=1 (hop count) is NOT bypassable by a prepended XFF entry", async () => {
        const { app, crit } = await freshApp({ TRUST_PROXY: "1", RATE_LIMIT_MAX: "3", RATE_LIMIT_WINDOW_MS: "60000" });
        const s: number[] = [];
        for (let i = 0; i < 6; i++) s.push((await request(app).get("/api/v1/nope").set("X-Forwarded-For", `198.51.100.${50 + i}, 192.0.2.1`)).status);
        expect(s.filter((x) => x === 429).length).toBeGreaterThan(0);
        expect(crit).not.toHaveBeenCalled();
    });

    it("an explicit address list is honoured and not logged as refused", async () => {
        const { app, crit } = await freshApp({ TRUST_PROXY: "loopback, ::1, 127.0.0.1" });
        expect((await request(app).get("/api/v1/health/live")).status).toBeLessThan(500);
        expect(crit).not.toHaveBeenCalled();
    });

    it("an unset or false value leaves trust proxy off", async () => {
        const { app, crit } = await freshApp({ TRUST_PROXY: "false" });
        expect(app.get("trust proxy")).toBe(false);
        expect(crit).not.toHaveBeenCalled();
    });
});
