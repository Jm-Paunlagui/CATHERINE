

/**
 * @fileoverview Pure login-lockout arithmetic.
 *
 * The decision logic of the per-user lockout, separated from WHERE the state
 * lives so the SAME rules run in two places:
 *   - `LoginLockoutMiddleware` (per-worker CacheStore; single-process mode and
 *     the cluster fallback), and
 *   - `LoginLockoutState` on the cluster primary (the shared, cluster-wide
 *     counters - the fix for "effective threshold = workers x max").
 *
 * Holds the resolved configuration, hence a class. No I/O, no logger, no clock
 * of its own: `now` is always passed in. Every method is O(1).
 *
 * State shape:
 *   { cycles: number, currentMax: number, failCount: number, lockUntil: number|null }
 *
 * No lockout is permanent: every lock lasts at most `maxLockMs` (default and
 * hard ceiling 15 min), and the state is keyed on (user, client network) by the
 * caller, so an anonymous attacker can never lock the owner out of their own
 * account (CWE-645 / account-lockout DoS). The former HR-reset state is gone.
 *
 * Race fix (CWE-307): `fail()` ignores a failure that arrives while the account
 * is ALREADY locked. Concurrent in-flight attempts that passed `check()` before
 * the lock engaged used to push `failCount` past the threshold and engage a
 * SECOND lock cycle. They are now ignored with the state left unchanged.
 *
 * @author senior-nodejs-engineer
 */

import { LOGIN_LOCKOUT_LIMITS } from "../../constants/loginLockout";

const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_LOCKOUT_MODE = "incremental"; // 'fixed' | 'incremental'
const DEFAULT_LOCKOUT_DURATION_MS = 30_000; // 30 s
const DEFAULT_LOCKOUT_MULTIPLIER = 2;
const DEFAULT_RETRY_DECREMENT = 1;

/** One account's lockout counters (persisted per user). */
type LockoutState = { cycles: number; currentMax: number; failCount: number; lockUntil: number | null };

class LoginLockoutPolicy {
    declare retryDecrement: number;
    declare maxLockMs: number;
    declare lockoutMultiplier: number;
    declare lockoutDurationMs: number;
    declare lockoutMode: string;
    declare maxAttempts: number;
    /**
     * Each option falls back to its LOGIN_* environment variable, then to the
     * default (read once, at construction).
     *
     * @param {object} [options]
     * @param {number} [options.maxAttempts]       - LOGIN_MAX_ATTEMPTS. Default 3.
     * @param {string} [options.lockoutMode]       - LOGIN_LOCKOUT_MODE 'fixed' | 'incremental'. Default 'incremental'.
     * @param {number} [options.lockoutDurationMs] - LOGIN_LOCKOUT_DURATION_MS. Default 30000.
     * @param {number} [options.lockoutMultiplier] - LOGIN_LOCKOUT_MULTIPLIER. Default 2.
     * @param {number} [options.maxLockMs]         - Longest single lock, ms. Default LOGIN_LOCKOUT_MAX_DURATION_MS, never above 900000.
     * @param {number} [options.retryDecrement]    - LOGIN_RETRY_DECREMENT. Default 1.
     */
    constructor(options: { maxAttempts?: number; lockoutMode?: string; lockoutDurationMs?: number; lockoutMultiplier?: number; maxLockMs?: number; retryDecrement?: number; } = {}) {
        this.maxAttempts =
            options.maxAttempts ??
            parseInt(process.env.LOGIN_MAX_ATTEMPTS || String(DEFAULT_MAX_ATTEMPTS), 10);
        this.lockoutMode =
            options.lockoutMode ?? (process.env.LOGIN_LOCKOUT_MODE || DEFAULT_LOCKOUT_MODE);
        this.lockoutDurationMs =
            options.lockoutDurationMs ??
            parseInt(process.env.LOGIN_LOCKOUT_DURATION_MS || String(DEFAULT_LOCKOUT_DURATION_MS), 10);
        this.lockoutMultiplier =
            options.lockoutMultiplier ??
            parseFloat(process.env.LOGIN_LOCKOUT_MULTIPLIER || String(DEFAULT_LOCKOUT_MULTIPLIER));
        this.maxLockMs = Math.min(options.maxLockMs ?? LOGIN_LOCKOUT_LIMITS.MAX_LOCK_MS, LOGIN_LOCKOUT_LIMITS.MAX_LOCK_MS);
        this.retryDecrement =
            options.retryDecrement ??
            parseInt(process.env.LOGIN_RETRY_DECREMENT || String(DEFAULT_RETRY_DECREMENT), 10);
    }

    /**
     * Policy read purely from the environment (what every worker and the
     * primary resolve identically).
     *
     * @returns {LoginLockoutPolicy}
     */
    static fromEnv(): LoginLockoutPolicy {
        return new LoginLockoutPolicy();
    }

    /**
     * A fresh, never-failed state.
     *
     * @returns {{cycles: number, currentMax: number, failCount: number, lockUntil: number|null}}
     */
    initial(): LockoutState {
        return {
            cycles: 0,
            currentMax: this.maxAttempts,
            failCount: 0,
            lockUntil: null,
        };
    }

    /**
     * Evaluates `state` at `now` WITHOUT counting anything. An expired lock
     * window is cleared on the returned state (`changed: true` tells the caller
     * to persist it).
     *
     * @param {object} state
     * @param {number} now - epoch ms
     * @returns {{state: object, changed: boolean, locked: boolean, retryAfter?: number}}
     */
    evaluate(state: LockoutState, now: number): { state: LockoutState; changed: boolean; locked: boolean; retryAfter?: number; } {
        if (state.lockUntil && now < state.lockUntil) {
            return {
                state,
                changed: false,
                locked: true,
                retryAfter: Math.ceil((state.lockUntil - now) / 1000),
            };
        }

        let next = state;
        let changed = false;
        if (state.lockUntil && now >= state.lockUntil) {
            next = { ...state, lockUntil: null, failCount: 0 };
            changed = true;
        }

        return { state: next, changed, locked: false };
    }

    /**
     * Counts one failed attempt at `now`; engages a lockout when `failCount`
     * reaches `currentMax`. A failure arriving while the account is already
     * locked is IGNORED and the state is returned unchanged (race fix).
     *
     * `failCount` / `currentMax` in the result are the values AT THE MOMENT OF
     * the failure (before an engaged lock resets/decrements them) - what the
     * "Failed login attempt (n/max)" log line shows.
     *
     * @param {object} state
     * @param {number} now - epoch ms
     * @returns {{state: object, failCount: number, currentMax: number, cycles: number, engaged: boolean, ignored: boolean, lockDurationMs: number|null}}
     */
    fail(state: LockoutState, now: number): { state: LockoutState; failCount: number; currentMax: number; cycles: number; engaged: boolean; ignored: boolean; lockDurationMs: number | null; } {
        if (state.lockUntil && now < state.lockUntil) {
            return {
                state,
                failCount: state.failCount,
                currentMax: state.currentMax,
                cycles: state.cycles,
                engaged: false,
                ignored: true,
                lockDurationMs: null,
            };
        }

        const next = { ...state };
        // Clear any expired lockout first
        if (next.lockUntil && now >= next.lockUntil) {
            next.lockUntil = null;
            next.failCount = 0;
        }

        next.failCount += 1;
        const failCount = next.failCount;
        const currentMax = next.currentMax;

        let engaged = false;
        let lockDurationMs: number | null = null;
        if (next.failCount >= next.currentMax) {
            next.cycles += 1;
            lockDurationMs = Math.min(
                this.maxLockMs,
                this.lockoutMode === "fixed"
                    ? this.lockoutDurationMs
                    : this.lockoutDurationMs * Math.pow(this.lockoutMultiplier, next.cycles - 1),
            );
            next.lockUntil = now + lockDurationMs;
            next.currentMax = Math.max(1, next.currentMax - this.retryDecrement);
            next.failCount = 0;
            engaged = true;
        }

        return {
            state: next,
            failCount,
            currentMax,
            cycles: next.cycles,
            engaged,
            ignored: false,
            lockDurationMs,
        };
    }
}

export { LoginLockoutPolicy };
export type { LockoutState };
