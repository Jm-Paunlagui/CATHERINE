/**
 * S2a - CWE-770 / CWE-307: a full counter store used to admit every new client
 * uncounted (fail open). Auth limiters now FAIL CLOSED (429 + Retry-After, one log
 * line per window); the generic limiter keeps failing open, by explicit option.
 */
import type { Request, Response } from "express";
import { RateLimiterMiddleware } from "../../../src/middleware/security/RateLimiterMiddleware";
import { SlidingWindowCounter } from "../../../src/middleware/security/SlidingWindowCounter";
import {
    loginIpLimiter,
    loginUserLimiter,
    refreshRateLimiter,
    changePasswordRateLimiter,
} from "../../../src/middleware/security/authRateLimiters";
import { defaultRateLimiter } from "../../../src/middleware/security/RateLimiterMiddleware";
import { PrimaryStateServices } from "../../../src/utils/cluster/PrimaryStateServices";
import { clusterRpc } from "../../../src/utils/cluster/ClusterRpcClient";
import { CLUSTER_RPC_METHODS as M } from "../../../src/constants/clusterIpc";
import { logger } from "../../../src/utils/logger";

const mkReq = (ip: string): Request => ({ ip, path: "/api/v1/auth/login", method: "POST", headers: {}, body: { userId: "u1" } }) as unknown as Request;
function mkRes() {
    const h: Record<string, unknown> = {};
    const res = {
        statusCode: 200,
        locals: {} as Record<string, unknown>,
        headersSent: false,
        _h: h,
        _status: undefined as number | undefined,
        _body: undefined as unknown,
        setHeader: (k: string, v: unknown) => { h[k] = v; },
        status: (c: number) => { res._status = c; return res; },
        json: (b: unknown) => { res._body = b; return res; },
        once: () => undefined,
    };
    return res as typeof res & Response;
}
/** Runs the limiter and reports whether next() ran and the response. */
function run(l: RateLimiterMiddleware, ip: string) {
    const res = mkRes();
    const next = vi.fn();
    l.handle(mkReq(ip), res, next);
    return { res, next };
}
const IPS = ["10.0.0.1", "10.0.0.2", "10.0.0.3"];
const small = (o: Record<string, unknown> = {}) =>
    new RateLimiterMiddleware({ max: 2, windowMs: 60_000, maxKeys: 3, label: "sf", clusterShared: false, ...o });

describe("SlidingWindowCounter on a full store", () => {
    it("keeps counting a key that already has a counter (no fail-open for known clients)", () => {
        const c = new SlidingWindowCounter({ maxKeys: 3 });
        const now = 1_700_000_000_000;
        for (const k of ["a", "b", "c"]) expect(c.hit(k, 2, 60_000, now).allowed).toBe(true);
        expect(c.hit("a", 2, 60_000, now).count).toBe(2);
        expect(c.hit("a", 2, 60_000, now).allowed).toBe(false);
        expect(c.size).toBe(3);
    });
});

describe("RateLimiterMiddleware onStoreFull", () => {
    afterEach(() => vi.restoreAllMocks());

    it("defaults to open: a new client is admitted when the store is full", () => {
        const l = small();
        IPS.forEach((ip) => run(l, ip));
        const { next, res } = run(l, "10.0.0.99");
        expect(next).toHaveBeenCalledOnce();
        expect(res._status).toBeUndefined();
    });

    it("closed: a new client gets 429 + Retry-After and next() is not called", () => {
        const l = small({ onStoreFull: "closed" });
        IPS.forEach((ip) => run(l, ip));
        for (let i = 0; i < 10; i++) {
            const { next, res } = run(l, `10.0.1.${i}`);
            expect(next).not.toHaveBeenCalled();
            expect(res._status).toBe(429);
            expect(Number(res._h["Retry-After"])).toBeGreaterThanOrEqual(1);
        }
    });

    it("closed: a client that already has a counter is still counted and admitted under max", () => {
        const l = small({ onStoreFull: "closed" });
        IPS.forEach((ip) => run(l, ip));
        expect(run(l, "10.0.0.1").next).toHaveBeenCalledOnce();
        expect(run(l, "10.0.0.1").res._status).toBe(429);
    });

    it("closed: logs the store-full condition once per window, not once per refusal", () => {
        const warn = vi.spyOn(logger, "warning").mockResolvedValue(undefined);
        const l = small({ onStoreFull: "closed" });
        IPS.forEach((ip) => run(l, ip));
        for (let i = 0; i < 25; i++) run(l, `10.0.2.${i}`);
        const fullLines = warn.mock.calls.filter((c) => /store is full/i.test(String(c[0])));
        expect(fullLines).toHaveLength(1);
        expect(warn.mock.calls.length).toBe(1); // refusals themselves are not logged one by one
    });

    it("rejects an unknown onStoreFull value", () => {
        expect(() => small({ onStoreFull: "maybe" })).toThrow(RangeError);
    });
});

describe("auth limiters fail closed, the generic limiter stays open", () => {
    it("declares the mode explicitly", () => {
        for (const l of [loginIpLimiter, loginUserLimiter, refreshRateLimiter, changePasswordRateLimiter]) {
            expect(l._onStoreFull).toBe("closed");
        }
        expect(defaultRateLimiter._onStoreFull).toBe("open");
    });

    it("login-IP limiter refuses an unseen client once its store is full (429, auth body)", () => {
        const l = loginIpLimiter;
        const saved = { counter: l._counter, maxKeys: l._maxKeys };
        l._counter = new SlidingWindowCounter({ maxKeys: 3 });
        l._maxKeys = 3;
        try {
            IPS.forEach((ip) => run(l, ip));
            const { res, next } = run(l, "10.9.9.9");
            expect(next).not.toHaveBeenCalled();
            expect(res._status).toBe(429);
            expect((res._body as { message: string }).message).toMatch(/Too many attempts/);
        } finally {
            l._counter = saved.counter;
            l._maxKeys = saved.maxKeys;
        }
    });
});

describe("cluster mode", () => {
    afterEach(() => vi.restoreAllMocks());
    const tick = () => new Promise((r) => setImmediate(r));

    it("primary answers store-full with a reason and still counts known keys", () => {
        const handlers = new Map<string, (a: unknown, c: unknown) => unknown>();
        const hub = { register: (m: string, f: never) => handlers.set(m, f), addListeningHook: () => undefined, broadcast: () => undefined, sendTo: () => undefined };
        const svc = new PrimaryStateServices({ logger: { notice: vi.fn(), error: vi.fn() } });
        svc.attach(hub as never);
        svc._counters.set("sf|60000", new SlidingWindowCounter({ maxKeys: 2 }));
        const call = (key: string) => handlers.get(M.RL_HIT)!({ label: "sf", key, max: 2, windowMs: 60_000 }, {}) as Record<string, unknown>;
        expect(call("a").allowed).toBe(true);
        expect(call("b").allowed).toBe(true);
        expect(call("a").count).toBe(2);
        expect(call("c")).toEqual({ fallback: true, reason: "store-full" });
    });

    it("a closed limiter refuses when the primary reports store-full; an open one falls back to local", async () => {
        vi.spyOn(clusterRpc, "active", "get").mockReturnValue(true);
        vi.spyOn(clusterRpc, "call").mockResolvedValue({ fallback: true, reason: "store-full" } as never);
        const closed = small({ onStoreFull: "closed", clusterShared: true, maxKeys: 100 });
        const a = mkRes(); const nextA = vi.fn();
        closed.handle(mkReq("10.0.0.1"), a, nextA);
        await tick();
        expect(a._status).toBe(429);
        expect(nextA).not.toHaveBeenCalled();

        const open = small({ clusterShared: true, maxKeys: 100 });
        const b = mkRes(); const nextB = vi.fn();
        open.handle(mkReq("10.0.0.1"), b, nextB);
        await tick();
        expect(nextB).toHaveBeenCalledOnce();
    });

    it("a closed limiter still counts locally when the primary declines for another reason", async () => {
        vi.spyOn(clusterRpc, "active", "get").mockReturnValue(true);
        vi.spyOn(clusterRpc, "call").mockResolvedValue({ fallback: true } as never);
        const l = small({ onStoreFull: "closed", clusterShared: true, maxKeys: 100 });
        const res = mkRes(); const next = vi.fn();
        l.handle(mkReq("10.0.0.1"), res, next);
        await tick();
        expect(next).toHaveBeenCalledOnce();
    });
});
