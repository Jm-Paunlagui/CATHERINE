"use strict";

/**
 * @fileoverview Thick-mode pool utilization, end to end through the real store
 * and the real alert rules (Mira 4.1.0 `countsApproximate`).
 *
 * In Thick mode Mira reports `connectionsOpen` as an estimate, max(inUse, poolMin),
 * and sets `countsApproximate: true`. Dividing inUse by that estimate reads 100%
 * as soon as inUse >= poolMin, so Rule 7 (ORACLE_POOL_SATURATION) used to fire
 * CRITICAL while the pool could still grow to poolMax and nothing was queued.
 * With the flag, utilization is measured against poolMax (the only exact
 * denominator). Thin mode (no flag) must stay byte-identical — case (iv) locks it.
 */

import { MetricsStore } from "../../../../src/middleware/metrics/MetricsStore";
import MetricsService from "../../../../src/services/MetricsService";
import { logger } from "../../../../src/utils/logger";

// Mira 4.1 Thick shape: poolMin 2, poolMax 10, inUse N → open estimate max(N, 2).
const thick = (inUse: number) => ({
    connectionsInUse: inUse,
    connectionsOpen: Math.max(inUse, 2),
    poolMax: 10,
    queueLength: 0,
    healthy: true,
    consecutiveFailures: 0,
    countsApproximate: true,
});
const saturation = (s: MetricsStore) =>
    MetricsService.evaluateAlerts(s.getSnapshot() as any).filter((a: any) => a.rule === "ORACLE_POOL_SATURATION") as any[];

describe("Oracle pool utilization — Thick estimate (countsApproximate)", () => {
    let store: MetricsStore;
    beforeEach(() => {
        for (const m of ["critical", "warning", "notice", "info", "debug"] as const) vi.spyOn(logger, m).mockImplementation((() => undefined) as any);
        store = new MetricsStore();
    });
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("(i) 3 in use of poolMax 10 with an estimated open count is 30%, flagged, and raises no saturation alert", () => {
        store.recordPoolStats("appDb", thick(3) as any);
        const dep: any = store.getSnapshot().dependencies.oracle.appDb;
        expect(dep.poolUtilization).toBe(0.3);
        expect(dep.countsApproximate).toBe(true);
        expect(saturation(store)).toEqual([]);
    });

    it("(ii) 9 of poolMax 10 is a 90% WARNING whose text names poolMax", () => {
        store.recordPoolStats("appDb", thick(9) as any);
        const alerts = saturation(store);
        expect(alerts).toHaveLength(1);
        expect(alerts[0].severity).toBe("warning");
        expect(alerts[0].value).toBe(0.9);
        expect(alerts[0].description).toContain("of poolMax 10");
    });

    it("(iii) 10 of poolMax 10 is CRITICAL", () => {
        store.recordPoolStats("appDb", thick(10) as any);
        const alerts = saturation(store);
        expect(alerts).toHaveLength(1);
        expect(alerts[0].severity).toBe("critical");
    });

    it("(iv) Thin regression lock: the same numbers without the flag keep inUse/open, the exact text, and no flag key", () => {
        store.recordPoolStats("appDb", { connectionsInUse: 3, connectionsOpen: 3, poolMax: 10, queueLength: 0 });
        const dep: any = store.getSnapshot().dependencies.oracle.appDb;
        // Exact-shape lock: any extra key (countsApproximate, …) fails.
        expect(dep).toStrictEqual({
            queryCount: 0,
            errorCount: 0,
            avgMs: 0,
            p95Ms: 0,
            poolUtilization: 1,
            connectionsInUse: 3,
            connectionsOpen: 3,
            poolMax: 10,
            queueLength: 0,
            capacity: 0.3,
            healthy: true,
            consecutiveFailures: 0,
        });
        const alerts = saturation(store);
        expect(alerts).toHaveLength(1);
        expect(alerts[0].severity).toBe("critical");
        expect(alerts[0].description).toBe('Oracle pool "appDb" is 100.0% utilized (3/3 connections in use, threshold: 95%)');
    });
});
