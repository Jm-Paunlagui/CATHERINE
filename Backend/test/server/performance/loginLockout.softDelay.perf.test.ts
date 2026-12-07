/** B2: the soft delay is a timer, not a busy loop: the event loop keeps answering during a delay. */
import request from "supertest";
import express from "express";
import { LoginLockoutMiddleware } from "../../../src/middleware/authentication/LoginLockoutMiddleware";
import { LoginFailureSpread } from "../../../src/middleware/authentication/LoginFailureSpread";

describe("soft delay does not block the event loop", () => {
    it("a concurrent probe is answered DURING a 1 s delay", async () => {
        const l = new LoginLockoutMiddleware({ spread: new LoginFailureSpread({ freeFailures: 0, baseMs: 1000, maxMs: 1000, alertDistinctIps: 99 }) });
        l.recordFailure("u", "1.1.1.1");
        const app = express();
        app.get("/health/live", (_req, res) => res.json({ ok: true }));
        app.post("/login", async (_req, res) => {
            await l.softDelayAsync("u");
            res.json({ ok: true });
        });
        const agent = request(app);
        const t0 = performance.now();
        const slow = agent.post("/login").then(() => performance.now() - t0);
        await new Promise((r) => setTimeout(r, 100));
        const p0 = performance.now();
        const probe = await agent.get("/health/live");
        const probeMs = performance.now() - p0;
        const slowMs = await slow;
        expect(probe.status).toBe(200);
        expect(slowMs).toBeGreaterThanOrEqual(900);
        expect(probeMs).toBeLessThan(slowMs / 4); // answered while the delay was still running
    }, 20_000);

    it("delayMs/recordFailure stay O(1): 100k operations scale linearly", () => {
        const s = new LoginFailureSpread();
        const run = (n: number) => {
            const t = performance.now();
            for (let i = 0; i < n; i++) {
                s.recordFailure(`user${i % 500}`, `ip${i % 7}`, i);
                s.delayMs(`user${i % 500}`, i);
            }
            return performance.now() - t;
        };
        run(5000);
        const a = Math.max(run(25_000), 0.5);
        const b = run(100_000);
        expect(b / a).toBeLessThan(8);
    });
});
