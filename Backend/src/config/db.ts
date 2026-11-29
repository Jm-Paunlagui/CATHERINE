/**
 * The query library for models and services: Mira's API (`@paunlagui/mira`)
 * plus CATHERINE's `createDb`.
 *
 *   import { createDb, OracleCollection } from "../config/db";
 *   const users = new OracleCollection("T_USERS_DEV", createDb("appDb"));
 *
 * `createDb(name)` binds a registered pool (POOL_NAMES in ./database.ts) and
 * routes every call through CATHERINE's adapter, so the request watchdog sees
 * model queries. Always pass a hardcoded pool name, never a request-derived one
 * (CWE-89 pool forgery). Never build a db handle from Mira's own createMira():
 * CATHERINE has one Mira instance (./mira.ts).
 *
 * Tests replace this module (vi.mock) to fake the query layer, or spy on the
 * `config` object's withConnection / withTransaction, which every handle calls
 * at call time.
 */

import type { DbConnection, MiraDb, Transaction } from "@paunlagui/mira";
import config from "./index";

export * from "@paunlagui/mira";

/** The session a `Transaction.withTransaction()` callback receives. */
export type Session = Parameters<Parameters<Transaction["withTransaction"]>[0]>[0];

/**
 * A Mira db handle for `connectionName`, for OracleCollection / Transaction.
 * Built without touching Oracle, so a model can bind it at import in DEMO_MODE.
 * @throws {TypeError} without a pool name.
 */
export function createDb(connectionName: string): MiraDb {
    if (!connectionName || typeof connectionName !== "string") {
        throw new TypeError("createDb: a registered pool name is required (see POOL_NAMES in src/config/database.ts).");
    }
    return {
        connectionName,
        withConnection: <T>(cb: (conn: DbConnection) => T | Promise<T>): Promise<T> => config.withConnection(connectionName, cb),
        withTransaction: <T>(cb: (conn: DbConnection) => T | Promise<T>): Promise<T> => config.withTransaction(connectionName, cb),
        withBatchConnection: (ops: ((...args: unknown[]) => unknown)[]) => config.withBatchConnection(connectionName, ops),
        getPoolStats: () => config.getPoolStats(),
        isHealthy: () => config.isPoolHealthy(connectionName),
        oracledb: config.oracledb,
        closePool: () => config.closeAll(),
    } as MiraDb;
}
