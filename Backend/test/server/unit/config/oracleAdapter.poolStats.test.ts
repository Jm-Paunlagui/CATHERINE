"use strict";

/**
 * @fileoverview The Oracle adapter's pool-stats feed (`_recordPoolStats`): what
 * it hands `metricsStore.recordPoolStats` after each Mira health check.
 *
 * Mira ≥4.1 in Thick mode reports `connectionsOpen` as an estimate and sets
 * `countsApproximate: true`; the adapter must forward that flag (strictly
 * `=== true`) so the store divides by poolMax. Thin / malformed / failed-check
 * payloads must stay exactly as before — no flag key at all.
 *
 * Mira is mocked: the fake records the adapter's `health.onCheck` listeners, so
 * a test fires a check by calling the first one (the metrics feed, registered
 * once per module instance by `_mira()`). `__resetForTest` is deliberately not
 * used — it clears the once-flag and would register a second feed.
 *
 * Why dynamic imports after `vi.resetModules()`: test/server/setup.ts requires
 * AuditLogService, and vitest.requireToImport.mts hoists that to a top-level
 * import, so the real adapter (bound to the real Mira) is already cached before
 * this file's `vi.mock` is registered. A fresh module graph is the only way the
 * adapter sees the fake; the metrics store is imported from the same graph so
 * the spy sits on the instance the fresh adapter writes to.
 */

let metricsStore: typeof import("../../../../src/middleware/metrics/MetricsStore").metricsStore;
let adapter: typeof import("../../../../src/config/adapters/oracle");

const h = vi.hoisted(() => {
    const checks: Array<(c: { name: string; ok: boolean }) => void> = [];
    const state: { pools: Record<string, unknown> } = { pools: {} };
    const fake = {
        health: {
            onCheck: (fn: any) => {
                checks.push(fn);
                return () => {};
            },
            metrics: () => ({ appDb: { healthy: false, consecutiveFailures: 2 } }),
        },
        stats: async () => ({ timestamp: "", healthMetrics: {}, pools: state.pools }),
    };
    return { checks, state, fake };
});

vi.mock("../../../../src/config/mira", () => ({
    getMira: () => h.fake,
    peekMira: () => h.fake,
    runUnalerted: (fn: any) => fn(),
    miraLogger: {},
    __resetMiraForTest: async () => {},
}));

const THIN = { poolMin: 2, poolMax: 10, connectionsOpen: 3, connectionsInUse: 3, queueLength: 0 };
const THIN_RECORDED = { connectionsInUse: 3, connectionsOpen: 3, poolMax: 10, queueLength: 0, healthy: true, consecutiveFailures: 0 };

describe("oracle adapter — pool stats fed to the metrics store", () => {
    beforeAll(async () => {
        vi.resetModules();
        ({ metricsStore } = await import("../../../../src/middleware/metrics/MetricsStore"));
        adapter = await import("../../../../src/config/adapters/oracle");
        // _mira() registers the metrics feed as h.checks[0]; this listener is h.checks[1].
        adapter.onPoolHealthCheck(() => {});
    });
    afterEach(() => {
        vi.restoreAllMocks();
    });

    async function fire(ok: boolean, pools: Record<string, unknown>) {
        const spy = vi.spyOn(metricsStore, "recordPoolStats").mockImplementation(() => {});
        h.state.pools = pools;
        h.checks[0]({ name: "appDb", ok });
        await vi.waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
        expect(spy.mock.calls[0][0]).toBe("appDb");
        return spy.mock.calls[0][1];
    }

    it("registers exactly one metrics feed", () => {
        expect(h.checks.length).toBe(2);
    });

    it("Thick (countsApproximate: true) forwards the flag", async () => {
        const recorded = await fire(true, { appDb: { ...THIN, countsApproximate: true } });
        expect(recorded).toStrictEqual({ ...THIN_RECORDED, countsApproximate: true });
    });

    it("Thin (no flag) records exactly the original six keys", async () => {
        const recorded = await fire(true, { appDb: THIN });
        expect(recorded).toStrictEqual(THIN_RECORDED);
    });

    it("a non-boolean-true flag (\"true\" or false) is not forwarded", async () => {
        expect(await fire(true, { appDb: { ...THIN, countsApproximate: "true" } })).toStrictEqual(THIN_RECORDED);
        vi.restoreAllMocks();
        expect(await fire(true, { appDb: { ...THIN, countsApproximate: false } })).toStrictEqual(THIN_RECORDED);
    });

    it("a failed check records zeros and the health signal, with no flag", async () => {
        const recorded = await fire(false, { appDb: { ...THIN, countsApproximate: true } });
        expect(recorded).toStrictEqual({
            connectionsInUse: 0,
            connectionsOpen: 0,
            poolMax: 0,
            queueLength: 0,
            healthy: false,
            consecutiveFailures: 2,
        });
    });
});
