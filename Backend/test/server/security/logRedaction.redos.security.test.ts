/**
 * A1 - CWE-1333 + CWE-400, pre-auth and pre-rate-limit.
 *
 * logger.log() scrubs EVERY message and TraceabilityMiddleware puts the full
 * request body in the Complete line, so a refused request (CSRF 403) used to pay
 * a quadratic scrub on the single event-loop thread. Now linear.
 */
import request from "supertest";
import app from "../../../src/app";
import { IDENTIFIER_RE } from "../../../src/utils/logRedaction";
import { logger } from "../../../src/utils/logger";

function median(xs: number[]): number {
    return [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
}

describe("log redaction ReDoS (CWE-1333)", () => {
    it("IDENTIFIER_RE cost on a letter run scales roughly linearly (32k / 4k < 12)", () => {
        const cost = (n: number) => {
            const s = "a".repeat(n);
            const reps: number[] = [];
            for (let i = 0; i < 5; i++) {
                const t = performance.now();
                s.replace(IDENTIFIER_RE, "x");
                reps.push(performance.now() - t);
            }
            return median(reps);
        };
        cost(1000); // warm-up
        const a = Math.max(cost(4000), 0.01);
        const b = cost(32000);
        expect(b / a).toBeLessThan(12);
    });

    describe("end to end", () => {
        const saved = (logger as unknown as { currentLevel: number }).currentLevel;
        beforeAll(() => {
            // ERROR level is what persists a refused request's Complete line.
            (logger as unknown as { currentLevel: number }).currentLevel = 3;
        });
        afterAll(() => {
            (logger as unknown as { currentLevel: number }).currentLevel = saved;
        });

        it("a 60 KB letter body refused by CSRF (403) costs about as much as a benign body and does not freeze the loop", async () => {
            const post = (ch: string) =>
                request(app).post("/api/v1/nope").set("Content-Type", "application/json").send(JSON.stringify({ x: ch.repeat(60_000) }));
            await post("~"); // warm-up

            const t0 = performance.now();
            const control = await post("~");
            const controlMs = performance.now() - t0;

            const t1 = performance.now();
            const attackP = post("a").then((r) => ({ r, ms: performance.now() - t1 }));
            const due = performance.now() + 500;
            await new Promise((r) => setTimeout(r, 500));
            const health = await request(app).get("/api/v1/health/live");
            const healthLag = performance.now() - due;
            const { r: res, ms: attackMs } = await attackP;

            expect(control.status).toBe(403);
            expect(res.status).toBe(403);
            expect(health.status).toBeLessThan(500);
            expect(attackMs).toBeLessThan(10 * controlMs + 200);
            expect(healthLag).toBeLessThan(5 * Math.max(controlMs, 20) + 200);
        }, 60_000);
    });
});
