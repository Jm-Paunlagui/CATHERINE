/**
 * S2c - CWE-307: per-account failure budget across ALL addresses. Exceeding it never
 * blocks the account (strangers must not lock a real user out); it forces the maximum
 * soft delay and raises the distributed-failure critical alert.
 *
 * S6 - CWE-307: the spread map is an LRU of maxKeys usernames; spraying that many
 * usernames used to evict a target and reset its delay / alert state. Entries that
 * alerted or reached the budget are now pinned.
 */
import { LoginFailureSpread, type SpreadResult } from "../../../../src/middleware/authentication/LoginFailureSpread";
import { LoginLockoutMiddleware } from "../../../../src/middleware/authentication/LoginLockoutMiddleware";
import { LOGIN_LOCKOUT_LIMITS } from "../../../../src/constants/loginLockout";
import { logger } from "../../../../src/utils/logger";

const mk = (o = {}) =>
    new LoginFailureSpread({ windowMs: 60_000, freeFailures: 3, baseMs: 1, maxMs: 3000, alertDistinctIps: 5, ipsPerUserMax: 8, maxKeys: 50, accountBudget: 10, ...o });

describe("S2c per-account failure budget", () => {
    it("is a constant with a sane value", () => {
        expect(LOGIN_LOCKOUT_LIMITS.ACCOUNT_FAILURE_BUDGET).toBeGreaterThan(LOGIN_LOCKOUT_LIMITS.SOFT_DELAY_FREE_FAILURES);
    });

    it("forces the maximum soft delay once the account budget is spent, whatever the curve says", () => {
        const s = mk();
        for (let i = 1; i < 10; i++) s.recordFailure("victim", `10.0.0.${i % 2}`, i);
        expect(s.delayMs("victim", 20)).toBeLessThan(3000); // 2^(9-3) = 64 on the plain curve
        s.recordFailure("victim", "10.0.0.1", 10);
        expect(s.delayMs("victim", 20)).toBe(3000);
    });

    it("raises the alert on the first crossing even from only two networks, then stays quiet", () => {
        const s = mk();
        const results: SpreadResult[] = [];
        for (let i = 1; i <= 14; i++) results.push(s.recordFailure("victim", `10.0.0.${i % 2}`, i));
        const alerts = results.filter((r) => r.alert);
        expect(alerts).toHaveLength(1);
        expect(alerts[0]).toMatchObject({ failures: 10, distinctIps: 2, reason: "account-budget" });
    });

    it("keeps the distinct-networks alert and tags it", () => {
        const s = mk();
        let last;
        for (let i = 0; i < 5; i++) last = s.recordFailure("victim", `10.0.${i}.1`, i);
        expect(last).toMatchObject({ alert: true, reason: "distinct-ips" });
    });

    it("lapses with the window", () => {
        const s = mk();
        for (let i = 1; i <= 10; i++) s.recordFailure("victim", "10.0.0.1", i);
        expect(s.delayMs("victim", 60_011)).toBe(0);
    });

    describe("through LoginLockoutMiddleware", () => {
        afterEach(() => vi.restoreAllMocks());

        it("alerts once, applies the max delay, and never locks the account for a new address", async () => {
            const crit = vi.spyOn(logger, "critical").mockResolvedValue(undefined);
            vi.spyOn(logger, "warning").mockResolvedValue(undefined);
            vi.spyOn(logger, "info").mockResolvedValue(undefined);
            vi.spyOn(logger, "debug").mockResolvedValue(undefined);
            const sleep = vi.fn().mockResolvedValue(undefined);
            const l = new LoginLockoutMiddleware({ spread: mk({ accountBudget: 10 }), sleep, maxAttempts: 1000 });
            for (let i = 0; i < 12; i++) l.recordFailure("victim-acct", i % 2 ? "198.51.100.1" : "198.51.100.2");
            expect(crit).toHaveBeenCalledOnce();
            expect(String(crit.mock.calls[0][0])).toMatch(/victim-acct/);
            expect(String(crit.mock.calls[0][0])).toMatch(/across all client networks/);
            expect(await l.softDelayAsync("victim-acct")).toBe(3000);
            expect(l.check("victim-acct", "203.0.113.77")).toEqual({ locked: false });
            expect(await l.checkAsync("victim-acct", "203.0.113.78")).toEqual({ locked: false });
        });
    });
});

describe("S6 spread map eviction", () => {
    const small = (o = {}) => mk({ maxKeys: 3, ...o });
    const spray = (s: LoginFailureSpread, n: number, t = 100) => {
        for (let i = 0; i < n; i++) s.recordFailure(`spray${i}`, "9.9.9.9", t + (i % 1000));
    };

    it("never evicts an entry that reached the account budget", () => {
        const s = small();
        for (let i = 1; i <= 10; i++) s.recordFailure("victim", "10.0.0.1", i);
        spray(s, 20);
        expect(s.delayMs("victim", 200)).toBe(3000);
        expect(s.size).toBeLessThanOrEqual(3);
    });

    it("never evicts an entry that has alerted (distinct-network alert), so it cannot alert twice", () => {
        const s = small({ alertDistinctIps: 2 });
        s.recordFailure("victim", "10.0.0.1", 1);
        expect(s.recordFailure("victim", "10.0.0.2", 2).alert).toBe(true);
        spray(s, 20);
        // A reset entry would alert again as soon as two networks are seen; a retained one has already alerted.
        s.recordFailure("victim", "10.0.0.3", 300);
        expect(s.recordFailure("victim", "10.0.0.4", 301).alert).toBe(false);
    });

    it("evicts the oldest non-pinned entry instead", () => {
        const s = small();
        for (let i = 1; i <= 10; i++) s.recordFailure("victim", "10.0.0.1", i);
        s.recordFailure("a", "1.1.1.1", 20);
        s.recordFailure("b", "1.1.1.1", 21);
        s.recordFailure("c", "1.1.1.1", 22); // evicts "a", not "victim"
        for (let i = 0; i < 3; i++) s.recordFailure("b", "1.1.1.1", 23 + i); // delay for b only if still tracked with 4 failures
        expect(s.delayMs("a", 30)).toBe(0);
        expect(s.delayMs("b", 30)).toBeGreaterThan(0);
        expect(s.delayMs("victim", 30)).toBe(3000);
    });

    it("when everything is pinned, refuses to track NEW usernames instead of evicting pinned ones", () => {
        const s = mk({ maxKeys: 2 });
        for (const u of ["p1", "p2"]) for (let i = 1; i <= 10; i++) s.recordFailure(u, "10.0.0.1", i);
        const r = s.recordFailure("newcomer", "1.1.1.1", 50);
        expect(r).toMatchObject({ failures: 1, alert: false });
        for (let i = 0; i < 10; i++) s.recordFailure("newcomer", "1.1.1.1", 51 + i);
        expect(s.delayMs("newcomer", 70)).toBe(0); // base soft delay only: untracked
        expect(s.size).toBe(2);
        expect(s.delayMs("p1", 70)).toBe(3000);
        expect(s.delayMs("p2", 70)).toBe(3000);
    });

    it("releases pinned entries whose window lapsed, so the map cannot stay jammed", () => {
        const s = mk({ maxKeys: 2 });
        for (const u of ["p1", "p2"]) for (let i = 1; i <= 10; i++) s.recordFailure(u, "10.0.0.1", i);
        s.recordFailure("late", "1.1.1.1", 60_020);
        s.recordFailure("late", "1.1.1.1", 60_021);
        s.recordFailure("late", "1.1.1.1", 60_022);
        s.recordFailure("late", "1.1.1.1", 60_023);
        expect(s.delayMs("late", 60_024)).toBeGreaterThan(0);
        expect(s.size).toBeLessThanOrEqual(2);
    });

    it("stays O(1) per call under a 100k-username spray", () => {
        const s = mk({ maxKeys: 1000 });
        for (let i = 1; i <= 10; i++) s.recordFailure("victim", "10.0.0.1", i);
        const t0 = performance.now();
        spray(s, 100_000);
        expect(performance.now() - t0).toBeLessThan(1500);
        expect(s.size).toBeLessThanOrEqual(1000);
        expect(s.delayMs("victim", 1_200)).toBe(3000);
    });
});
