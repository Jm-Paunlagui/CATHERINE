

/**
 * @fileoverview Sliding Window Counter rate limiter middleware.
 * O(1) memory per key, ~0.003% error rate, IETF RateLimit-* headers.
 */

import type { NextFunction, Request, Response } from "express";
import { SlidingWindowCounter } from "./SlidingWindowCounter";
import { clusterRpc } from "../../utils/cluster/ClusterRpcClient";
import { validateArgs } from "../../utils/cluster/ipcSchemas";
import { CLUSTER_RPC_METHODS, CLUSTER_RPC_TIMEOUTS, CLUSTER_RPC_LIMITS, CLUSTER_RL_FALLBACK_REASONS } from "../../constants/clusterIpc";
import { clusterMessages } from "../../constants/messages/cluster.messages";
import { middlewareMessages } from "../../constants/messages/middleware.messages";
import { RATE_LIMIT_COUNT_MODES } from "../../constants/authRateLimits";
import { getStatusTitle } from "../../constants/responses";
import { logger } from "../../utils/logger";
import { snowflake } from "../../utils/snowflake";
import { ipBucket } from "../../utils/http/ipBucket";
import { RATE_LIMIT_DEFAULTS } from "../../constants/rateLimits";
import { requestContext } from "../../utils/requestContext";
import { applyEarlyRefusalCors } from "./earlyRefusalCors";

/**
 * Health-probe paths that bypass rate limiting.
 *
 * This limiter is mounted with a bare `app.use(...)` in app.js (step 13), so
 * `req.path` here is the FULL request path — `/api/v1/health/ready`, never a
 * router-relative `/ready`. The previous literal check (`req.path ===
 * "/api/health"`) matched no route this server has ever exposed (the routes are
 * `/api/v1/health`, `/api/v1/health/live`, `/api/v1/health/ready` — see
 * routes/index.js), so the bypass was dead code and probes shared the default
 * 100-req/15-min per-IP bucket with real traffic. A monitor polling
 * /health/ready every 5s spends 180 requests per window and starts collecting
 * 429s — which reads as "backend unhealthy" to whatever is watching, i.e. the
 * rate limiter manufactures the outage the probe exists to detect.
 *
 * The `(\/|$)` anchor keeps `/api/v1/healthcheck` from bypassing; `v\d+` keeps
 * this working when the API version is bumped.
 *
 * @constant {RegExp}
 */
const HEALTH_PATH_RE = /^\/api\/v\d+\/health(\/|$)/;

/** One counted hit: SlidingWindowCounter.hit() plus where it was counted. */
type HitResult = ReturnType<SlidingWindowCounter["hit"]> & { source: "local" | "shared"; storeFull?: boolean };
/** What a limiter does with a client it cannot count because its counter store is full. */
type StoreFullMode = "open" | "closed";
const STORE_FULL_MODES: readonly StoreFullMode[] = Object.freeze(["open", "closed"]);
type KeyGenerator = (req: Request) => string;
type RateLimiterOptions = {
  max?: number;
  windowMs?: number;
  /** A named key generator (see keyGenerators) or a custom one. */
  keyBy?: "ip" | "user" | "apiKey" | "ipAndRoute" | "userAndRoute" | KeyGenerator;
  skip?: ((req: Request) => boolean) | null;
  onLimit?: ((req: Request, res: Response, info: HitResult & { retryAfter: number; max: number; windowMs: number }) => unknown) | null;
  dryRun?: boolean;
  label?: string;
  countMode?: "all" | "failures";
  maxKeys?: number;
  /**
   * Store at `maxKeys` and the client has no counter yet. "open" (default): admit it
   * uncounted (availability first; generic limiter). "closed": refuse with 429 +
   * Retry-After (auth limiters: a flood of fresh keys must not buy free guesses).
   * Clients that already have a counter keep being counted either way.
   */
  onStoreFull?: StoreFullMode;
  store?: import("node-cache");
  /** Count through the cluster primary (default true). false = per-worker local counting, no IPC. */
  clusterShared?: boolean;
  /**
   * Minimum gap (ms) between per-request refusal log lines; 0 (default) logs every refusal.
   * Refusals inside the gap are counted and summarised (count + distinct client buckets) on the
   * next logged line or when the gap elapses, so a flood cannot fill the disk.
   */
  refusalLogGapMs?: number;
  /** Mint req.id / X-Request-ID / body.requestId on a 429 (for limiters mounted above Traceability). */
  stampRequestId?: boolean;
};

class RateLimiterMiddleware {
  declare _store: import("node-cache");
  declare _counter: SlidingWindowCounter;
  declare _maxKeys: number;
  declare _countMode: "all" | "failures";
  declare _lastStoreFullLog: number;
  declare _onStoreFull: StoreFullMode;
  declare _lastFallbackLog: number;
  declare _sharedLabel: string;
  declare _label: string;
  declare _clusterShared: boolean;
  declare _refusalLogGapMs: number;
  declare _stampRequestId: boolean;
  declare _lastRefusalLog: number;
  declare _suppressed: number;
  declare _suppressedBuckets: Set<string>;
  declare _summaryTimer: ReturnType<typeof setTimeout> | null;
  declare _dryRun: boolean;
  declare _onLimit: RateLimiterOptions["onLimit"];
  declare _skip: RateLimiterOptions["skip"];
  declare _keyBy: NonNullable<RateLimiterOptions["keyBy"]>;
  declare _windowMs: number;
  declare _max: number;
  constructor(options: RateLimiterOptions = {}) {
    this._max =
      options.max ?? parseInt(process.env.RATE_LIMIT_MAX || "100", 10);
    this._windowMs =
      options.windowMs ??
      parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10);
    this._keyBy = options.keyBy ?? "ip";
    this._skip = options.skip ?? null;
    this._onLimit = options.onLimit ?? null;
    this._dryRun = options.dryRun ?? false;
    this._label = options.label ?? "RateLimit";
    // Counter name on the cluster primary: the label with characters the IPC
    // schema does not allow replaced, capped at 64.
    this._sharedLabel = String(this._label).replace(/[^A-Za-z0-9:_-]/g, "_").slice(0, 64) || "RateLimit";
    this._lastFallbackLog = -Infinity;
    this._lastStoreFullLog = -Infinity;
    // ALL (default): every request counts. FAILURES: a request is counted
    // up-front (reserve) and given back on finish when it succeeded.
    this._countMode = options.countMode ?? RATE_LIMIT_COUNT_MODES.ALL;
    if (!Object.values(RATE_LIMIT_COUNT_MODES).includes(this._countMode)) {
      throw new RangeError("Rate Limit countMode must be 'all' or 'failures'");
    }
    this._onStoreFull = options.onStoreFull ?? "open";
    if (!STORE_FULL_MODES.includes(this._onStoreFull)) {
      throw new RangeError("Rate Limit onStoreFull must be 'open' or 'closed'");
    }
    this._maxKeys = options.maxKeys ?? RATE_LIMIT_DEFAULTS.MAX_KEYS;
    this._clusterShared = options.clusterShared ?? true;
    this._refusalLogGapMs = options.refusalLogGapMs ?? 0;
    this._stampRequestId = options.stampRequestId ?? false;
    this._lastRefusalLog = -Infinity;
    this._suppressed = 0;
    this._suppressedBuckets = new Set();
    this._summaryTimer = null;
    // Window math lives in SlidingWindowCounter; `_store` stays the same
    // NodeCache for callers that read it directly.
    this._counter = new SlidingWindowCounter({ store: options.store, maxKeys: this._maxKeys });
    this._store = this._counter.store;

    if (this._max <= 0) throw new RangeError("Rate Limit max must be > 0");
    if (this._windowMs <= 0)
      throw new RangeError("Rate Limit windowMs must be > 0");

    this.handle = this.handle.bind(this);
  }

  handle(req: Request, res: Response, next: NextFunction) {
    if (req.method === "OPTIONS" || HEALTH_PATH_RE.test(req.path)) return next();
    if (this._skip?.(req)) return next();

    const key = this._getKey(req);

    // Cluster: the primary owns the counters so the limit is per IP across all
    // workers. Single-process (clusterRpc inactive): the synchronous local path,
    // unchanged.
    if (clusterRpc.active && this._clusterShared) return this._handleShared(req, res, next, key);

    return this._finish(req, res, next, key, this._slidingWindowCounter(key));
  }

  /**
   * Asks the primary to count this hit, then finishes exactly as the local path
   * does. A primary that times out, overflows or rejects the call is NOT a reason
   * to refuse anyone: the hit is counted locally with the full `max` (per-worker
   * limit, today's behaviour) and `CLUSTER_RL_FALLBACK` is logged at most once a
   * minute per label. Every rejection reaches `next(err)`; `next` is called once.
   */
  _handleShared(req: Request, res: Response, next: NextFunction, key: string) {
    let settled = false;
    const once = (err: unknown) => {
      if (settled) return;
      settled = true;
      next(err);
    };
    this._hitShared(key)
      .then((result) => {
        if (settled) return;
        settled = true;
        this._finish(req, res, next, key, result);
      })
      .catch((err) => {
        // _finish may already have answered; only forward when nothing did.
        if (!settled) return once(err);
        if (!res.headersSent) next(err);
      });
  }

  async _hitShared(key: string): Promise<HitResult> {
    const args = {
      label: this._sharedLabel,
      key,
      max: this._max,
      windowMs: this._windowMs,
    };
    // Values the IPC schema cannot carry (odd label, huge key, out-of-range
    // limits) are counted locally rather than rejected by the primary.
    if (!validateArgs(CLUSTER_RPC_METHODS.RL_HIT, args).ok) {
      return this._slidingWindowCounter(key);
    }
    try {
      const r = await clusterRpc.call("primary", CLUSTER_RPC_METHODS.RL_HIT, args, {
        timeoutMs: CLUSTER_RPC_TIMEOUTS.RL_HIT_MS,
      });
      if (r.fallback === true) {
        if (this._onStoreFull === "closed" && r.reason === CLUSTER_RL_FALLBACK_REASONS.STORE_FULL) {
          return this._storeFullRefusal("shared");
        }
        this._warnFallback("primary-declined");
        return this._slidingWindowCounter(key);
      }
      return {
        allowed: r.allowed,
        count: r.count,
        remaining: r.remaining,
        resetAt: r.resetAt,
        bucket: r.bucket,
        retryAt: r.retryAt,
        source: "shared",
      };
    } catch (err) {
      this._warnFallback(err?.code ?? err?.message ?? "error");
      return this._slidingWindowCounter(key);
    }
  }

  /** CLUSTER_RL_FALLBACK, at most once a minute per limiter label. */
  _warnFallback(reason: unknown) {
    const now = Date.now();
    if (now - this._lastFallbackLog < CLUSTER_RPC_LIMITS.REJECT_LOG_GAP_MS) return;
    this._lastFallbackLog = now;
    logger.warning(clusterMessages.CLUSTER_RL_FALLBACK(this._label, String(reason)));
  }

  /** Headers, limit refusal and pass log: shared by the local and cluster paths. */
  _finish(req: Request, res: Response, next: NextFunction, key: string, result: HitResult) {
    this._setHeaders(res, {
      limit: this._max,
      remaining: result.remaining,
      resetAt: result.resetAt,
      windowMs: this._windowMs,
    });

    if (!result.allowed) {
      // Real earliest admit time (`retryAt`), never less than 1 s.
      const retryAfter = Math.max(
        1,
        Math.ceil(((result.retryAt ?? result.resetAt) - Date.now()) / 1000),
      );
      res.setHeader("Retry-After", retryAfter);
      // Lets an earlier FAILURES-mode limiter on this request give its hit back.
      if (!this._dryRun && res.locals) res.locals.rateLimitedBy = this._label;

      // Mounted above Traceability (stampRequestId): no id exists yet, so mint one
      // of the same shape BEFORE logging, and log inside its request context, so the
      // refusal line carries the same id the client receives (same as SecurityFilter._refuse).
      let requestId: string | undefined;
      if (this._stampRequestId && !this._dryRun) {
        if (!req.id) req.id = snowflake.nextId();
        requestId = req.id;
        try {
          res.setHeader("X-Request-ID", requestId);
        } catch {
          // Headers already sent - keep refusing.
        }
      }

      // A store-full refusal was already logged (once per window): one line per
      // refused request would hand a key flood a log flood too.
      if (result.storeFull) {
        // no per-request line
      } else if (requestId !== undefined) {
        requestContext.run({ requestId }, () => this._logRefusal(req, key, result));
      } else {
        this._logRefusal(req, key, result);
      }

      if (this._dryRun) return next();

      if (this._onLimit) {
        return this._onLimit(req, res, {
          ...result,
          retryAfter,
          max: this._max,
          windowMs: this._windowMs,
        });
      }

      // Step 2a sits above CORS (step 7): without this a browser sees the 429 as
      // an opaque network error and cannot read Retry-After. No-op when CORS ran.
      applyEarlyRefusalCors(req, res, () => {
        res.status(429).json({
          status: "error",
          code: 429,
          title: getStatusTitle(429),
          message: "Too many requests. Please try again later.",
          error: {
            type: "RateLimitExceeded",
            details: [{ field: "retryAfter", issue: `${retryAfter} seconds` }],
            hint: "Wait before retrying.",
          },
          ...(requestId ? { requestId } : {}),
        });
      });
      return;
    }

    logger.debug(middlewareMessages.RATE_LIMIT_PASS(this._label), {
      key,
      count: result.count,
      remaining: result.remaining,
    });

    if (
      this._countMode === RATE_LIMIT_COUNT_MODES.FAILURES &&
      result.bucket !== undefined
    ) {
      res.once("finish", () => {
        const laterRefused =
          res.locals?.rateLimitedBy !== undefined &&
          res.locals.rateLimitedBy !== this._label;
        if (res.statusCode < 400 || laterRefused) this._refund(key, result);
      });
    }

    next();
  }

  /**
   * Logs one refusal, honouring `refusalLogGapMs`. Inside the gap the refusal is
   * only counted (and its client bucket remembered); the next logged line or the
   * gap timer emits a summary carrying the count and EVERY distinct bucket, so no
   * detail is lost, only the per-request volume. The bucket set is not capped
   * (logs are never truncated) and stays bounded anyway: a client is only refused
   * if it holds a counter entry, and the counter store holds at most `maxKeys`
   * entries (on a generic limiter a full store fails open, i.e. refuses nobody;
   * an `onStoreFull: "closed"` limiter instead refuses unseen keys, which hold
   * no counter entry), so on the fail-open limiters the set holds at most
   * `maxKeys` buckets between flushes.
   */
  _logRefusal(req: Request, key: string, result: HitResult) {
    const now = Date.now();
    const gap = this._refusalLogGapMs;
    if (gap > 0 && now - this._lastRefusalLog < gap) {
      this._suppressed++;
      this._suppressedBuckets.add(RateLimiterMiddleware.clientKey(req));
      if (this._summaryTimer === null) {
        const t = setTimeout(() => this._flushSuppressed(), Math.max(1, this._lastRefusalLog + gap - now));
        t.unref?.();
        this._summaryTimer = t;
      }
      return;
    }
    this._flushSuppressed();
    this._lastRefusalLog = now;
    logger.warning(middlewareMessages.RATE_LIMIT_LIMIT_EXCEEDED(this._label), {
      key,
      ip: RateLimiterMiddleware.extractIp(req),
      path: req.path,
      method: req.method,
      count: result.count,
      max: this._max,
      windowMs: this._windowMs,
      dryRun: this._dryRun,
    });
  }

  /** Emits and resets the suppressed-refusal summary (no-op when nothing was suppressed). */
  _flushSuppressed() {
    if (this._summaryTimer !== null) {
      clearTimeout(this._summaryTimer);
      this._summaryTimer = null;
    }
    if (this._suppressed === 0) return;
    const n = this._suppressed;
    const buckets = [...this._suppressedBuckets].join(", ");
    this._suppressed = 0;
    this._suppressedBuckets = new Set();
    logger.warning(middlewareMessages.RATE_LIMIT_REFUSALS_SUPPRESSED(this._label, n, buckets));
  }

  /**
   * Gives one counted hit back. Shared hits are refunded on the primary
   * (fire-and-forget: a lost refund only makes the limit stricter); hits counted
   * locally (single process or fallback) are refunded locally. Never throws.
   */
  _refund(key: string, result: HitResult) {
    try {
      if (result.source === "shared") {
        const args = {
          label: this._sharedLabel,
          key,
          windowMs: this._windowMs,
          bucket: result.bucket,
        };
        if (clusterRpc.active && validateArgs(CLUSTER_RPC_METHODS.RL_REFUND, args).ok) {
          clusterRpc.notify(CLUSTER_RPC_METHODS.RL_REFUND, args);
        }
        return;
      }
      if (result.bucket !== undefined) this._counter.refund(key, result.bucket, this._windowMs); // no bucket: nothing was reserved
    } catch {
      // Best effort: a failed refund only makes the limit stricter.
    }
  }

  getStats() {
    return this._store.getStats();
  }

  /**
   * Frees one client. `key` is the BASE key a key generator produced (for
   * example `rl:ip:10.0.0.1`); both live window keys are deleted. The primary is
   * told the same way in a cluster.
   *
   * @param {string} key
   * @returns {number} entries deleted
   */
  clearKey(key: string) {
    const n = this._counter.clearKey(key, this._windowMs);
    logger.info(middlewareMessages.RATE_LIMIT_KEY_CLEARED, { key, deleted: n });
    this._notifyClear(key);
    return n;
  }

  flushAll() {
    this._store.flushAll();
    logger.warning(middlewareMessages.RATE_LIMIT_ALL_FLUSHED);
    this._notifyClear(null);
  }

  /**
   * Cluster only: tells the primary to clear its counters for this limiter.
   * A limiter with `clusterShared: false` (e.g. `preParseRateLimiter`) never
   * counted on the primary, so `clearKey` / `flushAll` clear only THIS worker's
   * local store and send no RL_CLEAR (the primary has nothing to clear).
   */
  _notifyClear(key: unknown) {
    if (!clusterRpc.active || !this._clusterShared) return;
    const args = { label: this._sharedLabel, key };
    if (validateArgs(CLUSTER_RPC_METHODS.RL_CLEAR, args).ok) {
      clusterRpc.notify(CLUSTER_RPC_METHODS.RL_CLEAR, args);
    }
  }

  // ── Private helpers ───────────────────────────────────────────────────

  _getKey(req: Request): string {
    if (typeof this._keyBy === "function") return this._keyBy(req);
    return (
      RateLimiterMiddleware.keyGenerators[this._keyBy as keyof typeof RateLimiterMiddleware.keyGenerators] ??
      RateLimiterMiddleware.keyGenerators.ip
    )(req);
  }

  _slidingWindowCounter(key: string): HitResult {
    try {
      return { ...this._counter.hit(key, this._max, this._windowMs), source: "local" };
    } catch (err) {
      // Local store full (maxKeys) and this client has no counter yet.
      if (this._maxKeys > 0 && (err?.name === "ECACHEFULL" || err?.errorcode === "ECACHEFULL")) {
        // Closed: refuse (auth limiters). Open: admit uncounted - lockout stays the
        // brute-force control, and the cluster primary answers `{fallback:true}` the same way.
        if (this._onStoreFull === "closed") return this._storeFullRefusal("local");
        this._warnStoreFull();
        return {
          allowed: true,
          count: 0,
          remaining: this._max,
          resetAt: Date.now() + this._windowMs,
          source: "local",
        };
      }
      throw err;
    }
  }

  /**
   * The refusal for a client that cannot be counted because the store is full
   * (closed mode). Retry-After is the next window boundary: counters expire within
   * two windows, and a retry after one window is the earliest that can find room.
   * Logs RATE_LIMIT_STORE_FULL_CLOSED at most once per window.
   */
  _storeFullRefusal(source: "local" | "shared"): HitResult {
    const now = Date.now();
    if (now - this._lastStoreFullLog >= this._windowMs) {
      this._lastStoreFullLog = now;
      logger.warning(middlewareMessages.RATE_LIMIT_STORE_FULL_CLOSED(this._label, Math.round(this._windowMs / 1000)));
    }
    const resetAt = (Math.floor(now / this._windowMs) + 1) * this._windowMs;
    return { allowed: false, count: this._max, remaining: 0, resetAt, retryAt: resetAt, source, storeFull: true };
  }

  /** RATE_LIMIT_STORE_FULL, at most once a minute per limiter label. */
  _warnStoreFull() {
    const now = Date.now();
    if (now - this._lastStoreFullLog < CLUSTER_RPC_LIMITS.REJECT_LOG_GAP_MS) return;
    this._lastStoreFullLog = now;
    logger.warning(middlewareMessages.RATE_LIMIT_STORE_FULL(this._label));
  }

  _setHeaders(res: Response, { limit, remaining, resetAt, windowMs }: { limit: number; remaining: number; resetAt: number; windowMs: number }) {
    const resetSec = Math.ceil(resetAt / 1000);
    const windowSec = Math.ceil(windowMs / 1000);
    res.setHeader("RateLimit-Limit", limit);
    res.setHeader("RateLimit-Remaining", remaining);
    res.setHeader("RateLimit-Reset", resetSec);
    res.setHeader("RateLimit-Policy", `${limit};w=${windowSec}`);
  }

  // ── Static helpers ────────────────────────────────────────────────────

  /**
   * Extracts the client IP for rate-limit key generation.
   *
   * Security: CWE-290 (Spoofed X-Forwarded-For bypass) mitigation.
   * When TRUST_PROXY is enabled, Express must be configured with
   * `app.set('trust proxy', N)` (N = number of trusted hops) so that
   * `req.ip` already reflects the rightmost *untrusted* hop — making
   * direct header parsing unnecessary and unsafe.
   *
   * We always use `req.ip` (Express's resolved value) rather than parsing
   * X-Forwarded-For ourselves.  `req.ip` is:
   *   - The direct connection address when trust proxy is disabled.
   *   - The rightmost untrusted hop when trust proxy is configured via
   *     `app.set('trust proxy', N)`.
   *
   * Raw X-Forwarded-For parsing is intentionally removed because the
   * first (leftmost) hop is fully client-controlled and allows trivial
   * bucket-rotation bypasses.
   *
   * @param {import('express').Request} req
   * @returns {string}
   */
  static extractIp(req: import('express').Request): string {
    return req.ip || req.socket?.remoteAddress || "unknown";
  }

  /**
   * Client key for limiting: the IPv4 address, or the /64 for IPv6, so one host
   * cannot rotate through 2^64 addresses to get fresh budgets.
   *
   * @param {import('express').Request} req
   * @returns {string}
   */
  static clientKey(req: import('express').Request): string {
    return ipBucket(RateLimiterMiddleware.extractIp(req));
  }

  static keyGenerators = {
    ip: (req: Request) => `rl:ip:${RateLimiterMiddleware.clientKey(req)}`,
    user: (req: Request) =>
      req.user?.sub
        ? `rl:user:${req.user.sub}`
        : `rl:ip:${RateLimiterMiddleware.clientKey(req)}`,
    apiKey: (req: Request) => {
      const key = req.headers["x-api-key"];
      return key
        ? `rl:apikey:${key}`
        : `rl:ip:${RateLimiterMiddleware.clientKey(req)}`;
    },
    ipAndRoute: (req: Request) =>
      `rl:ip+route:${RateLimiterMiddleware.clientKey(req)}:${req.route?.path || req.path}`,
    userAndRoute: (req: Request) => {
      const id = req.user?.sub || RateLimiterMiddleware.clientKey(req);
      return `rl:user+route:${id}:${req.route?.path || req.path}`;
    },
  };
}

// ── Preset instances ──────────────────────────────────────────────────────────

const defaultRateLimiter = new RateLimiterMiddleware({
  label: "RateLimit:default",
  maxKeys: RATE_LIMIT_DEFAULTS.MAX_KEYS,
});

const burstRateLimiter = new RateLimiterMiddleware({
  max: 5,
  windowMs: 60_000,
  keyBy: "user",
  label: "RateLimit:burst",
  maxKeys: RATE_LIMIT_DEFAULTS.MAX_KEYS,
});

const perRouteRateLimiter = new RateLimiterMiddleware({
  max: 30,
  windowMs: 60_000,
  keyBy: "ipAndRoute",
  label: "RateLimit:perRoute",
  maxKeys: RATE_LIMIT_DEFAULTS.MAX_KEYS,
});

/**
 * Access Control "Reset Password" — every admitted call emails a new temporary
 * password (a credential) to an account holder. 5 per minute per signed-in
 * caller: enough for an operator working through a list, too few to bomb a
 * mailbox. Keyed by user, not IP, because the route is authenticated and two
 * admins behind one NAT must not share a budget. Mount AFTER authenticate.
 */
const credentialEmailRateLimiter = new RateLimiterMiddleware({
  max: 5,
  windowMs: 60_000,
  keyBy: "user",
  label: "RateLimit:credential-email",
  maxKeys: RATE_LIMIT_DEFAULTS.MAX_KEYS,
});

/**
 * Step 2a - cheap per-IP flood guard mounted ABOVE Traceability and the body
 * parsers. Counted per worker (`clusterShared: false`, no IPC: a second round
 * trip on every request would cost more than the flood it guards), so the
 * effective limit is max x workers (so `clearKey` / `flushAll` on it clear the
 * local worker only - there is no primary-side counter to clear). A refusal
 * mints its own request id and logs
 * at most one line per `refusalLogGapMs`, with a count + client-bucket summary.
 */
const preParseRateLimiter = new RateLimiterMiddleware({
  max: RATE_LIMIT_DEFAULTS.PRE_PARSE.MAX,
  windowMs: RATE_LIMIT_DEFAULTS.PRE_PARSE.WINDOW_MS,
  label: RATE_LIMIT_DEFAULTS.PRE_PARSE.LABEL,
  maxKeys: RATE_LIMIT_DEFAULTS.MAX_KEYS,
  clusterShared: false,
  refusalLogGapMs: RATE_LIMIT_DEFAULTS.PRE_PARSE.REFUSAL_LOG_GAP_MS,
  stampRequestId: true,
});

/**
 * @class RateLimiterGroup
 * @description A fixed set of limiters that are flushed and inspected together
 * (the four auth limiters). Holds state (its members), so it is a class.
 */
class RateLimiterGroup {
  declare _members: readonly RateLimiterMiddleware[];
  /** @param {RateLimiterMiddleware[]} members */
  constructor(members: RateLimiterMiddleware[]) {
    this._members = Object.freeze([...members]);
  }

  /** @returns {ReadonlyArray<RateLimiterMiddleware>} */
  get members(): ReadonlyArray<RateLimiterMiddleware> {
    return this._members;
  }

  /** Flushes every member's counters (local and, in a cluster, the primary's). */
  flushAll() {
    for (const m of this._members) m.flushAll();
  }

  /** @returns {Object<string, object>} NodeCache stats keyed by member label */
  getStats(): Record<string, import("node-cache").Stats> {
    const out: Record<string, import("node-cache").Stats> = {};
    for (const m of this._members) out[m._label] = m.getStats();
    return out;
  }
}

export type { KeyGenerator, RateLimiterOptions };
export { RateLimiterMiddleware, RateLimiterGroup, defaultRateLimiter, burstRateLimiter, perRouteRateLimiter, credentialEmailRateLimiter, preParseRateLimiter };
