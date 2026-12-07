/**
 * A4 / A6 / B1 options on RateLimiterMiddleware: /64 client key, clearKey that
 * frees a client, clusterShared, refusalLogGapMs (+ summary), stampRequestId.
 */
import { EventEmitter } from "events";

const log = vi.hoisted(() => ({ notice: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn(), debug: vi.fn(), critical: vi.fn() }));
vi.mock("../../../../src/utils/logger", () => ({ logger: log }));

import {
    RateLimiterMiddleware,
    defaultRateLimiter,
    burstRateLimiter,
    perRouteRateLimiter,
    credentialEmailRateLimiter,
    preParseRateLimiter,
} from "../../../../src/middleware/security/RateLimiterMiddleware";
import { RATE_LIMIT_DEFAULTS } from "../../../../src/constants/rateLimits";
import { clusterRpc } from "../../../../src/utils/cluster/ClusterRpcClient";

function mkRes() {
    const res: any = new EventEmitter();
    res.statusCode = 200;
    res.hdrs = {} as Record<string, unknown>;
    res.locals = {};
    res.headersSent = false;
    res.setHeader = (k: string, v: unknown) => { res.hdrs[k] = v; };
    res.status = (c: number) => { res.statusCode = c; return res; };
    res.json = (b: unknown) => { res.body = b; return res; };
    return res;
}
const mkReq = (ip = "9.9.9.9", over: Record<string, unknown> = {}) =>
    ({ method: "GET", path: "/api/v1/things", ip, headers: {}, socket: {}, ...over }) as any;

describe("RateLimiter hardening", () => {
    beforeEach(() => {
        Object.values(log).forEach((f) => f.mockClear());
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    describe("A4 client key and caps", () => {
        it("clientKey buckets IPv6 on /64 and keeps IPv4", () => {
            expect(RateLimiterMiddleware.clientKey(mkReq("2001:db8:0:1::5"))).toBe(RateLimiterMiddleware.clientKey(mkReq("2001:db8:0:1:aaaa::9")));
            expect(RateLimiterMiddleware.clientKey(mkReq("2001:db8:0:1::5"))).not.toBe(RateLimiterMiddleware.clientKey(mkReq("2001:db8:0:2::5")));
            expect(RateLimiterMiddleware.clientKey(mkReq("10.1.2.3"))).toBe("10.1.2.3");
            expect(RateLimiterMiddleware.clientKey(mkReq(undefined as never, { ip: undefined, socket: { remoteAddress: "::ffff:10.9.9.9" } }))).toBe("10.9.9.9");
        });

        it("rotating addresses inside one /64 does not reset the budget", () => {
            const l = new RateLimiterMiddleware({ max: 2, windowMs: 60_000 });
            const outcomes: boolean[] = [];
            for (let i = 0; i < 6; i++) {
                const next = vi.fn();
                l.handle(mkReq(`2001:db8:0:7::${i + 1}`), mkRes(), next);
                outcomes.push(next.mock.calls.length === 1);
            }
            expect(outcomes).toEqual([true, true, false, false, false, false]);
            expect(l._store.keys().length).toBeLessThanOrEqual(2);
            l._counter.close();
        });

        it.each([
            ["ip", "rl:ip:2001:db8:0:1::"],
            ["user", "rl:ip:2001:db8:0:1::"],
            ["apiKey", "rl:ip:2001:db8:0:1::"],
            ["ipAndRoute", "rl:ip+route:2001:db8:0:1:::"],
            ["userAndRoute", "rl:user+route:2001:db8:0:1:::"],
        ] as const)("keyBy %s uses the /64 bucket", (keyBy, prefix) => {
            const l = new RateLimiterMiddleware({ max: 5, windowMs: 60_000, keyBy });
            expect(l._getKey(mkReq("2001:db8:0:1::9"))).toContain(prefix);
            l._counter.close();
        });

        it("every preset gets the explicit default cap", () => {
            for (const p of [defaultRateLimiter, burstRateLimiter, perRouteRateLimiter, credentialEmailRateLimiter, preParseRateLimiter]) {
                expect(p._maxKeys).toBe(RATE_LIMIT_DEFAULTS.MAX_KEYS);
            }
            expect(new RateLimiterMiddleware()._maxKeys).toBe(RATE_LIMIT_DEFAULTS.MAX_KEYS);
        });
    });

    describe("A6 clearKey", () => {
        it("frees the client: the next request passes and the count was > 0", () => {
            const l = new RateLimiterMiddleware({ max: 1, windowMs: 60_000, label: "RL:clear" });
            const n1 = vi.fn(), n2 = vi.fn(), n3 = vi.fn();
            l.handle(mkReq("10.9.9.9"), mkRes(), n1);
            const blocked = mkRes();
            l.handle(mkReq("10.9.9.9"), blocked, n2);
            expect(blocked.statusCode).toBe(429);
            expect(l.clearKey("rl:ip:10.9.9.9")).toBe(1);
            l.handle(mkReq("10.9.9.9"), mkRes(), n3);
            expect(n1).toHaveBeenCalledOnce();
            expect(n2).not.toHaveBeenCalled();
            expect(n3).toHaveBeenCalledOnce();
            l._counter.close();
        });
    });

    describe("B1 options", () => {
        it("clusterShared:false never calls the primary even when the cluster is active", () => {
            vi.spyOn(clusterRpc, "active", "get").mockReturnValue(true);
            const call = vi.spyOn(clusterRpc, "call").mockRejectedValue(new Error("must not be called"));
            const notify = vi.spyOn(clusterRpc, "notify").mockReturnValue(true);
            const l = new RateLimiterMiddleware({ max: 1, windowMs: 60_000, clusterShared: false });
            const n1 = vi.fn();
            l.handle(mkReq(), mkRes(), n1);
            const res = mkRes();
            l.handle(mkReq(), res, vi.fn());
            expect(n1).toHaveBeenCalledOnce(); // synchronous local path
            expect(res.statusCode).toBe(429);
            expect(call).not.toHaveBeenCalled();
            expect(notify).not.toHaveBeenCalled();
            l._counter.close();
        });

        it("D9b: clearKey / flushAll on a clusterShared:false limiter never send RL_CLEAR; a shared one does", () => {
            vi.spyOn(clusterRpc, "active", "get").mockReturnValue(true);
            const notify = vi.spyOn(clusterRpc, "notify").mockReturnValue(true);
            const local = new RateLimiterMiddleware({ max: 1, windowMs: 60_000, clusterShared: false });
            local.clearKey("rl:ip:1.1.1.1");
            local.flushAll();
            expect(notify).not.toHaveBeenCalled();
            const shared = new RateLimiterMiddleware({ max: 1, windowMs: 60_000 });
            shared.clearKey("rl:ip:1.1.1.1");
            expect(notify).toHaveBeenCalledOnce();
            local._counter.close();
            shared._counter.close();
        });

        it("stampRequestId mints req.id, X-Request-ID and body.requestId on the 429", () => {
            const l = new RateLimiterMiddleware({ max: 1, windowMs: 60_000, stampRequestId: true });
            l.handle(mkReq(), mkRes(), vi.fn());
            const req = mkReq();
            const res = mkRes();
            l.handle(req, res, vi.fn());
            expect(res.statusCode).toBe(429);
            expect(req.id).toBeTruthy();
            expect(res.hdrs["X-Request-ID"]).toBe(req.id);
            expect(res.body.requestId).toBe(req.id);
            l._counter.close();
        });

        it("keeps an existing req.id and omits requestId when stamping is off", () => {
            const on = new RateLimiterMiddleware({ max: 1, windowMs: 60_000, stampRequestId: true });
            on.handle(mkReq(), mkRes(), vi.fn());
            const req = mkReq("9.9.9.9", { id: "existing" });
            const res = mkRes();
            on.handle(req, res, vi.fn());
            expect(req.id).toBe("existing");
            expect(res.body.requestId).toBe("existing");
            const off = new RateLimiterMiddleware({ max: 1, windowMs: 60_000 });
            off.handle(mkReq(), mkRes(), vi.fn());
            const res2 = mkRes();
            off.handle(mkReq(), res2, vi.fn());
            expect(res2.body).not.toHaveProperty("requestId");
            expect(res2.hdrs["X-Request-ID"]).toBeUndefined();
            on._counter.close();
            off._counter.close();
        });

        it("a header already sent does not stop the refusal", () => {
            const l = new RateLimiterMiddleware({ max: 1, windowMs: 60_000, stampRequestId: true });
            l.handle(mkReq(), mkRes(), vi.fn());
            const res = mkRes();
            const orig = res.setHeader;
            res.setHeader = (k: string, v: unknown) => { if (k === "X-Request-ID") throw new Error("sent"); orig(k, v); };
            expect(() => l.handle(mkReq(), res, vi.fn())).not.toThrow();
            expect(res.statusCode).toBe(429);
            l._counter.close();
        });

        describe("refusalLogGapMs", () => {
            beforeEach(() => vi.useFakeTimers({ now: 1_700_000_000_000 }));
            afterEach(() => vi.useRealTimers());

            const limitedLines = () => log.warning.mock.calls.filter((c) => String(c[0]).includes("Limit exceeded"));
            const summaryLines = () => log.warning.mock.calls.map((c) => String(c[0])).filter((m) => m.includes("suppressed"));

            it("0 (default) logs every refusal", () => {
                const l = new RateLimiterMiddleware({ max: 1, windowMs: 60_000 });
                for (let i = 0; i < 5; i++) l.handle(mkReq(), mkRes(), vi.fn());
                expect(limitedLines()).toHaveLength(4);
                expect(summaryLines()).toHaveLength(0);
                l._counter.close();
            });

            it("logs one line per gap, then a summary with the count AND the distinct buckets", () => {
                const l = new RateLimiterMiddleware({ max: 1, windowMs: 60_000, label: "RL:gap", refusalLogGapMs: 10_000 });
                // exhaust three clients, then refuse them repeatedly
                for (const ip of ["10.0.0.1", "10.0.0.2", "2001:db8:0:5::1"]) l.handle(mkReq(ip), mkRes(), vi.fn());
                for (let i = 0; i < 3; i++) {
                    for (const ip of ["10.0.0.1", "10.0.0.2", "2001:db8:0:5::1"]) l.handle(mkReq(ip), mkRes(), vi.fn());
                }
                expect(limitedLines()).toHaveLength(1); // first refusal only, 8 suppressed
                vi.advanceTimersByTime(10_001); // the unref'd gap timer emits the summary
                const sum = summaryLines();
                expect(sum).toHaveLength(1);
                expect(sum[0]).toContain("RL:gap");
                expect(sum[0]).toContain("8 refusal");
                expect(sum[0]).toContain("10.0.0.1");
                expect(sum[0]).toContain("10.0.0.2");
                expect(sum[0]).toContain("2001:db8:0:5::");
                l._counter.close();
            });

            it("a refusal after the gap flushes the pending summary before its own line", () => {
                const l = new RateLimiterMiddleware({ max: 1, windowMs: 600_000, label: "RL:gap2", refusalLogGapMs: 5_000 });
                l.handle(mkReq("10.0.0.1"), mkRes(), vi.fn());
                l.handle(mkReq("10.0.0.1"), mkRes(), vi.fn()); // logged
                l.handle(mkReq("10.0.0.1"), mkRes(), vi.fn()); // suppressed
                vi.setSystemTime(Date.now() + 6_000); // gap elapsed, timer not run yet (fake timers advanced via setSystemTime only)
                l.handle(mkReq("10.0.0.1"), mkRes(), vi.fn());
                const order = log.warning.mock.calls.map((c) => String(c[0]));
                const iSum = order.findIndex((m) => m.includes("suppressed"));
                const iLimit = order.map((m, i) => (m.includes("Limit exceeded") ? i : -1)).filter((i) => i >= 0);
                expect(iSum).toBeGreaterThan(iLimit[0]);
                expect(iSum).toBeLessThan(iLimit[1]);
                l._counter.close();
            });

            it("lists EVERY distinct bucket (D4: logs are never truncated)", () => {
                const l = new RateLimiterMiddleware({ max: 1, windowMs: 600_000, refusalLogGapMs: 10_000 });
                for (let i = 0; i < 80; i++) l.handle(mkReq(`10.1.0.${i}`), mkRes(), vi.fn());
                for (let i = 0; i < 80; i++) l.handle(mkReq(`10.1.0.${i}`), mkRes(), vi.fn());
                vi.advanceTimersByTime(10_001);
                const sum = summaryLines()[0];
                expect((sum.match(/10\.1\.0\./g) ?? []).length).toBe(79);
                expect(sum).toContain("79 refusal");
                l._counter.close();
            });
        });
    });

    describe("preParseRateLimiter preset", () => {
        it("is per-worker, stamps ids, summarises refusals and exempts OPTIONS and health", () => {
            expect(preParseRateLimiter._clusterShared).toBe(false);
            expect(preParseRateLimiter._stampRequestId).toBe(true);
            expect(preParseRateLimiter._refusalLogGapMs).toBe(RATE_LIMIT_DEFAULTS.PRE_PARSE.REFUSAL_LOG_GAP_MS);
            const next = vi.fn();
            preParseRateLimiter.handle(mkReq("1.1.1.1", { method: "OPTIONS" }), mkRes(), next);
            preParseRateLimiter.handle(mkReq("1.1.1.1", { path: "/api/v1/health/live" }), mkRes(), next);
            expect(next).toHaveBeenCalledTimes(2);
        });
    });
});
