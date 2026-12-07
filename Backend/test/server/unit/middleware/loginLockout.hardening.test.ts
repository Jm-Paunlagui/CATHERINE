/**
 * B2: the hard lock is keyed on (user, client network), never exceeds 15 min,
 * and a per-username soft delay + distributed alert sits beside it.
 */
const log = vi.hoisted(() => ({ notice: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn(), debug: vi.fn(), critical: vi.fn() }));
vi.mock("../../../../src/utils/logger", () => ({ logger: log }));

import { LoginLockoutMiddleware, lockKey } from "../../../../src/middleware/authentication/LoginLockoutMiddleware";
import { LoginLockoutPolicy } from "../../../../src/middleware/authentication/LoginLockoutPolicy";
import { LoginFailureSpread } from "../../../../src/middleware/authentication/LoginFailureSpread";
import { CacheStore } from "../../../../src/middleware/cache/CacheStore";
import { CLUSTER_RPC_LIMITS } from "../../../../src/constants/clusterIpc";

let n = 0;
const mk = (o: Record<string, unknown> = {}) =>
    new LoginLockoutMiddleware({ maxAttempts: 2, lockoutMode: "fixed", lockoutDurationMs: 30_000, retryDecrement: 0, store: new CacheStore(`lh-${++n}`, { ttl: 86400 }), ...o });

beforeEach(() => Object.values(log).forEach((f) => f.mockClear()));

describe("lockKey", () => {
    it("is canonical user + IP bucket", () => {
        expect(lockKey("alice", "10.0.0.1")).toBe("alice|10.0.0.1");
        expect(lockKey(" 007 ", "10.0.0.1")).toBe("7|10.0.0.1");
        expect(lockKey("alice", "2001:db8:0:1::5")).toBe(lockKey("alice", "2001:db8:0:1:ffff::1"));
        expect(lockKey("alice", "2001:db8:0:1::5")).not.toBe(lockKey("alice", "2001:db8:0:2::5"));
        expect(lockKey("alice", "::ffff:10.0.0.1")).toBe("alice|10.0.0.1");
    });

    it("hashes a key longer than the IPC cap to a bounded, stable key", () => {
        const long = "u".repeat(500);
        const k = lockKey(long, "10.0.0.1");
        expect(k).toMatch(/^h\|[0-9a-f]{40}$/);
        expect(k.length).toBeLessThanOrEqual(CLUSTER_RPC_LIMITS.LOCKOUT_KEY_MAX);
        expect(lockKey(long, "10.0.0.1")).toBe(k);
        expect(lockKey(long + "x", "10.0.0.1")).not.toBe(k);
        expect(lockKey("short", "10.0.0.1").startsWith("h|")).toBe(false);
    });
});

describe("hard lock per (user, IP)", () => {
    it("an attacker's lock does not apply to the owner at another address", () => {
        const l = mk();
        l.recordFailure("owner", "203.0.113.9");
        l.recordFailure("owner", "203.0.113.9");
        expect(l.check("owner", "203.0.113.9").locked).toBe(true);
        expect(l.check("owner", "198.51.100.4")).toEqual({ locked: false });
    });

    it("an unknown username takes the identical path (same lock behaviour)", () => {
        const known = mk();
        const ghost = mk();
        for (const l of [known, ghost]) {
            l.recordFailure("anyone", "203.0.113.9");
            l.recordFailure("anyone", "203.0.113.9");
        }
        expect(known.check("anyone", "203.0.113.9")).toEqual(ghost.check("anyone", "203.0.113.9"));
    });

    it("success clears only that (user, IP)", () => {
        const l = mk();
        for (const ip of ["1.1.1.1", "2.2.2.2"]) {
            l.recordFailure("u", ip);
            l.recordFailure("u", ip);
        }
        l.recordSuccess("u", "1.1.1.1");
        expect(l.check("u", "1.1.1.1").locked).toBe(false);
        expect(l.check("u", "2.2.2.2").locked).toBe(true);
    });

    it("defaults the address to 'unknown' consistently", () => {
        const l = mk();
        l.recordFailure("u");
        l.recordFailure("u");
        expect(l.check("u").locked).toBe(true);
        expect(l.check("u", "unknown").locked).toBe(true);
    });

    it("a full local store is treated as unrecorded, with a throttled warning, never an error", () => {
        const l = mk({ store: new CacheStore("lh-full", { ttl: 86400, maxKeys: 1 }) });
        l.recordFailure("a", "1.1.1.1");
        expect(() => l.recordFailure("b", "1.1.1.1")).not.toThrow();
        expect(l.check("b", "1.1.1.1")).toEqual({ locked: false });
        expect(log.warning.mock.calls.some((c) => String(c[0]).includes("store is full"))).toBe(true);
    });

    it("D5: store-full has its own message (not the cluster-fallback one), carries maxKeys, and is throttled", () => {
        const l = mk({ store: new CacheStore("lh-full2", { ttl: 86400, maxKeys: 1 }) });
        l.recordFailure("a", "1.1.1.1");
        l.recordFailure("b", "1.1.1.1");
        l.recordFailure("c", "1.1.1.1");
        const lines = log.warning.mock.calls.map((c) => String(c[0]));
        expect(lines.some((m) => m.includes("CLUSTER_LOCKOUT_FALLBACK"))).toBe(false);
        const full = lines.filter((m) => m.includes("store is full"));
        expect(full).toHaveLength(1);
        expect(full[0]).toContain("1");
        expect(full[0]).toContain("maxKeys");
    });

    it("rethrows an unexpected store error", () => {
        const store = new CacheStore("lh-bad", { ttl: 86400 });
        vi.spyOn(store, "set").mockImplementation(() => { throw new Error("corrupt"); });
        expect(() => mk({ store }).recordFailure("a", "1.1.1.1")).toThrow("corrupt");
    });
});

describe("no lock is permanent", () => {
    it("caps one lock at 15 minutes even in incremental mode after many cycles", () => {
        const p = new LoginLockoutPolicy({ maxAttempts: 1, lockoutMode: "incremental", lockoutDurationMs: 60_000, lockoutMultiplier: 10, retryDecrement: 0 });
        let state = p.initial();
        let now = 0;
        const durations: number[] = [];
        for (let i = 0; i < 10; i++) {
            const r = p.fail(state, now);
            state = r.state;
            durations.push(r.lockDurationMs as number);
            now += (r.lockDurationMs as number) + 1;
        }
        expect(durations.slice(0, 2)).toEqual([60_000, 600_000]);
        expect(durations.slice(2).every((d) => d === 900_000)).toBe(true);
        expect(p.evaluate(state, now).locked).toBe(false);
    });

    it("evaluate never returns hrReset", () => {
        const p = new LoginLockoutPolicy({ maxAttempts: 1, lockoutDurationMs: 1 });
        let state = p.initial();
        for (let i = 0; i < 50; i++) state = p.fail(state, i * 10).state;
        expect(p.evaluate(state, 10_000)).not.toHaveProperty("hrReset");
    });

    it("maxLockMs option cannot exceed the 15 minute ceiling", () => {
        expect(new LoginLockoutPolicy({ maxLockMs: 60_000 }).maxLockMs).toBe(60_000);
        expect(new LoginLockoutPolicy({ maxLockMs: 99_999_999 }).maxLockMs).toBe(900_000);
        expect(new LoginLockoutPolicy().maxLockMs).toBe(900_000);
    });
});

describe("soft delay and distributed alert", () => {
    it("softDelayAsync sleeps the spread's delay and reports it", async () => {
        const sleep = vi.fn().mockResolvedValue(undefined);
        const spread = new LoginFailureSpread({ freeFailures: 1, baseMs: 100, maxMs: 400, alertDistinctIps: 99 });
        const l = mk({ sleep, spread });
        expect(await l.softDelayAsync("u")).toBe(0);
        expect(sleep).not.toHaveBeenCalled();
        l.recordFailure("u", "1.1.1.1");
        l.recordFailure("u", "2.2.2.2");
        expect(await l.softDelayAsync("u")).toBe(200);
        expect(sleep).toHaveBeenCalledWith(200);
    });

    it("the delay applies to a username from ANY address (right or wrong password alike)", async () => {
        const sleep = vi.fn().mockResolvedValue(undefined);
        const l = mk({ sleep, spread: new LoginFailureSpread({ freeFailures: 0, baseMs: 50, maxMs: 50, alertDistinctIps: 99 }) });
        l.recordFailure("u", "1.1.1.1");
        expect(await l.softDelayAsync("u")).toBe(50); // the owner is slowed, never refused
    });

    it("a success does NOT reset the spread", async () => {
        const sleep = vi.fn().mockResolvedValue(undefined);
        const l = mk({ sleep, spread: new LoginFailureSpread({ freeFailures: 0, baseMs: 50, maxMs: 50, alertDistinctIps: 99 }) });
        l.recordFailure("u", "1.1.1.1");
        l.recordSuccess("u", "1.1.1.1");
        expect(await l.softDelayAsync("u")).toBe(50);
    });

    it("the default sleeper really waits (unref'd timer)", async () => {
        const l = mk({ spread: new LoginFailureSpread({ freeFailures: 0, baseMs: 20, maxMs: 20, alertDistinctIps: 99 }) });
        l.recordFailure("u", "1.1.1.1");
        const t = performance.now();
        await l.softDelayAsync("u");
        expect(performance.now() - t).toBeGreaterThanOrEqual(15);
    });

    it("logs a CRITICAL line once when failures come from enough distinct networks", () => {
        const l = mk({ spread: new LoginFailureSpread({ alertDistinctIps: 3 }) });
        for (const ip of ["1.1.1.1", "2.2.2.2", "3.3.3.3", "4.4.4.4", "5.5.5.5"]) l.recordFailure("target", ip);
        expect(log.critical).toHaveBeenCalledTimes(1);
        expect(String(log.critical.mock.calls[0][0])).toContain("target");
        expect(String(log.critical.mock.calls[0][0])).toContain("3 distinct");
    });
});
