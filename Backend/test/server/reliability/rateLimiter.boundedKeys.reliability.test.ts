/**
 * A4 / A6: the global rate limiter store is bounded under a unique-IP flood,
 * fails open at the cap, and clearKey really frees a client. In cluster mode the
 * primary's overflow answer falls back to the SAME capped local store.
 */
import { RateLimiterMiddleware, defaultRateLimiter } from "../../../src/middleware/security/RateLimiterMiddleware";
import { RATE_LIMIT_DEFAULTS } from "../../../src/constants/rateLimits";
import { clusterRpc } from "../../../src/utils/cluster/ClusterRpcClient";
import { logger } from "../../../src/utils/logger";

function mockReq(ip: string) {
    return { ip, path: "/api/v1/auth/me", method: "GET", headers: {}, socket: {} } as never;
}
function mockRes() {
    const r = { setHeader() {}, status() { return this; }, json() { return this; }, once() {}, locals: {} };
    return r as never;
}

describe("rate limiter key cap", () => {
    beforeEach(() => {
        vi.spyOn(logger, "debug").mockImplementation((() => {}) as never);
        vi.spyOn(logger, "warning").mockImplementation((() => {}) as never);
    });
    afterEach(() => vi.restoreAllMocks());

    it("the global limiter carries the shared cap", () => {
        expect(defaultRateLimiter._maxKeys).toBe(RATE_LIMIT_DEFAULTS.MAX_KEYS);
        expect(defaultRateLimiter._maxKeys).toBeGreaterThan(0);
    });

    it("a 1500-address flood (distinct /64s) leaves <= maxKeys keys and fails open", () => {
        const limiter = new RateLimiterMiddleware({ label: "rel:cap", max: 100, windowMs: 900_000, maxKeys: 1000 });
        let passed = 0;
        for (let i = 0; i < 1500; i++) {
            limiter.handle(mockReq(`2001:db8:${(i >>> 8).toString(16)}:${(i & 255).toString(16)}::1`), mockRes(), () => passed++);
        }
        expect(limiter._store.keys().length).toBeLessThanOrEqual(limiter._maxKeys);
        expect(passed).toBe(1500); // past the cap the limiter admits uncounted, never refuses
        expect((logger.warning as unknown as { mock: { calls: unknown[][] } }).mock.calls.some((c) => String(c[0]).includes("store is full"))).toBe(true);
        limiter._counter.close();
    });

    it("the same /64 flood stays at one key however many interface ids it rotates", () => {
        const limiter = new RateLimiterMiddleware({ label: "rel:v6", max: 1000, windowMs: 900_000, maxKeys: 1000 });
        for (let i = 0; i < 5000; i++) limiter.handle(mockReq(`2001:db8:0:1:${(i & 0xffff).toString(16)}::${i.toString(16)}`), mockRes(), () => {});
        expect(limiter._store.keys().length).toBe(1);
        limiter._counter.close();
    });

    it("clearKey(<the base key>) actually frees the client", () => {
        const limiter = new RateLimiterMiddleware({ label: "rel:clear", max: 1, windowMs: 60_000 });
        let passed = 0;
        limiter.handle(mockReq("10.9.9.9"), mockRes(), () => passed++);
        const deleted = limiter.clearKey("rl:ip:10.9.9.9");
        limiter.handle(mockReq("10.9.9.9"), mockRes(), () => passed++);
        expect(deleted).toBeGreaterThan(0);
        expect(passed).toBe(2);
        limiter._counter.close();
    });

    it("cluster fallback uses the capped local store (primary says fallback)", async () => {
        vi.spyOn(clusterRpc, "active", "get").mockReturnValue(true);
        vi.spyOn(clusterRpc, "call").mockResolvedValue({ fallback: true });
        const limiter = new RateLimiterMiddleware({ label: "rel:fb", max: 100, windowMs: 900_000, maxKeys: 50 });
        for (let i = 0; i < 80; i++) limiter.handle(mockReq(`10.7.${i >> 8}.${i & 255}`), mockRes(), () => {});
        await new Promise((r) => setImmediate(r));
        await new Promise((r) => setImmediate(r));
        expect(limiter._store.keys().length).toBeLessThanOrEqual(50);
        limiter._counter.close();
    });
});
