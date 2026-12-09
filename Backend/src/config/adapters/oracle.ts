/**
 * Oracle Adapter — CATHERINE's database API, on top of Mira (`@paunlagui/mira`).
 *
 * Mira owns the pools, the driver, pool creation and retry, the health monitor
 * and circuit breaker, per-call time limits and the money-safe fetch handler
 * (see ../mira.ts). This adapter keeps the app's own concerns:
 *   - the request watchdog: a call made inside a request's ProgressScope counts
 *     as progress, and a cut request interrupts its in-flight call (conn.break())
 *   - the readiness probe's failures stay off the critical-email tap
 *   - pool saturation fed to the metrics store after every health check
 *   - DEMO_MODE and tests that never touch Oracle: nothing is created until a
 *     call needs a pool
 *
 * Public API (unchanged):
 *   withConnection(name, cb)          acquire → run → release
 *   withTransaction(name, cb)         same, committed, rolled back on error
 *   withBatchConnection(name, ops[])  many ops on one shared connection
 *   initializePools() / closeAll()    boot / graceful shutdown
 *   getPoolStats(), isPoolHealthy(name), getHealthMetrics(), onPoolHealthChange …
 *
 * Registered pool names live in `POOL_NAMES` in src/config/database.ts.
 */

import oracledb from "oracledb";
import type { DbConnection, Mira } from "@paunlagui/mira";
import { getMira, peekMira, runUnalerted, __resetMiraForTest } from "../mira";
import { logger } from "../../utils/logger";
import { oracleMessages } from "../../constants/messages";
import { currentScope } from "../../utils/progress/progress";
import type { ProgressScope } from "../../utils/progress/ProgressScope";
// Leaf-level metrics store (depends only on perf_hooks/v8/os): cycle-safe here.
import { metricsStore } from "../../middleware/metrics/MetricsStore";

const OUT_FORMAT_OBJECT = oracledb.OUT_FORMAT_OBJECT;
// node-oracledb names this constant SYSDBA; "SYSDBA_PRIVILEGE" does not exist on the driver.
const SYSDBA_PRIVILEGE = oracledb.SYSDBA;

let isShuttingDown = false;

// ── The Mira instance ─────────────────────────────────────────────────────────

let _metricsFed = false;

/** The Mira instance, with the metrics feed attached once. Refuses work after closeAll(). */
function _mira(): Mira {
    if (isShuttingDown) throw new Error("App is shutting down — no new connections.");
    const mira = getMira();
    if (!_metricsFed) {
        _metricsFed = true;
        mira.health.onCheck((check) => void _recordPoolStats(mira, check.name, check.ok));
    }
    return mira;
}

/**
 * USE-method saturation for the observability Dependencies panel and the
 * pool-saturation / ORACLE_POOL_DOWN alerts. A failed check carries only the
 * health signal (the pool may be down). Never throws: metrics must not affect
 * health checking. Thick mode (Mira ≥4.1): `connectionsOpen` is an estimate;
 * `countsApproximate` is forwarded so the store divides by poolMax.
 */
async function _recordPoolStats(mira: Mira, name: string, ok: boolean): Promise<void> {
    try {
        const health = (mira.health.metrics()[name] ?? {}) as { healthy?: boolean; consecutiveFailures?: number };
        if (!ok) {
            metricsStore.recordPoolStats(name, {
                connectionsInUse: 0,
                connectionsOpen: 0,
                poolMax: 0,
                queueLength: 0,
                healthy: health.healthy ?? false,
                consecutiveFailures: health.consecutiveFailures ?? 1,
            });
            return;
        }
        const pool = ((await mira.stats()).pools[name] ?? {}) as {
            connectionsInUse?: number;
            connectionsOpen?: number;
            poolMax?: number;
            queueLength?: number;
            countsApproximate?: boolean;
        };
        metricsStore.recordPoolStats(name, {
            connectionsInUse: pool.connectionsInUse ?? 0,
            connectionsOpen: pool.connectionsOpen ?? 0,
            poolMax: pool.poolMax ?? 0,
            queueLength: pool.queueLength ?? 0,
            healthy: true,
            consecutiveFailures: 0,
            ...(pool.countsApproximate === true && { countsApproximate: true }),
        });
    } catch (err) {
        logger.warning(`Pool metrics update failed for "${name}": ${err.message}`, { _noNotify: true });
    }
}

// ── Request watchdog: progress and abort on a borrowed connection ─────────────

const kInstrumented: unique symbol = Symbol.for("app.progress.instrumented");
const kScope: unique symbol = Symbol.for("app.progress.scope");
const kInflight: unique symbol = Symbol.for("app.progress.inflight");

/** A connection plus the progress bookkeeping this adapter hangs on it. */
type InstrumentedConnection = DbConnection & {
    [kInstrumented]?: boolean;
    [kScope]?: ProgressScope;
    [kInflight]?: number;
};

/**
 * Wrap `execute` / `executeMany` / `commit` on one connection (idempotent), so a
 * call made under a request's scope counts as progress and fails with the cut.
 */
function _instrumentConnection(conn: InstrumentedConnection): InstrumentedConnection {
    if (!conn || conn[kInstrumented] || !Object.isExtensible(conn)) return conn;
    for (const method of ["execute", "executeMany", "commit"] as const) {
        // Reflect: the driver's methods are replaced in place on this one object.
        const original: unknown = Reflect.get(conn, method);
        if (typeof original !== "function") continue;
        Reflect.set(conn, method, function instrumented(this: unknown, ...args: unknown[]) {
            const scope = conn[kScope];
            if (!scope) return original.apply(this, args);
            return (async () => {
                scope.throwIfAborted();
                conn[kInflight] = (conn[kInflight] || 0) + 1;
                // An in-flight call counts as progress for the watchdog (capped).
                const releaseBusy = scope.markBusy();
                try {
                    return await original.apply(this, args);
                } catch (e) {
                    // The watchdog's conn.break() surfaces as ORA-01013: the
                    // cut is the real cause, and it is operational (no critical).
                    if (scope.aborted) throw scope.abortError;
                    throw e;
                } finally {
                    releaseBusy();
                    conn[kInflight] = Math.max(0, (conn[kInflight] || 1) - 1);
                    scope.touch("db");
                }
            })();
        });
    }
    conn[kInstrumented] = true;
    return conn;
}

/** Bind `scope` to `conn` for one acquisition; abort interrupts an in-flight call with `conn.break()`. */
function _bindScope(conn: InstrumentedConnection, scope: ProgressScope): () => void {
    if (!Object.isExtensible(conn)) return () => {};
    conn[kScope] = scope;
    const off = scope.onAbort(() => {
        if ((conn[kInflight] ?? 0) > 0 && typeof conn.break === "function") {
            Promise.resolve(conn.break()).catch(() => {});
        }
    });
    return () => {
        off();
        conn[kScope] = undefined;
    };
}

/**
 * The callback Mira runs on the borrowed connection: under a request's scope it
 * is instrumented and bound for this acquisition. A driver error caused by the
 * watchdog's cut is replaced by the cut itself (an AppError: Mira passes an
 * operational error through without logging it as critical). Outside a scope
 * (supertest, cron, scripts) the connection is left as the driver returned it.
 */
function _scoped<T>(callback: (conn: DbConnection) => T | Promise<T>, scope: ProgressScope | undefined) {
    if (!scope) return callback;
    return async (conn: DbConnection): Promise<T> => {
        _instrumentConnection(conn as InstrumentedConnection);
        const unbind = _bindScope(conn as InstrumentedConnection, scope);
        try {
            scope.touch("db-acquire");
            scope.throwIfAborted();
            return await callback(conn);
        } catch (err) {
            if (scope.aborted) throw scope.abortError;
            throw err;
        } finally {
            unbind();
        }
    };
}

// ── Connections ───────────────────────────────────────────────────────────────

/**
 * Acquire a connection → run callback → release.
 * @param {string}   connectionName  Key from database.ts registry
 * @param {Function} callback        async (conn) => result
 * @param {object}   [opts]
 * @param {boolean}  [opts.bypassBreaker=false]  The readiness probe: its failures
 *   stay off the critical-email tap. (Mira's breaker still applies: while it is
 *   open the probe fails fast with NJS-503, which is the pool's real state.)
 */
async function withConnection<T>(connectionName: string, callback: (conn: DbConnection) => T | Promise<T>, opts: { bypassBreaker?: boolean } = {}): Promise<T> {
    if (typeof callback !== "function") throw new TypeError("withConnection: callback must be a function.");
    // A request the watchdog already cut must not start new DB work.
    const scope = currentScope();
    scope?.throwIfAborted();
    const run = () => _mira().db(connectionName).withConnection(_scoped(callback, scope));
    return opts.bypassBreaker ? runUnalerted(run) : run();
}

/**
 * Same as withConnection, committed when the callback returns and rolled back when it throws.
 * @param {string}   connectionName
 * @param {Function} callback  async (conn) => result
 */
async function withTransaction<T>(connectionName: string, callback: (conn: DbConnection) => T | Promise<T>): Promise<T> {
    if (typeof callback !== "function") throw new TypeError("withTransaction: callback must be a function.");
    const scope = currentScope();
    scope?.throwIfAborted();
    return _mira().db(connectionName).withTransaction(_scoped(callback, scope));
}

/** Errors after which the shared connection cannot run the next operation. */
const BATCH_FATAL = new Set(["ORA-00028", "ORA-00031"]);

/**
 * Run an array of operations on one shared connection. A failed operation is
 * reported and the next one runs; a fatal one (session killed) ends the batch.
 * @returns {Promise<Array<{ success, result?, error?, index }>>}
 */
async function withBatchConnection(connectionName: string, operations: ((...args: unknown[]) => unknown)[]): Promise<Array<{ success: boolean; result?: unknown; error?: string; index: number }>> {
    if (!Array.isArray(operations) || !operations.length)
        throw new TypeError("withBatchConnection: operations must be a non-empty array.");

    return withConnection(connectionName, async (conn) => {
        const results: Array<{ success: boolean; result?: unknown; error?: string; index: number }> = [];
        for (let i = 0; i < operations.length; i++) {
            const op = operations[i];
            if (typeof op !== "function") {
                results.push({ success: false, error: `Op ${i} is not a function.`, index: i });
                continue;
            }
            try {
                results.push({ success: true, result: await op(conn), index: i });
            } catch (err) {
                logger.warning(oracleMessages.BATCH_OP_FAILED(i, err.message));
                results.push({ success: false, error: err.message, index: i });
                if (err.code && BATCH_FATAL.has(err.code)) throw err;
            }
        }
        return results;
    });
}

// ── Lifecycle ─────────────────────────────────────────────────────────────────

/** Opens every registered pool now; a pool that fails is reported, not thrown (it retries on first use). */
async function initializePools(): Promise<Array<{ name: string; success: boolean; error?: string }>> {
    const mira = _mira();
    const names = mira.config.poolNames;
    logger.notice(`Initializing ${names.length} database pool(s): ${names.join(", ")}`);
    const results = await mira.open();
    const failed = results.filter((r) => !r.success);
    if (failed.length) {
        if (failed.some((f) => f.error?.includes("NJS-116"))) {
            logger.warning(
                "The DB password verifier is not supported in Thin mode. Set ORACLE_INSTANT_CLIENT in .env to enable Thick mode, or reset the DB user password with a compatible verifier.",
            );
        }
        logger.warning(
            `${failed.length}/${names.length} pool(s) failed to initialize: ${failed.map((f) => f.name).join(", ")}. They will retry on first use.`,
        );
    } else {
        logger.notice(`All ${names.length} pool(s) initialized successfully.`);
    }
    return results;
}

/** Graceful shutdown: closes every pool (a pool stuck on a dead link is abandoned within Mira's bound). */
async function closeAll(): Promise<void> {
    if (isShuttingDown) {
        logger.warning(oracleMessages.SHUTDOWN_ALREADY);
        return;
    }
    isShuttingDown = true;
    const mira = peekMira();
    if (!mira) return;
    logger.notice(oracleMessages.CLOSING_ALL_POOLS);
    await mira.close();
    logger.notice(oracleMessages.ALL_POOLS_CLOSED);
}

// ── Stats & health ────────────────────────────────────────────────────────────

/** Monitoring snapshot: per-pool usage, health records, and Mira's abandoned-work ledger. */
async function getPoolStats(): Promise<{ timestamp: string; pools: Record<string, unknown>; healthMetrics: Record<string, unknown> }> {
    const mira = peekMira();
    if (!mira) return { timestamp: new Date().toISOString(), healthMetrics: {}, pools: {} };
    return mira.stats();
}

/** A pool nothing has used yet counts as healthy (its breaker is closed). */
function isPoolHealthy(name: string): boolean {
    if (isShuttingDown) return false;
    const mira = peekMira();
    return mira ? mira.health.isHealthy(name) : true;
}
const getHealthMetrics = (): Record<string, unknown> => peekMira()?.health.metrics() ?? {};
const allPoolsHealthy = (): boolean => !isShuttingDown && (peekMira()?.health.allHealthy() ?? true);
const recordProbeSuccess = (name: string): void => peekMira()?.health.recordProbeSuccess(name);
const nudgePoolHealth = (name: string): void => peekMira()?.health.nudge(name);

/** Subscribes to breaker changes; a no-op (and an inert unsubscribe) while Oracle is not configured. */
function onPoolHealthChange(fn: (change: { name: string; healthy: boolean }) => void): () => void {
    try {
        return _mira().health.onChange(fn);
    } catch {
        return () => {};
    }
}
/** Subscribes to every health check; a no-op while Oracle is not configured. */
function onPoolHealthCheck(fn: (check: { name: string; ok: boolean; saturated?: boolean }) => void): () => void {
    try {
        return _mira().health.onCheck(fn);
    } catch {
        return () => {};
    }
}
/** Checks every 5 s instead of 30 s while watched (a readiness stream has listeners). */
function setPoolHealthWatched(watched: boolean): void {
    try {
        _mira().health.watch(watched);
    } catch {
        /* Oracle not configured: nothing to watch */
    }
}

/**
 * Test-only seam: a fresh adapter state (not shutting down, a new Mira instance
 * on the next call). The returned promise settles when the old instance is closed.
 * @throws {Error} outside NODE_ENV=test.
 */
function __resetForTest(): Promise<void> {
    const closed = __resetMiraForTest();
    isShuttingDown = false;
    _metricsFed = false;
    return closed;
}

export {
    __resetForTest,
    withConnection,
    withTransaction,
    withBatchConnection,
    initializePools,
    closeAll,
    getPoolStats,
    isPoolHealthy,
    getHealthMetrics,
    onPoolHealthChange,
    allPoolsHealthy,
    recordProbeSuccess,
    nudgePoolHealth,
    onPoolHealthCheck,
    setPoolHealthWatched,
    oracledb,
    OUT_FORMAT_OBJECT,
    SYSDBA_PRIVILEGE,
};
