/**
 * @fileoverview Caps and limits for the per-IP request limiters and the
 * suspicious-IP tracker. Env is read once at module load; an invalid value
 * falls back to the default. Frozen. No imports.
 *
 * - MAX_KEYS bounds every RateLimiterMiddleware counter store (CWE-400); past
 *   it a generic limiter fails open (the lockout and strike blocks stay the hard
 *   controls). Matches the cluster primary's per-counter cap.
 * - PRE_PARSE is the cheap per-IP limiter mounted at step 2a, above Traceability
 *   and the body parsers.
 * - SECURITY_FILTER_MAX_URL_CHARS is the decoded-URL ceiling above which
 *   SecurityFilterMiddleware answers 414.
 *
 * @author senior-nodejs-engineer
 */

import { CLUSTER_RPC_LIMITS } from "./clusterIpc";

/**
 * Reads a positive-integer env var.
 *
 * @param {string} name - Env var name.
 * @param {number} fallback - Value used when unset or invalid.
 * @returns {number}
 */
function positiveIntEnv(name: string, fallback: number): number {
    const raw = process.env[name];
    if (raw === undefined || raw.trim() === "") return fallback;
    const n = Number(raw);
    return Number.isSafeInteger(n) && n > 0 ? n : fallback;
}

/**
 * Reads a non-negative-integer env var (0 is a valid value).
 *
 * @param {string} name - Env var name.
 * @param {number} fallback - Value used when unset or invalid.
 * @returns {number}
 */
function nonNegativeIntEnv(name: string, fallback: number): number {
    const raw = process.env[name];
    if (raw === undefined || raw.trim() === "") return fallback;
    const n = Number(raw);
    return Number.isSafeInteger(n) && n >= 0 ? n : fallback;
}

const RATE_LIMIT_DEFAULTS = Object.freeze({
    /** Counter keys per limiter store (env `RATE_LIMIT_MAX_KEYS`). */
    MAX_KEYS: positiveIntEnv("RATE_LIMIT_MAX_KEYS", 200_000),
    /** Step-2a pre-parse limiter. */
    PRE_PARSE: Object.freeze({
        MAX: positiveIntEnv("PRE_PARSE_RATE_LIMIT_MAX", 600),
        WINDOW_MS: positiveIntEnv("PRE_PARSE_RATE_LIMIT_WINDOW_MS", 60_000),
        LABEL: "RateLimit:pre-parse",
        /** Min gap between per-request refusal log lines (env `PRE_PARSE_REFUSAL_LOG_GAP_MS`; 0 logs every refusal). */
        REFUSAL_LOG_GAP_MS: nonNegativeIntEnv("PRE_PARSE_REFUSAL_LOG_GAP_MS", CLUSTER_RPC_LIMITS.REJECT_LOG_GAP_MS),
    }),
    /** SuspiciousIpTracker record cap. */
    SUSPICIOUS_IP_MAX_KEYS: 100_000,
    /** IdempotencyMiddleware store cap. */
    IDEMPOTENCY_MAX_KEYS: 50_000,
});

/** Decoded request URL length above which SecurityFilterMiddleware answers 414. */
const SECURITY_FILTER_MAX_URL_CHARS = 4096;

export { RATE_LIMIT_DEFAULTS, SECURITY_FILTER_MAX_URL_CHARS, positiveIntEnv };
