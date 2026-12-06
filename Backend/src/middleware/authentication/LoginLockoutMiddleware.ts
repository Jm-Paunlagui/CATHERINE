

/**
 * @fileoverview Per-(user, client network) login lockout plus a per-username
 * soft delay.
 *
 * WHAT THIS FILE DOES
 *   Tracks failed login attempts and enforces a progressive lockout policy (the
 *   arithmetic lives in `LoginLockoutPolicy`):
 *     - The HARD LOCK is keyed on (canonical user, client network bucket): the
 *       lock an attacker earns from their own address never applies to the
 *       owner at another address, and an unknown username takes the identical
 *       path (no enumeration). The bucket is the IPv4 address or the IPv6 /64.
 *     - Each lockout cycle reduces the allowed attempts by LOGIN_RETRY_DECREMENT;
 *       in incremental mode each duration multiplies by LOGIN_LOCKOUT_MULTIPLIER.
 *     - NO lock is permanent: a lock never exceeds LOGIN_LOCKOUT_MAX_DURATION_MS
 *       (default and hard ceiling 15 min). There is no HR-reset state.
 *     - A failure that arrives while already locked is not counted (race fix).
 *     - The SOFT DELAY (`softDelayAsync`, see `LoginFailureSpread`) slows every
 *       attempt on a username that keeps failing, from any address, by at most a
 *       few seconds; the same delay applies to right and wrong passwords. When
 *       the failures arrive from many networks a critical log line is emitted
 *       once per window (AlertNotifierService picks it up). A success does NOT
 *       reset the spread.
 *
 * WHERE THE STATE LIVES
 *   - Single process: a per-instance CacheStore (24h TTL, capped) - the sync API.
 *   - Cluster worker (`clusterRpc.active`): the hard-lock counters live on the
 *     PRIMARY (`LoginLockoutState`, over IPC `lockout.check|fail|clear`) so the
 *     threshold is cluster-wide. If the primary is unreachable the worker falls
 *     back to its LOCAL lockout and logs CLUSTER_LOCKOUT_FALLBACK at most once a
 *     minute. The spread (delay + alert) is always PER WORKER.
 *   The WORKER writes the log lines in both paths so they keep the worker's [PID].
 *
 * PUBLIC API
 *   check / recordFailure / recordSuccess                - sync, local CacheStore
 *   checkAsync / recordFailureAsync / recordSuccessAsync - cluster-aware
 *   softDelayAsync                                       - per-username delay
 *
 * EXAMPLE
 *   // In AuthService.login(userId, password, clientIp):
 *   const lockState = await loginLockout.checkAsync(userId, clientIp);
 *   if (lockState.locked) throw new AppError(AUTH_ERRORS.ACCOUNT_LOCKED, 429, ...);
 *   await loginLockout.softDelayAsync(userId);
 *   // credential failure (await BEFORE throwing the 401):
 *   await loginLockout.recordFailureAsync(userId, clientIp);
 *   // success:
 *   await loginLockout.recordSuccessAsync(userId, clientIp);
 */

import type { LockoutState } from "./LoginLockoutPolicy";
import { CacheStore } from "../cache";
import { logger } from "../../utils/logger";
import { authMessages } from "../../constants/messages";
import { clusterMessages } from "../../constants/messages/cluster.messages";
import { canonicalUserKey } from "../../utils/auth/userKey";
import { clusterRpc } from "../../utils/cluster/ClusterRpcClient";
import { validateArgs } from "../../utils/cluster/ipcSchemas";
import { CLUSTER_RPC_METHODS, CLUSTER_RPC_TIMEOUTS, CLUSTER_RPC_LIMITS } from "../../constants/clusterIpc";
import { LoginLockoutPolicy } from "./LoginLockoutPolicy";
import { LoginFailureSpread } from "./LoginFailureSpread";
import { LOGIN_LOCKOUT_LIMITS } from "../../constants/loginLockout";
import { ipBucket } from "../../utils/http/ipBucket";
import crypto from "crypto";

/**
 * Canonical store key for a login identifier. Kept as an alias of
 * `canonicalUserKey` (lives in utils/auth/userKey.js so the refresh
 * token registry and the lockout share ONE spelling-collapse rule, CWE-307).
 */
const lockoutKey = canonicalUserKey;

/**
 * Hard-lock key: canonical user + client network bucket. Longer than the IPC
 * key cap it becomes `h|<sha256 prefix>`, which stays unique enough and still
 * fits the schema.
 *
 * @param {unknown} userId
 * @param {string} clientIp - raw client address
 * @returns {string}
 */
function lockKey(userId: unknown, clientIp: string): string {
  const key = `${canonicalUserKey(userId)}|${ipBucket(clientIp)}`;
  if (key.length <= CLUSTER_RPC_LIMITS.LOCKOUT_KEY_MAX) return key;
  return `h|${crypto.createHash("sha256").update(key).digest("hex").slice(0, 40)}`;
}

/** Default sleeper: an unref'd timer, so a pending delay never holds the process open. */
const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    t.unref?.();
  });

class LoginLockoutMiddleware {
  declare _lastFallbackLog: number;
  declare _lastStoreFullLog: number;
  declare _store: CacheStore;
  declare _retryDecrement: unknown;
  declare _lockoutMultiplier: unknown;
  declare _lockoutDurationMs: unknown;
  declare _lockoutMode: unknown;
  declare _maxAttempts: unknown;
  declare _policy: LoginLockoutPolicy;
  declare _spread: LoginFailureSpread;
  declare _sleep: (ms: number) => Promise<void>;
  /**
   * @param {object} [options]
   * @param {number}  [options.maxAttempts]      - LOGIN_MAX_ATTEMPTS. Default 3.
   * @param {string}  [options.lockoutMode]      - 'fixed' | 'incremental'. Default 'incremental'.
   * @param {number}  [options.lockoutDurationMs] - Base lockout duration in ms. Default 30000.
   * @param {number}  [options.lockoutMultiplier] - Incremental multiplier per cycle. Default 2.
   * @param {number}  [options.maxLockMs]         - Longest single lock, ms. Default 900000 (also the ceiling).
   * @param {number}  [options.retryDecrement]    - Attempts removed each cycle. Default 1.
   * @param {CacheStore} [options.store]           - Override the CacheStore instance (for testing).
   * @param {LoginFailureSpread} [options.spread]  - Override the failure spread (for testing).
   * @param {(ms: number) => Promise<void>} [options.sleep] - Override the delay timer (for testing).
   */
  constructor(options: { maxAttempts?: number; lockoutMode?: string; lockoutDurationMs?: number; lockoutMultiplier?: number; maxLockMs?: number; retryDecrement?: number; store?: CacheStore; spread?: LoginFailureSpread; sleep?: (ms: number) => Promise<void>; } = {}) {
    this._policy = new LoginLockoutPolicy(options);
    this._maxAttempts = this._policy.maxAttempts;
    this._lockoutMode = this._policy.lockoutMode;
    this._lockoutDurationMs = this._policy.lockoutDurationMs;
    this._lockoutMultiplier = this._policy.lockoutMultiplier;
    this._retryDecrement = this._policy.retryDecrement;

    this._store =
      options.store ??
      new CacheStore("loginLockout", { ttl: 86400, checkPeriod: 600, maxKeys: LOGIN_LOCKOUT_LIMITS.MAX_KEYS });
    this._lastFallbackLog = -Infinity;
    this._lastStoreFullLog = -Infinity;
    this._spread = options.spread ?? new LoginFailureSpread();
    this._sleep = options.sleep ?? defaultSleep;
  }

  // ── Public API (sync, local CacheStore) ───────────────────────────────────

  /**
   * Checks the current lockout state for (userId, clientIp) without counting anything.
   *
   * @param {string} userId
   * @param {string} [clientIp="unknown"]
   * @returns {{ locked: boolean, retryAfter?: number }}
   *   locked     — true if still within a lockout window
   *   retryAfter — seconds remaining in the lockout (only when locked)
   */
  check(userId: string, clientIp: string = "unknown"): { locked: boolean; retryAfter?: number; } {
    const r = this._policy.evaluate(this._readState(userId, clientIp), Date.now());
    if (r.changed) this._writeState(userId, r.state, clientIp);

    if (r.locked) return { locked: true, retryAfter: r.retryAfter };
    return { locked: false };
  }

  /**
   * Records a failed login attempt for (userId, clientIp).
   * Engages a lockout when failCount reaches currentMax. A failure arriving
   * while already locked is ignored (state unchanged). Also feeds the
   * per-username spread (soft delay + distributed alert).
   *
   * @param {string} userId
   * @param {string} [clientIp="unknown"]
   * @returns {object} The updated state object (for logging / testing).
   */
  recordFailure(userId: string, clientIp: string = "unknown"): Record<string, unknown> {
    const r = this._policy.fail(this._readState(userId, clientIp), Date.now());
    this._logFailure(userId, r);
    if (!r.ignored) this._writeState(userId, r.state, clientIp);
    this._spreadFailure(userId, clientIp);
    return r.state;
  }

  /**
   * Clears the lockout state for (userId, clientIp) on successful authentication.
   * The CacheStore `del` is relayed to sibling workers (ClusterCacheSync).
   * The per-username spread is deliberately NOT reset.
   *
   * @param {string} userId
   * @param {string} [clientIp="unknown"]
   */
  recordSuccess(userId: string, clientIp: string = "unknown") {
    this._store.del(lockKey(userId, clientIp));
    logger.info(authMessages.LOGIN_LOCKOUT_CLEARED(userId));
  }

  // ── Public API (cluster-aware) ────────────────────────────────────────────

  /**
   * Cluster-wide `check`. Outside a cluster worker this IS `check`.
   *
   * @param {string} userId
   * @param {string} [clientIp="unknown"]
   * @returns {Promise<{ locked: boolean, retryAfter?: number }>}
   */
  async checkAsync(userId: string, clientIp: string = "unknown"): Promise<{ locked: boolean; retryAfter?: number; }> {
    if (!clusterRpc.active) return this.check(userId, clientIp);

    const r = await this._rpc(CLUSTER_RPC_METHODS.LOCKOUT_CHECK, lockKey(userId, clientIp));
    if (r === null) return this.check(userId, clientIp);

    if (r.locked) return { locked: true, retryAfter: r.retryAfter };
    return { locked: false };
  }

  /**
   * Cluster-wide `recordFailure`. Outside a cluster worker this IS
   * `recordFailure`. AWAIT it before answering the 401: the next attempt (on any
   * worker) must see this failure.
   *
   * @param {string} userId
   * @param {string} [clientIp="unknown"]
   * @returns {Promise<void>}
   */
  async recordFailureAsync(userId: string, clientIp: string = "unknown"): Promise<void> {
    if (!clusterRpc.active) {
      this.recordFailure(userId, clientIp);
      return;
    }
    const r = await this._rpc(CLUSTER_RPC_METHODS.LOCKOUT_FAIL, lockKey(userId, clientIp));
    if (r === null) {
      this.recordFailure(userId, clientIp);
      return;
    }
    this._logFailure(userId, r);
    this._spreadFailure(userId, clientIp);
  }

  /**
   * Cluster-wide `recordSuccess`: clears this worker's store (with the sibling
   * `del` broadcast) AND the primary's counters.
   *
   * @param {string} userId
   * @param {string} [clientIp="unknown"]
   * @returns {Promise<void>}
   */
  async recordSuccessAsync(userId: string, clientIp: string = "unknown"): Promise<void> {
    this.recordSuccess(userId, clientIp);
    if (!clusterRpc.active) return;
    await this._rpc(CLUSTER_RPC_METHODS.LOCKOUT_CLEAR, lockKey(userId, clientIp));
  }

  /**
   * Waits the per-username soft delay (a timer, never a busy loop). Applies to
   * every attempt on that username, so right and wrong passwords cost the same.
   *
   * @param {string} userId
   * @returns {Promise<number>} milliseconds waited (0 when none)
   */
  async softDelayAsync(userId: string): Promise<number> {
    const ms = this._spread.delayMs(lockoutKey(userId), Date.now());
    if (ms <= 0) return 0;
    logger.debug(authMessages.LOGIN_SOFT_DELAY_APPLIED(userId, ms));
    await this._sleep(ms);
    return ms;
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  /**
   * Counts the failure on the per-username spread and raises the critical alert
   * line when it crosses the distinct-network threshold.
   *
   * @param {string} userId
   * @param {string} clientIp
   * @private
   */
  _spreadFailure(userId: string, clientIp: string) {
    const r = this._spread.recordFailure(lockoutKey(userId), ipBucket(clientIp), Date.now());
    if (r.alert) {
      const windowMin = Math.round(LOGIN_LOCKOUT_LIMITS.SPREAD_WINDOW_MS / 60_000);
      logger.critical(
        r.reason === "account-budget"
          ? authMessages.LOGIN_FAILURES_ACCOUNT_BUDGET(userId, r.failures, windowMin)
          : authMessages.LOGIN_FAILURES_DISTRIBUTED(userId, r.distinctIps, windowMin),
      );
    }
  }

  /**
   * One primary round trip. Resolves `null` when the caller must use its local
   * lockout instead (primary declined, timed out, errored, or the key does not
   * fit the IPC schema); never throws.
   *
   * @param {string} method - CLUSTER_RPC_METHODS.LOCKOUT_*
   * @param {string} key - lock key (see `lockKey`)
   * @returns {Promise<object|null>}
   * @private
   */
  async _rpc(method: string, key: string): Promise<any> { // IPC reply: untyped wire data
    const args = { key };
    if (!validateArgs(method, args).ok) {
      this._warnFallback("bad-key");
      return null;
    }
    try {
      const r = await clusterRpc.call("primary", method, args, {
        timeoutMs: CLUSTER_RPC_TIMEOUTS.LOCKOUT_MS,
      });
      if (r !== null && r?.fallback === true) {
        this._warnFallback("primary-declined");
        return null;
      }
      return r ?? {};
    } catch (err) {
      this._warnFallback(err?.code ?? err?.message ?? "error");
      return null;
    }
  }

  /** LOCKOUT_STORE_FULL, at most once a minute (its own throttle, separate from the cluster fallback). */
  _warnStoreFull() {
    const now = Date.now();
    if (now - this._lastStoreFullLog < CLUSTER_RPC_LIMITS.REJECT_LOG_GAP_MS) return;
    this._lastStoreFullLog = now;
    logger.warning(authMessages.LOCKOUT_STORE_FULL(this._store._maxKeys));
  }

  /** CLUSTER_LOCKOUT_FALLBACK, at most once a minute. */
  _warnFallback(reason: unknown) {
    const now = Date.now();
    if (now - this._lastFallbackLog < CLUSTER_RPC_LIMITS.REJECT_LOG_GAP_MS) return;
    this._lastFallbackLog = now;
    logger.warning(clusterMessages.CLUSTER_LOCKOUT_FALLBACK(String(reason)));
  }

  /**
   * The log lines for one counted/ignored failure (written by the worker in
   * both the local and the cluster path).
   *
   * @param {string} userId
   * @param {{ignored: boolean, failCount: number, currentMax: number, engaged: boolean, lockDurationMs: number|null, cycles: number}} r
   * @private
   */
  _logFailure(userId: string, r: { ignored: boolean; failCount: number; currentMax: number; engaged: boolean; lockDurationMs: number | null; cycles: number; }) {
    if (r.ignored) {
      logger.warning(authMessages.LOGIN_FAILURE_IGNORED_LOCKED(userId));
      return;
    }
    logger.warning(
      authMessages.LOGIN_ATTEMPT_FAILED(userId, r.failCount, r.currentMax),
    );
    if (r.engaged) {
      logger.warning(
        authMessages.LOGIN_LOCKOUT_ENGAGED(userId, r.lockDurationMs, r.cycles),
      );
    }
  }

  /**
   * Returns the current state for (userId, clientIp), initialising defaults if absent.
   * @param {string} userId
   * @param {string} [clientIp="unknown"]
   * @returns {{ cycles: number, currentMax: number, failCount: number, lockUntil: number|null }}
   * @private
   */
  _readState(userId: string, clientIp: string = "unknown"): LockoutState {
    return this._store.get(lockKey(userId, clientIp)) ?? this._policy.initial();
  }

  /**
   * Persists state back into the cache with a 24h TTL. A full local store
   * (cap reached) is treated as "not recorded" with a throttled warning: the
   * cluster primary answers the same way, and the strike/rate limits stay.
   * @param {string} userId
   * @param {object} state
   * @param {string} [clientIp="unknown"]
   * @private
   */
  _writeState(userId: string, state: LockoutState, clientIp: string = "unknown") {
    try {
      this._store.set(lockKey(userId, clientIp), state, 86400);
    } catch (err) {
      if (err?.name === "ECACHEFULL" || err?.errorcode === "ECACHEFULL") {
        this._warnStoreFull();
        return;
      }
      throw err;
    }
  }
}

// ── Singleton export ──────────────────────────────────────────────────────────

const loginLockout = new LoginLockoutMiddleware();

export { LoginLockoutMiddleware, loginLockout, lockoutKey, lockKey };
