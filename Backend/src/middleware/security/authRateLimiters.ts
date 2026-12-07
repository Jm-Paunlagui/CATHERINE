

/**
 * @fileoverview The auth-route rate limiters (shared-PC sign-in
 * limits). They replace the single per-IP `authRateLimiter`, which made
 * every user on a shared PC spend one 5-per-15-min budget and
 * counted successful sign-ins and refreshes against it.
 *
 * | Limiter                  | Key                                   | Limit      | Counts   |
 * | ------------------------ | ------------------------------------- | ---------- | -------- |
 * | loginIpLimiter (first)   | login:ip:<ip>                         | 30 / 15 m  | failures |
 * | loginIp48Limiter       | login:ip48:<ipv6 /48>                 | 600 / 15 m | failures |
 * | loginUserLimiter         | login:u:<ip>:<canonical userId>       | 5 / 15 m   | failures |
 * | refreshRateLimiter       | refresh:f:<hash(fid)> or refresh:ip:<ip>    | 20 / 15 m  | all      |
 * | changePasswordRateLimiter| pwchange:<canonical sub>              | 5 / 15 m   | all      |
 *
 * Counting a "failure" is reserve-then-refund (see RateLimiterMiddleware): the
 * hit is taken atomically BEFORE the credential check, so parallel guesses each
 * need a slot (CWE-307), and is given back when the request succeeds. The IP
 * ceiling runs first so refused requests never create per-user keys, and it
 * refunds its hit when the per-user limiter refuses (hammering one account does
 * not block colleagues on the same PC).
 *
 * Key hygiene: a user-supplied id only enters a key when its canonical form is
 * 1-64 chars of `[A-Za-z0-9._@-]` (CWE-400 key flooding, CWE-117); everything
 * else collapses to one `-` segment. A refresh family only keys a bucket when the
 * signed cookie fully verifies (CWE-290/CWE-345).
 *
 * @author senior-nodejs-engineer
 */

import type { Request, Response } from "express";
import { RateLimiterMiddleware, RateLimiterGroup } from "./RateLimiterMiddleware";
import { AUTH_RATE_LIMITS, RATE_LIMIT_COUNT_MODES } from "../../constants/authRateLimits";
import { ipBucket48 } from "../../utils/http/ipBucket";
import { canonicalUserKey } from "../../utils/auth/userKey";
import { refreshFamilyOf } from "../../utils/auth/refreshFamily";
import { getStatusTitle } from "../../constants/responses";
import { COOKIE_NAMES } from "../../constants/authTokens";
import { hashJti } from "../../utils/auth/tokenClaims";

/** Name of the refresh cookie (shared constant; never import AuthService here). */
const REFRESH_COOKIE = COOKIE_NAMES.REFRESH;

const ipOf = (req: Request) => RateLimiterMiddleware.clientKey(req);

/**
 * Canonical user segment for a login key, or `-` when unusable.
 *
 * @param {unknown} userId
 * @returns {string}
 */
function userSegment(userId: unknown): string {
  const usable =
    typeof userId === "string" ||
    (typeof userId === "number" && Number.isFinite(userId));
  if (!usable) return AUTH_RATE_LIMITS.NO_USER_KEY;
  const canonical = canonicalUserKey(userId);
  return AUTH_RATE_LIMITS.USER_KEY_RE.test(canonical)
    ? canonical
    : AUTH_RATE_LIMITS.NO_USER_KEY;
}

/** @param {import("express").Request} req @returns {string} */
function loginIpKey(req: import("express").Request): string {
  return `rl:login:ip:${ipOf(req)}`;
}

/** /48 key for IPv6 (IPv4 keeps its own address; IPv4-mapped IPv6 becomes IPv4). */
function loginIp48Key(req: import("express").Request): string {
  return `rl:login:ip48:${ipBucket48(RateLimiterMiddleware.extractIp(req))}`;
}

/** @param {import("express").Request} req @returns {string} */
function loginUserKey(req: import("express").Request): string {
  return `rl:login:u:${ipOf(req)}:${userSegment(req.body?.userId)}`;
}

/** @param {import("express").Request} req @returns {string} */
function refreshKey(req: import("express").Request): string {
  const fid = refreshFamilyOf(req.signedCookies?.[REFRESH_COOKIE]);
  // Hashed: the limiter key is logged, and the raw family id must not be (CWE-532).
  return fid ? `rl:refresh:f:${hashJti(fid).slice(0, 32)}` : `rl:refresh:ip:${ipOf(req)}`;
}

/** @param {import("express").Request} req @returns {string} */
function changePasswordKey(req: import("express").Request): string {
  const sub = req.user?.sub;
  if (sub === undefined || sub === null || sub === "") return `rl:pwchange:ip:${ipOf(req)}`;
  return `rl:pwchange:${canonicalUserKey(sub)}`;
}

/** Shared 429 body (unchanged from the former auth limiter; the UI parses it). */
const onLimit = (req: Request, res: Response, { retryAfter }: { retryAfter: number }) =>
  res.status(429).json({
    status: "error",
    code: 429,
    title: getStatusTitle(429),
    message: "Too many attempts. Please wait before trying again.",
    error: {
      type: "RateLimitExceeded",
      details: [{ field: "retryAfter", issue: `${retryAfter} seconds` }],
    },
  });

const make = (
  cfg: { MAX: number; WINDOW_MS: number; LABEL: string },
  keyBy: import("./RateLimiterMiddleware").KeyGenerator,
  countMode: NonNullable<import("./RateLimiterMiddleware").RateLimiterOptions["countMode"]>,
  skip: import("./RateLimiterMiddleware").RateLimiterOptions["skip"] = null,
) =>
  new RateLimiterMiddleware({
    max: cfg.MAX,
    windowMs: cfg.WINDOW_MS,
    label: cfg.LABEL,
    keyBy,
    countMode,
    maxKeys: AUTH_RATE_LIMITS.MAX_STORE_KEYS,
    // A full store must not hand fresh keys free guesses (CWE-770 / CWE-307).
    onStoreFull: "closed",
    skip,
    onLimit,
  });

const loginIpLimiter = make(
  AUTH_RATE_LIMITS.LOGIN_IP,
  loginIpKey,
  RATE_LIMIT_COUNT_MODES.FAILURES,
);
/** IPv4 already has its own address key in `loginIpLimiter`; this tier only adds the IPv6 /48 ceiling. */
const loginIp48Limiter = make(
  AUTH_RATE_LIMITS.LOGIN_IP48,
  loginIp48Key,
  RATE_LIMIT_COUNT_MODES.FAILURES,
  (req) => !ipBucket48(RateLimiterMiddleware.extractIp(req)).includes(":"),
);
const loginUserLimiter = make(
  AUTH_RATE_LIMITS.LOGIN_USER,
  loginUserKey,
  RATE_LIMIT_COUNT_MODES.FAILURES,
);
const refreshRateLimiter = make(
  AUTH_RATE_LIMITS.REFRESH,
  refreshKey,
  RATE_LIMIT_COUNT_MODES.ALL,
);
const changePasswordRateLimiter = make(
  AUTH_RATE_LIMITS.CHANGE_PASSWORD,
  changePasswordKey,
  RATE_LIMIT_COUNT_MODES.ALL,
);

const authRateLimiters = new RateLimiterGroup([
  loginIpLimiter,
  loginIp48Limiter,
  loginUserLimiter,
  refreshRateLimiter,
  changePasswordRateLimiter,
]);

export { loginIpKey, loginIp48Key, loginUserKey, refreshKey, changePasswordKey, loginIpLimiter, loginIp48Limiter, loginUserLimiter, refreshRateLimiter, changePasswordRateLimiter, authRateLimiters };
