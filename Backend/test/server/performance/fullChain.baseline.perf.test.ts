"use strict";

/**
 * Performance baseline — whole 17-handler chain cost on a small request, real
 * app.ts, no Oracle (unmatched route -> 404 through the error handler).
 * Compares logger at INFO (production default) vs ERROR to isolate the share
 * of per-request CPU spent in the logging path. Also checks MetricsStore's
 * ring-buffer shift() (MetricsStore.ts:735) at the 1000-sample cap.
 */

import supertest from "supertest";
import { promises as fsp } from "fs";
import app from "../../../src/app";
import { logger } from "../../../src/utils/logger";
import { MetricsStore } from "../../../src/middleware/metrics/MetricsStore";

const report: string[] = [];
afterAll(() => process.stdout.write(`\n${report.join("\n")}\n`));
const L = logger as unknown as { currentLevel: number };

describe("full chain baseline", () => {
    const saved = L.currentLevel;
    beforeAll(() => {
        vi.spyOn(fsp, "appendFile").mockResolvedValue(undefined);
        vi.spyOn(fsp, "mkdir").mockResolvedValue(undefined);
        vi.spyOn(fsp, "stat").mockResolvedValue({ size: 0 } as unknown as Awaited<ReturnType<typeof fsp.stat>>);
    });
    afterAll(() => {
        L.currentLevel = saved;
    });

    it("CPU per small request: logging at INFO vs ERROR", async () => {
        const agent = supertest(app);
        const run = async (level: number) => {
            L.currentLevel = level;
            for (let i = 0; i < 20; i++) await agent.get(`/api/v1/does-not-exist?i=${i}`);
            await logger.flush(10000);
            const N = 300;
            const c0 = process.cpuUsage();
            const s = performance.now();
            for (let i = 0; i < N; i++) await agent.get(`/api/v1/does-not-exist?i=${i}`);
            await logger.flush(20000);
            const c = process.cpuUsage(c0);
            return { cpuMs: (c.user + c.system) / 1000 / N, wallMs: (performance.now() - s) / N };
        };
        const err = await run(3);
        const info = await run(6);
        report.push(`[full chain 404, per request] INFO cpu=${info.cpuMs.toFixed(2)}ms wall=${info.wallMs.toFixed(2)}ms | ERROR cpu=${err.cpuMs.toFixed(2)}ms wall=${err.wallMs.toFixed(2)}ms (both include supertest client CPU)`);
        expect(info.cpuMs).toBeGreaterThan(0);
        // Level-gated message building: logging at INFO must stay within a small factor of ERROR.
        expect(info.cpuMs).toBeLessThanOrEqual(3 * err.cpuMs);
    });

    it("MetricsStore.recordRequest at full ring (shift on 1000) stays cheap", () => {
        const m = new MetricsStore();
        for (let i = 0; i < 1000; i++) m.recordRequest("GET /api/v1/x", "GET", 200, 5);
        const N = 200000;
        const s = performance.now();
        for (let i = 0; i < N; i++) m.recordRequest("GET /api/v1/x", "GET", 200, 5);
        const ns = ((performance.now() - s) / N) * 1e6;
        report.push(`[MetricsStore.recordRequest @ full ring] ${ns.toFixed(0)}ns/op`);
        expect(ns).toBeLessThan(20000);
    });
});
