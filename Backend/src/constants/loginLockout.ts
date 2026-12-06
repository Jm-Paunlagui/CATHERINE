/**
 * @fileoverview Limits for the login lockout and the per-username failure
 * spread (soft delay + distributed-attack alert). Env is read once at module
 * load; invalid values fall back to the defaults and are clamped to their
 * hard ceilings. Frozen.
 *
 * The hard lock is keyed on (user, IP bucket) and never exceeds MAX_LOCK_MS:
 * no lockout is permanent, so an anonymous attacker cannot lock the owner out.
 *
 * @author senior-nodejs-engineer
 */

import { positiveIntEnv } from "./rateLimits";

/** Hard ceiling for any single lock, ms (15 min). */
const MAX_LOCK_CEILING_MS = 900_000;
/** Hard ceiling for the soft delay, ms. */
const SOFT_DELAY_CEILING_MS = 5000;

const LOGIN_LOCKOUT_LIMITS = Object.freeze({
    MAX_LOCK_MS: Math.min(positiveIntEnv("LOGIN_LOCKOUT_MAX_DURATION_MS", MAX_LOCK_CEILING_MS), MAX_LOCK_CEILING_MS),
    SOFT_DELAY_FREE_FAILURES: 3,
    SOFT_DELAY_BASE_MS: positiveIntEnv("LOGIN_SOFT_DELAY_BASE_MS", 250),
    SOFT_DELAY_MAX_MS: Math.min(positiveIntEnv("LOGIN_SOFT_DELAY_MAX_MS", 3000), SOFT_DELAY_CEILING_MS),
    SOFT_DELAY_MAX_CEILING_MS: SOFT_DELAY_CEILING_MS,
    SPREAD_WINDOW_MS: 900_000,
    ALERT_DISTINCT_IPS: positiveIntEnv("LOGIN_FAILURE_ALERT_DISTINCT_IPS", 5),
    /**
     * Failed sign-ins on ONE username, from ANY addresses, within SPREAD_WINDOW_MS
     * before the account is treated as under attack: maximum soft delay plus the
     * critical alert. Never a block (strangers must not lock the owner out). 30 is
     * 6x the per-(user, address) lock budget and ~10x what an owner and colleagues
     * mistyping one shared id produce in 15 min; it also pins the entry in the
     * spread map (see LoginFailureSpread).
     */
    ACCOUNT_FAILURE_BUDGET: 30,
    IPS_PER_USER_MAX: 32,
    MAX_KEYS: 100_000,
});

export { LOGIN_LOCKOUT_LIMITS };
