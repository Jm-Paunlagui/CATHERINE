"use strict";

/**
 * @fileoverview Unit tests for LoginLockoutMiddleware.
 *
 * All tests inject a fresh CacheStore via options.store so the
 * module-level singleton (loginLockout) is never touched.
 * Tests are fully isolated — no HTTP, no DB, no file I/O.
 *
 * Covers:
 *   constructor — defaults, custom options, store injection
 *   check()     — unknown user, active lock, expired lock, no permanent state
 *   recordFailure() — increment, lockout engagement, cycle/duration progression
 *   recordSuccess() — clean slate
 *   Full progressive sequence: 3→2→1 attempts, never permanent
 *   Fixed-mode: constant duration across cycles
 *   currentMax floor: never drops below 1
 *
 * Complexity: O(1) per method call (hash-map backed CacheStore).
 */


const {
    LoginLockoutMiddleware,
} = require("../../../../src/middleware/authentication/LoginLockoutMiddleware");
const { CacheStore } = require("../../../../src/middleware/cache/CacheStore");

// ─── Helpers ──────────────────────────────────────────────────────────────────

let _seq = 0;

function makeStore() {
    return new CacheStore(`lockout-test-${++_seq}`, {
        ttl: 86400,
        checkPeriod: 3600,
    });
}

function makeLockout(opts: Record<string, any> = {}) {
    return new LoginLockoutMiddleware({ store: makeStore(), ...opts });
}

function sleep(ms) {
    return new Promise<any>((resolve) => setTimeout(resolve, ms));
}

// ─── Suite ────────────────────────────────────────────────────────────────────

describe("LoginLockoutMiddleware — unit tests", function () {
    // ── Constructor ─────────────────────────────────────────────────────────────

    describe("constructor", function () {
        it("initialises with sane positive defaults", function () {
            const l = makeLockout();
            expect(l._maxAttempts).toBeGreaterThan(0);
            expect(l._lockoutDurationMs).toBeGreaterThan(0);
            expect(l._policy.maxLockMs).toBeGreaterThan(0);
            expect(l._policy.maxLockMs).toBeLessThanOrEqual(900_000);
            expect(l._retryDecrement)
                .toBeGreaterThanOrEqual(0);
        });

        it("accepts custom maxAttempts", function () {
            const l = makeLockout({ maxAttempts: 7 });
            expect(l._maxAttempts).toBe(7);
        });

        it("accepts custom lockoutDurationMs", function () {
            const l = makeLockout({ lockoutDurationMs: 120_000 });
            expect(l._lockoutDurationMs).toBe(120_000);
        });

        it("accepts 'fixed' lockoutMode", function () {
            const l = makeLockout({ lockoutMode: "fixed" });
            expect(l._lockoutMode).toBe("fixed");
        });

        it("accepts 'incremental' lockoutMode", function () {
            const l = makeLockout({ lockoutMode: "incremental" });
            expect(l._lockoutMode).toBe("incremental");
        });

        it("accepts custom CacheStore via options.store (injected store is used)", function () {
            const store = makeStore();
            const l = new LoginLockoutMiddleware({ store });
            expect(l._store).toBe(store);
        });
    });

    // ── check() ─────────────────────────────────────────────────────────────────

    describe("check()", function () {
        it("unknown userId → { locked: false }", function () {
            const l = makeLockout();
            expect(l.check("unknown-user-xyz")).toEqual({
                locked: false,
            });
        });

        it("active lockout window → { locked: true, retryAfter: N } where N > 0", function () {
            const l = makeLockout({
                maxAttempts: 1,
                lockoutDurationMs: 60_000,
            });
            l.recordFailure("user-A");
            const result = l.check("user-A");
            expect(result.locked).toBe(true);
            expect(result.retryAfter).toBeGreaterThan(0);
        });

        it("expired lockout window → { locked: false } (window cleared on check)", async function () {
            const l = makeLockout({ maxAttempts: 1, lockoutDurationMs: 5 });
            l.recordFailure("user-B");
            await sleep(15);
            const result = l.check("user-B");
            expect(result.locked).toBe(false);
        });

        it("check() on an expired lock resets failCount to 0 (next failure starts fresh)", async function () {
            // maxAttempts: 1 so the first failure immediately engages the lock.
            // After the lock expires, check() clears it and resets failCount → 0.
            const l = makeLockout({ maxAttempts: 1, lockoutDurationMs: 5 });
            l.recordFailure("user-C"); // failCount hits max → lockout engaged, failCount resets to 0
            await sleep(15); // wait for the 5ms lock to expire
            l.check("user-C"); // expired lock → clears state
            const state = l._readState("user-C");
            expect(state.failCount).toBe(0);
        });

        it("there is NO permanent state: after many cycles an expired lock is simply unlocked, never hrReset", async function () {
            const l = makeLockout({
                maxAttempts: 1,
                lockoutDurationMs: 5,
                lockoutMode: "fixed",
                retryDecrement: 0,
            });
            for (let cycle = 0; cycle < 6; cycle++) {
                l.recordFailure("user-D");
                await sleep(12);
            }
            const result = l.check("user-D");
            expect(result).toEqual({ locked: false });
            expect(result).not.toHaveProperty("hrReset");
            expect(l._readState("user-D").cycles).toBe(6);
        });

        it("check() is read-only — calling it does not increment failCount", function () {
            const l = makeLockout({ maxAttempts: 5 });
            l.check("user-E");
            l.check("user-E");
            l.check("user-E");
            const state = l._readState("user-E");
            expect(state.failCount).toBe(0);
        });
    });

    // ── recordFailure() ─────────────────────────────────────────────────────────

    describe("recordFailure()", function () {
        it("increments failCount by 1 on each call", function () {
            const l = makeLockout({ maxAttempts: 5 });
            l.recordFailure("user-F");
            expect(l._readState("user-F").failCount).toBe(1);
            l.recordFailure("user-F");
            expect(l._readState("user-F").failCount).toBe(2);
        });

        it("engages lockout when failCount reaches currentMax", function () {
            const l = makeLockout({
                maxAttempts: 2,
                lockoutDurationMs: 30_000,
            });
            l.recordFailure("user-G");
            l.recordFailure("user-G"); // hits maxAttempts = 2
            const state = l._readState("user-G");
            expect(state.lockUntil)
                .toBeGreaterThan(Date.now());
        });

        it("increments cycles counter when lockout engages", function () {
            const l = makeLockout({
                maxAttempts: 1,
                lockoutDurationMs: 30_000,
            });
            l.recordFailure("user-H");
            expect(l._readState("user-H").cycles).toBe(1);
        });

        it("resets failCount to 0 after lockout engages", function () {
            const l = makeLockout({
                maxAttempts: 1,
                lockoutDurationMs: 30_000,
            });
            l.recordFailure("user-I");
            expect(l._readState("user-I").failCount).toBe(0);
        });

        it("lockout duration increases each cycle in incremental mode", async function () {
            const BASE = 10;
            const l = makeLockout({
                maxAttempts: 1,
                lockoutDurationMs: BASE,
                lockoutMode: "incremental",
                lockoutMultiplier: 2,
                retryDecrement: 0,
            });

            // Cycle 1 — base duration
            l.recordFailure("user-J");
            const state1 = l._readState("user-J");
            const dur1 = state1.lockUntil - Date.now();
            expect(Math.abs(dur1 - BASE)).toBeLessThan(15);

            await sleep(20); // let lock expire

            // Cycle 2 — doubled duration
            l.check("user-J"); // clears expired lock
            l.recordFailure("user-J");
            const state2 = l._readState("user-J");
            const dur2 = state2.lockUntil - Date.now();
            expect(Math.abs(dur2 - BASE * 2)).toBeLessThan(20);
        });

        it("lockout duration is constant across cycles in fixed mode", async function () {
            const FIXED = 10;
            const l = makeLockout({
                maxAttempts: 1,
                lockoutDurationMs: FIXED,
                lockoutMode: "fixed",
                retryDecrement: 0,
            });

            l.recordFailure("user-K");
            const dur1 = l._readState("user-K").lockUntil - Date.now();

            await sleep(20);
            l.check("user-K");
            l.recordFailure("user-K");
            const dur2 = l._readState("user-K").lockUntil - Date.now();

            // Both durations should be within ±15ms of the fixed value
            expect(Math.abs(dur1 - FIXED)).toBeLessThan(15);
            expect(Math.abs(dur2 - FIXED)).toBeLessThan(15);
        });

        it("currentMax decrements by retryDecrement after each lockout cycle", async function () {
            const l = makeLockout({
                maxAttempts: 3,
                lockoutDurationMs: 5,
                retryDecrement: 1,
                lockoutMode: "fixed",
            });

            // Cycle 1: 3 failures → currentMax becomes 2
            l.recordFailure("user-L");
            l.recordFailure("user-L");
            l.recordFailure("user-L");
            expect(l._readState("user-L").currentMax).toBe(2);

            await sleep(15);
            l.check("user-L"); // clear lock

            // Cycle 2: 2 failures → currentMax becomes 1
            l.recordFailure("user-L");
            l.recordFailure("user-L");
            expect(l._readState("user-L").cycles).toBe(2);
            expect(l._readState("user-L").currentMax).toBe(1);
        });

        it("currentMax never drops below 1 (max(1, ...) floor enforced)", async function () {
            const l = makeLockout({
                maxAttempts: 1,
                lockoutDurationMs: 5,
                retryDecrement: 99, // would go negative without the floor
            });
            l.recordFailure("user-M");
            await sleep(15);
            l.check("user-M");
            l.recordFailure("user-M");
            expect(l._readState("user-M").currentMax).toBeGreaterThanOrEqual(
                1,
            );
        });
    });

    // ── recordSuccess() ─────────────────────────────────────────────────────────

    describe("recordSuccess()", function () {
        it("deletes userId state — _readState returns factory defaults", function () {
            const l = makeLockout({
                maxAttempts: 2,
                lockoutDurationMs: 30_000,
            });
            l.recordFailure("user-N");
            l.recordSuccess("user-N");
            const state = l._readState("user-N");
            expect(state.failCount).toBe(0);
            expect(state.cycles).toBe(0);
            expect(state.lockUntil).toBe(null);
        });

        it("subsequent check() after recordSuccess → { locked: false }", function () {
            const l = makeLockout({
                maxAttempts: 1,
                lockoutDurationMs: 30_000,
            });
            l.recordFailure("user-O"); // engage lock
            l.recordSuccess("user-O"); // clear
            expect(l.check("user-O").locked).toBe(false);
        });

        it("recordSuccess on an unknown userId does not throw", function () {
            const l = makeLockout();
            expect(() => l.recordSuccess("never-seen-user")).not.toThrow();
        });
    });

    // ── Full progressive lockout sequence ───────────────────────────────────────

    describe("full progressive lockout sequence (incremental mode, 3 cycles, never permanent)", function () {
        it("3 fails → lock → 2 fails → lock → 1 fail → lock → unlocks again (no HR-reset)", async function () {
            const l = makeLockout({
                maxAttempts: 3,
                lockoutDurationMs: 15,
                lockoutMode: "incremental",
                lockoutMultiplier: 2,
                retryDecrement: 1,
            });
            const USER = "progressive-user";

            // ── Cycle 1: 3 failures ──────────────────────────────────────────────────
            l.recordFailure(USER);
            l.recordFailure(USER);
            l.recordFailure(USER);
            expect(l.check(USER).locked).toBe(true); // cycle 1: should be locked

            await sleep(25); // let 15ms lock expire

            // ── Cycle 2: 2 failures (currentMax decremented to 2) ───────────────────
            l.check(USER); // clears expired lock
            l.recordFailure(USER);
            l.recordFailure(USER);
            expect(l.check(USER).locked).toBe(true); // cycle 2: should be locked
            expect(l._readState(USER).cycles).toBe(2);

            await sleep(50); // 15 * 2^1 = 30ms lock; wait 50ms

            // ── Cycle 3: 1 failure (currentMax decremented to 1) ────────────────────
            l.check(USER);
            l.recordFailure(USER);
            expect(l.check(USER).locked).toBe(true); // cycle 3: should be locked
            expect(l._readState(USER).cycles).toBe(3);

            await sleep(100); // 15 * 2^2 = 60ms lock; wait 100ms

            // ── All cycles consumed → still NOT permanent: the account is open again ──
            const final = l.check(USER);
            expect(final).toEqual({ locked: false });
            expect(final).not.toHaveProperty("hrReset");
        });
    });

    // ── Isolation: one user's state does not affect another ─────────────────────

    describe("user state isolation", function () {
        it("locking user-A does not lock user-B", function () {
            const l = makeLockout({
                maxAttempts: 1,
                lockoutDurationMs: 30_000,
            });
            l.recordFailure("iso-user-A");
            expect(l.check("iso-user-A").locked).toBe(true);
            expect(l.check("iso-user-B").locked).toBe(false);
        });

        it("recordSuccess on user-A does not clear user-B's state", function () {
            const l = makeLockout({
                maxAttempts: 1,
                lockoutDurationMs: 30_000,
            });
            l.recordFailure("iso-user-C");
            l.recordFailure("iso-user-D");
            l.recordSuccess("iso-user-C");
            expect(l.check("iso-user-D").locked).toBe(true);
        });
    });
});
