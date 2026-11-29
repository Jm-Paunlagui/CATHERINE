"use strict";

/**
 * @fileoverview A fresh Oracle adapter state for one test, over stubbed pools.
 *
 * The adapter (src/config/adapters/oracle.ts) runs on one Mira instance
 * (src/config/mira.ts); Mira keeps the pool registry and the health monitor.
 * Tests that prove behaviour of that state (a pool that goes down, a shutdown
 * while it is down) need an instance nobody else has touched. This helper resets
 * the adapter (`__resetForTest`: the old instance is closed, the shutdown flag
 * cleared) so the next call creates a new Mira instance whose pools come from the
 * caller's `createPool` stub. Every other module (database, metrics store,
 * logger) stays the shared instance the rest of the test and src see.
 *
 * Usage (order matters):
 *
 *   vi.useFakeTimers();            // BEFORE load → the health monitor is re-armed on the fake clock
 *   Math.random = () => 0;         // retry jitter → 0 ms (restore it yourself)
 *   const { adapter, restore } = await loadFreshAdapter({ createPool });
 *   ...
 *   restore();                     // BEFORE vi.useRealTimers()
 *   vi.useRealTimers();
 *
 * What it patches, and how each is put back by `restore()`:
 *   - `require("oracledb").createPool` → the caller's stub. Restored to whatever
 *     was there before.
 *   - `database.getConnectionConfig` → the real pool config with the credentials
 *     and connect string replaced by inert placeholders, so Mira's config check
 *     passes on any machine (with or without `.env.test`) and no real credential
 *     is ever handed to a stub. Restored by `restore()`.
 *
 * `restore()` also resets the adapter again (not awaited): the fresh instance is
 * closed and its health monitor stopped. Call it while fake timers are still
 * installed so the close's timers are fake too and are discarded by
 * `vi.useRealTimers()`.
 */

import oracledb from "oracledb";
import database from "../../../src/config/database";

const ADAPTER_SPEC = "../../../src/config/adapters/oracle";

/**
 * @param {object} opts
 * @param {(cfg: object) => Promise<object>} opts.createPool - Stub installed as
 *   `oracledb.createPool` for the lifetime of the fresh adapter.
 * @returns {Promise<{ adapter: object, restore: () => void }>}
 */
async function loadFreshAdapter({ createPool }: Record<string, any> = {}) {
    if (typeof createPool !== "function") {
        throw new TypeError("loadFreshAdapter: createPool stub is required.");
    }

    const adapter: any = await import(ADAPTER_SPEC);
    await adapter.__resetForTest();

    const ora: any = oracledb;
    const db: any = database;
    const prevCreatePool = ora.createPool;
    const realGetConnectionConfig = db.getConnectionConfig;

    ora.createPool = createPool;
    db.getConnectionConfig = function freshAdapterConnectionConfig(name: string) {
        const cfg = realGetConnectionConfig(name); // still throws on unknown names
        return {
            ...cfg,
            user: `fresh_adapter_${name}`,
            password: "fresh-adapter-placeholder",
            connectString: "127.0.0.1:1/FRESH_ADAPTER_PLACEHOLDER",
        };
    };

    // Mira's health monitor is process-wide and armed its timer when the package
    // loaded (before the caller's vi.useFakeTimers()). Toggling the watch reschedules
    // it, so its next tick is on the caller's clock (30 s, then 5 s while failing).
    adapter.setPoolHealthWatched(true);
    adapter.setPoolHealthWatched(false);

    let restored = false;
    function restore() {
        if (restored) return;
        restored = true;
        try {
            adapter.__resetForTest().catch(() => {});
        } catch {
            // Never fail a teardown on it.
        }
        ora.createPool = prevCreatePool;
        db.getConnectionConfig = realGetConnectionConfig;
    }

    return { adapter, restore };
}

export { loadFreshAdapter };
