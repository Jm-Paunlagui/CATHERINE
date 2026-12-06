/**
 * @fileoverview Per-username failed-login spread: the soft delay and the
 * distributed-attack alert.
 *
 * The hard lock is keyed on (user, client network), so an attacker spraying one
 * account from many networks never trips it. This class watches the OTHER axis:
 * failures per USERNAME in a window, plus how many distinct client buckets they
 * came from.
 *   - `delayMs`: an exponential, capped delay applied to EVERY attempt on that
 *     username (right or wrong password alike, so it is no timing oracle and the
 *     owner is never refused, only slowed by at most `maxMs`).
 *   - `recordFailure`: counts a failure and reports, once per window, when the
 *     failures came from >= `alertDistinctIps` distinct buckets.
 *
 * Unknown usernames take the identical path, so nothing here enumerates accounts.
 *
 * Account budget (CWE-307): `accountBudget` failures on one username within the
 * window, from ANY addresses, count as an attack on that account even when they
 * come from few networks. The response is an escalation, never a block: the
 * maximum soft delay (`delayMs` returns `maxMs`) and the same critical alert
 * (`reason: "account-budget"`), once per window. The owner is never refused, so a
 * stranger cannot lock a real user out.
 *
 * State is bounded: entries keep at most `ipsPerUserMax` buckets and a lapsed
 * window resets its entry. The map holds at most `maxKeys` users in two LRU maps:
 * `_entries` (evictable, least-recently-written first) and `_pinned` (entries that
 * alerted or reached `accountBudget` within their window). Spraying `maxKeys`
 * usernames can therefore never evict a pinned target and reset its delay / alert
 * state: the oldest UNPINNED entry goes instead, and when everything is pinned a
 * NEW username is simply not tracked (it gets no delay, i.e. the base behaviour)
 * rather than displacing a pinned one. Pinned entries whose window lapsed are
 * released by a bounded sweep (`SWEEP_BATCH` per refused insert). No timers, no
 * logger, no I/O.
 *
 * CLUSTER: this state is PER WORKER (no RPC). The soft delay and the alert are
 * therefore counted per worker: the effective alert threshold is up to
 * `alertDistinctIps` x workers distinct buckets, and the delay curve is reached
 * up to workers x faster in failures. The hard lock stays cluster-wide.
 *
 * Complexity: O(1) per call (Set add / Map delete+set).
 *
 * @author senior-nodejs-engineer
 */

import { LOGIN_LOCKOUT_LIMITS } from "../../constants/loginLockout";

/** Tunables (defaults come from LOGIN_LOCKOUT_LIMITS). */
type LoginFailureSpreadOptions = {
    windowMs?: number;
    freeFailures?: number;
    baseMs?: number;
    maxMs?: number;
    alertDistinctIps?: number;
    ipsPerUserMax?: number;
    maxKeys?: number;
    /** Failures per username (any addresses) per window that force the max delay + alert. */
    accountBudget?: number;
};

type SpreadEntry = { windowStart: number; failures: number; ips: Set<string>; alerted: boolean };

/** Why `recordFailure` raised its alert. */
type SpreadAlertReason = "distinct-ips" | "account-budget";
type SpreadResult = { failures: number; distinctIps: number; alert: boolean; reason?: SpreadAlertReason };

/** Pinned entries inspected per refused insert (keeps the sweep O(1)). */
const SWEEP_BATCH = 16;

/** Largest exponent applied to the delay base (2^20 already exceeds any cap). */
const MAX_EXPONENT = 20;

class LoginFailureSpread {
    declare _windowMs: number;
    declare _freeFailures: number;
    declare _baseMs: number;
    declare _maxMs: number;
    declare _alertDistinctIps: number;
    declare _ipsPerUserMax: number;
    declare _maxKeys: number;
    declare _accountBudget: number;
    declare _entries: Map<string, SpreadEntry>;
    declare _pinned: Map<string, SpreadEntry>;

    /** @param {LoginFailureSpreadOptions} [options] */
    constructor(options: LoginFailureSpreadOptions = {}) {
        this._windowMs = options.windowMs ?? LOGIN_LOCKOUT_LIMITS.SPREAD_WINDOW_MS;
        this._freeFailures = options.freeFailures ?? LOGIN_LOCKOUT_LIMITS.SOFT_DELAY_FREE_FAILURES;
        this._baseMs = options.baseMs ?? LOGIN_LOCKOUT_LIMITS.SOFT_DELAY_BASE_MS;
        this._maxMs = Math.min(options.maxMs ?? LOGIN_LOCKOUT_LIMITS.SOFT_DELAY_MAX_MS, LOGIN_LOCKOUT_LIMITS.SOFT_DELAY_MAX_CEILING_MS);
        this._alertDistinctIps = options.alertDistinctIps ?? LOGIN_LOCKOUT_LIMITS.ALERT_DISTINCT_IPS;
        this._ipsPerUserMax = options.ipsPerUserMax ?? LOGIN_LOCKOUT_LIMITS.IPS_PER_USER_MAX;
        this._maxKeys = options.maxKeys ?? LOGIN_LOCKOUT_LIMITS.MAX_KEYS;
        this._accountBudget = options.accountBudget ?? LOGIN_LOCKOUT_LIMITS.ACCOUNT_FAILURE_BUDGET;
        this._entries = new Map();
        this._pinned = new Map();
    }

    /** @returns {number} tracked usernames */
    get size(): number {
        return this._entries.size + this._pinned.size;
    }

    /**
     * Delay to apply before handling an attempt on this username.
     * 0 up to `freeFailures` failures in the window, then
     * `min(maxMs, baseMs * 2^(failures - freeFailures))`.
     *
     * @param {string} userKey - canonical username
     * @param {number} now - epoch ms
     * @returns {number} milliseconds (0 when none)
     */
    delayMs(userKey: string, now: number): number {
        const e = this._pinned.get(userKey) ?? this._entries.get(userKey);
        if (!e || now - e.windowStart >= this._windowMs) return 0;
        if (e.failures >= this._accountBudget) return this._maxMs;
        const over = e.failures - this._freeFailures;
        if (over <= 0) return 0;
        return Math.min(this._maxMs, this._baseMs * 2 ** Math.min(over, MAX_EXPONENT));
    }

    /**
     * Counts one failed attempt.
     *
     * @param {string} userKey - canonical username
     * @param {string} ipKey - client bucket (`ipBucket`)
     * @param {number} now - epoch ms
     * @returns {SpreadResult} `alert` is true only on the first crossing, per
     *   window, of the distinct-bucket threshold or the account budget (`reason`
     *   says which). A username that could not be tracked (map full of pinned
     *   entries) reports `{ failures: 1, distinctIps: 1, alert: false }`.
     */
    recordFailure(userKey: string, ipKey: string, now: number): SpreadResult {
        let e = this._pinned.get(userKey) ?? this._entries.get(userKey);
        if (!e || now - e.windowStart >= this._windowMs) {
            const known = e !== undefined; // a lapsed entry is replaced in place: no new slot
            if (!known && !this._makeRoom(now)) return { failures: 1, distinctIps: 1, alert: false };
            e = { windowStart: now, failures: 0, ips: new Set(), alerted: false };
        }
        e.failures += 1;
        if (e.ips.size < this._ipsPerUserMax || e.ips.has(ipKey)) e.ips.add(ipKey);

        let alert = false;
        let reason: SpreadAlertReason | undefined;
        if (!e.alerted) {
            if (e.ips.size >= this._alertDistinctIps) reason = "distinct-ips";
            else if (e.failures >= this._accountBudget) reason = "account-budget";
            if (reason) {
                e.alerted = true;
                alert = true;
            }
        }

        // delete+set keeps Map order = least-recently-written first (LRU). An entry that
        // alerted or spent the budget lives in `_pinned`, which eviction never touches.
        this._entries.delete(userKey);
        this._pinned.delete(userKey);
        (e.alerted || e.failures >= this._accountBudget ? this._pinned : this._entries).set(userKey, e);
        return { failures: e.failures, distinctIps: e.ips.size, alert, ...(reason ? { reason } : {}) };
    }

    /**
     * Frees one slot for a NEW username: nothing when below the cap, else the
     * oldest unpinned entry, else (after a bounded sweep of lapsed pinned entries)
     * nothing, and the caller must not track the newcomer.
     *
     * @param {number} now - epoch ms
     * @returns {boolean} true when a slot is available
     */
    _makeRoom(now: number): boolean {
        if (this.size < this._maxKeys) return true;
        const oldest = this._entries.keys().next();
        if (!oldest.done) {
            this._entries.delete(oldest.value);
            return true;
        }
        // Everything is pinned: release lapsed ones (at most SWEEP_BATCH looked at; live
        // ones go to the back so the next sweep sees different entries).
        let looked = 0;
        for (const [k, e] of this._pinned) {
            if (looked++ >= SWEEP_BATCH) break;
            if (now - e.windowStart >= this._windowMs) {
                this._pinned.delete(k);
                return true;
            }
            this._pinned.delete(k);
            this._pinned.set(k, e);
        }
        return false;
    }
}

export { LoginFailureSpread };
export type { LoginFailureSpreadOptions, SpreadResult, SpreadAlertReason };
