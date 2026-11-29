/**
 * The Mira instance: CATHERINE's Oracle pools, driver and logging.
 *
 * Mira (`@paunlagui/mira`) owns everything below the app's database API: the
 * pools, the driver (Thin / Thick), pool creation and retry, the health monitor
 * and circuit breaker, per-call time limits, and the money-safe fetch handler.
 * `adapters/oracle.ts` builds CATHERINE's `db.*` API on top of this instance.
 *
 * The instance is created on first use, not at import: createMira() validates
 * the credentials at once, and DEMO_MODE (and tests that never touch Oracle)
 * run without any. The pools come from the registry in `database.ts`, which is
 * still the one place to add a pool. Mira reads no environment variable itself.
 *
 * Driver: "auto" tries Thick mode (from ORACLE_INSTANT_CLIENT, else the system
 * library path) and falls back to Thin. A compiled executable loads oracledb's
 * Thick binary from beside the exe (`binaryDir`; scripts/build.ts stages it);
 * `bootEnv.ts` has already loaded the `.env` beside it.
 */

import { AsyncLocalStorage } from "node:async_hooks";
import { createMira, type Mira, type MiraLogger, type PoolConfig } from "@paunlagui/mira";
import database from "./database";
import { IS_COMPILED, appPath } from "../utils/runtimePaths";
import { logger } from "../utils/logger";

/**
 * Work run inside `runUnalerted()` (the unauthenticated readiness probe): a
 * failure Mira logs there stays off the critical-email tap (`_noNotify`), so
 * callers of /health/ready cannot spend the alert budget. Outage alerting is
 * the ORACLE_POOL_DOWN rule's job.
 */
const _unalerted = new AsyncLocalStorage<true>();

/** Runs `fn` with Mira's critical lines marked `_noNotify` (see `_unalerted`). */
function runUnalerted<T>(fn: () => Promise<T>): Promise<T> {
    return _unalerted.run(true, fn);
}

/**
 * Mira's log levels onto CATHERINE's RFC 5424 logger. Mira's "info" lines are
 * pool lifecycle (created, closed), logged at notice as before; its "error"
 * lines are failed operations, logged at critical as before.
 */
const miraLogger: MiraLogger = {
    debug: (message, ...meta) => logger.debug(message, ...meta),
    info: (message, ...meta) => logger.notice(message, ...meta),
    warn: (message, ...meta) => logger.warning(message, ...meta),
    error: (message, ...meta) => {
        if (!_unalerted.getStore()) return logger.critical(message, ...meta);
        const [first, ...rest] = meta;
        const base = first && typeof first === "object" ? first : {};
        return logger.critical(message, { ...base, _noNotify: true }, ...(first && typeof first === "object" ? rest : meta));
    },
};

/** The registry's pools, as Mira takes them. */
function poolsFromRegistry(): Record<string, PoolConfig> {
    const pools: Record<string, PoolConfig> = {};
    for (const name of database.getConnectionNames()) {
        pools[name] = database.getConnectionConfig(name) as PoolConfig;
    }
    return pools;
}

let _mira: Mira | null = null;

/**
 * The Mira instance, created on the first call (and only once: after close()
 * it stays closed and refuses work, so a late request cannot reopen the pools).
 * @throws {import("@paunlagui/mira").MiraConfigError} when a pool's config cannot work (e.g. blank credentials).
 */
function getMira(): Mira {
    _mira ??= createMira({
        pools: poolsFromRegistry(),
        defaultPool: "appDb",
        driver: {
            mode: "auto",
            libDir: process.env.ORACLE_INSTANT_CLIENT?.trim() || undefined,
            ...(IS_COMPILED && { binaryDir: appPath("node_modules", "oracledb", "build", "Release") }),
        },
        logger: miraLogger,
    });
    return _mira;
}

/** The instance if it was created, else null (nothing has used Oracle yet). */
function peekMira(): Mira | null {
    return _mira;
}

/**
 * Test-only seam: forgets the instance, so the next getMira() creates a new one
 * from the registry as it is then (e.g. against a stubbed oracledb.createPool).
 * The old instance is closed; the returned promise settles when it is.
 * @throws {Error} outside NODE_ENV=test.
 */
function __resetMiraForTest(): Promise<void> {
    if (process.env.NODE_ENV !== "test") {
        throw new Error("__resetMiraForTest is a test-only seam and must not be called outside NODE_ENV=test.");
    }
    const old = _mira;
    _mira = null;
    return old && !old.closed ? old.close() : Promise.resolve();
}

export { getMira, peekMira, runUnalerted, miraLogger, __resetMiraForTest };
