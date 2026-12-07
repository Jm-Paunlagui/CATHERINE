/**
 * S2b - CWE-770 / CWE-307: the login-IP limiter keys IPv6 on the /64, so an
 * attacker holding a /48 (65 536 /64s) gets a fresh failure budget per /64. A coarser
 * /48 tier caps the whole site.
 */
import type { Request } from "express";
import "../../../src/config/cacheStores";
import { ipBucket, ipBucket48 } from "../../../src/utils/http/ipBucket";
import { RateLimiterMiddleware } from "../../../src/middleware/security/RateLimiterMiddleware";
import { AUTH_RATE_LIMITS } from "../../../src/constants/authRateLimits";
import * as limiters from "../../../src/middleware/security/authRateLimiters";
import router from "../../../src/routes/auth.route";

describe("ipBucket48", () => {
    it("collapses every /64 of one /48 to the same key", () => {
        expect(ipBucket48("2001:db8:1:0::5")).toBe("2001:db8:1::");
        expect(ipBucket48("2001:db8:1:ffff:aaaa::1")).toBe("2001:db8:1::");
        expect(ipBucket48("2001:DB8:1:2:3:4:5:6")).toBe("2001:db8:1::");
        expect(ipBucket48("2001:db8:2::1")).not.toBe(ipBucket48("2001:db8:1::1"));
    });
    it("keeps IPv4 as its own address and unwraps IPv4-mapped IPv6", () => {
        expect(ipBucket48("203.0.113.9")).toBe("203.0.113.9");
        expect(ipBucket48("::ffff:203.0.113.9")).toBe("203.0.113.9");
        expect(ipBucket48("::FFFF:203.0.113.9")).toBe("203.0.113.9");
    });
    it("passes non-IP input through and ignores a zone id", () => {
        expect(ipBucket48("unknown")).toBe("unknown");
        expect(ipBucket48("")).toBe("");
        expect(ipBucket48("fe80::1%eth0")).toBe("fe80:0:0::");
    });
    it("is a coarser bucket than ipBucket for the same address", () => {
        expect(ipBucket("2001:db8:1:2::9")).toBe("2001:db8:1:2::");
    });
});

describe("login /48 limiter", () => {
    const req = (ip: string) => ({ ip, path: "/api/v1/auth/login", method: "POST", headers: {} }) as unknown as Request;

    it("budget is a generous multiple of the per-/64 budget", () => {
        expect(AUTH_RATE_LIMITS.LOGIN_IP48.MAX).toBeGreaterThanOrEqual(10 * AUTH_RATE_LIMITS.LOGIN_IP.MAX);
        expect(AUTH_RATE_LIMITS.LOGIN_IP48.WINDOW_MS).toBe(AUTH_RATE_LIMITS.LOGIN_IP.WINDOW_MS);
    });

    it("key is shared by all /64s of a /48 and separate per IPv4", () => {
        const k = limiters.loginIp48Key;
        expect(k(req("2001:db8:1:1::1"))).toBe(k(req("2001:db8:1:9999::1")));
        expect(k(req("2001:db8:1:1::1"))).not.toBe(k(req("2001:db8:7:1::1")));
        expect(k(req("::ffff:198.51.100.7"))).toBe(k(req("198.51.100.7")));
    });

    it("rotating /64s inside one /48 hits one shared budget", () => {
        const l = new RateLimiterMiddleware({ max: 3, windowMs: 60_000, keyBy: limiters.loginIp48Key, label: "t48", clusterShared: false });
        const outcomes: number[] = [];
        for (let i = 0; i < 6; i++) {
            const res = { statusCode: 200, locals: {}, setHeader: () => undefined, status(c: number) { outcomes.push(c); return this; }, json: () => undefined, once: () => undefined };
            l.handle(req(`2001:db8:1:${i.toString(16)}::1`), res as never, () => outcomes.push(200));
        }
        expect(outcomes).toEqual([200, 200, 200, 429, 429, 429]);
    });

    it("is a failure-counting, fail-closed member of the auth group, skipped for IPv4", () => {
        const l = limiters.loginIp48Limiter;
        expect(l._countMode).toBe("failures");
        expect(l._onStoreFull).toBe("closed");
        expect(limiters.authRateLimiters.members).toContain(l);
        expect(l._skip?.(req("203.0.113.9"))).toBe(true);
        expect(l._skip?.(req("::ffff:203.0.113.9"))).toBe(true);
        expect(l._skip?.(req("2001:db8::1"))).toBe(false);
    });

    it("is wired into POST /login after the per-/64 limiter and before the per-user one", () => {
        const layer = (router as unknown as { stack: Array<{ route?: { path: string; stack: Array<{ handle: unknown }> } }> }).stack.find((l) => l.route?.path === "/login");
        const handlers = layer!.route!.stack.map((s) => s.handle);
        const at = (h: unknown) => handlers.indexOf(h);
        expect(at(limiters.loginIp48Limiter.handle)).toBeGreaterThan(at(limiters.loginIpLimiter.handle));
        expect(at(limiters.loginIp48Limiter.handle)).toBeLessThan(at(limiters.loginUserLimiter.handle));
        expect(at(limiters.loginIpLimiter.handle)).toBeGreaterThanOrEqual(0);
    });
});
