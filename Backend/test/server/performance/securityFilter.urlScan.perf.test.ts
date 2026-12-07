/**
 * A2 - the security filter's URL scan is linear in URL length (and so is the
 * 414 refusal, including the full-URL log line).
 */
import express from "express";
import supertest from "supertest";
import { SecurityFilterMiddleware } from "../../../src/middleware/security/SecurityFilterMiddleware";
import { logger } from "../../../src/utils/logger";

/** Unit mixing every formerly-quadratic opener; contains no closer and matches no pattern. */
const UNIT = "/*a' OR a;UPDATE a$(a";

function mockReq(url: string) {
    return { ip: "10.9.9.9", path: "/api/v1/x", method: "GET", originalUrl: url, headers: {} } as unknown as import("express").Request;
}
function mockRes() {
    return { setHeader() {}, status() { return this; }, json() { return this; } } as unknown as import("express").Response;
}
const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

describe("SecurityFilter URL scan scaling", () => {
    it("handle() time at 15000 chars / 4096 chars stays under 6x and the request passes", () => {
        const f = new SecurityFilterMiddleware({ maxUrlChars: 100_000 });
        const run = (n: number) => {
            const url = `/api/v1/x?q=${UNIT.repeat(Math.floor(n / UNIT.length))}`;
            const t: number[] = [];
            for (let i = 0; i < 5; i++) {
                let passed = false;
                const s = performance.now();
                f.handle(mockReq(url), mockRes(), () => { passed = true; });
                t.push(performance.now() - s);
                expect(passed).toBe(true);
            }
            return med(t);
        };
        run(2048); // warm-up
        const t4k = Math.max(run(4096), 0.02);
        const t15k = run(15000);
        expect(t15k / t4k).toBeLessThan(6);
    });

    it("end to end: an adversarial URL under the cap costs < 5x a benign one + 20 ms", async () => {
        const f = new SecurityFilterMiddleware();
        const app = express();
        app.use(f.handle);
        app.get("/api/v1/x", (_req, res) => res.status(200).json({ ok: true }));
        const agent = supertest(app);
        await agent.get("/api/v1/x?q=warm");
        const time = async (url: string) => {
            const t: number[] = [];
            for (let i = 0; i < 5; i++) {
                const s = performance.now();
                await agent.get(url);
                t.push(performance.now() - s);
            }
            return med(t);
        };
        const evil = await time(`/api/v1/x?q=${encodeURIComponent(UNIT.repeat(Math.floor(3500 / UNIT.length)))}`);
        const benign = await time(`/api/v1/x?q=${"abc".repeat(1100)}`);
        expect(evil).toBeLessThan(5 * benign + 20);
    });

    it("refusing a 4 KB vs 16 KB URL with 414 (full URL logged) scales linearly", () => {
        const f = new SecurityFilterMiddleware();
        const spy = vi.spyOn(logger, "warning").mockImplementation((() => Promise.resolve()) as never);
        const run = (n: number) => {
            const url = `/api/v1/x?q=${"a".repeat(n)}`;
            const t: number[] = [];
            for (let i = 0; i < 5; i++) {
                const s = performance.now();
                f.handle(mockReq(url), mockRes(), () => {});
                t.push(performance.now() - s);
            }
            return med(t);
        };
        run(5000);
        const t4 = Math.max(run(4200), 0.02);
        const t16 = run(16000);
        spy.mockRestore();
        // 16000/4200 = 3.8x the bytes; allow generous headroom, quadratic would be ~14x.
        expect(t16 / t4).toBeLessThan(8);
    });

    it("logging the 414 URL goes through the redactor linearly (4-16 KB scrub)", async () => {
        const { scrubString } = await import("../../../src/utils/logRedaction");
        const run = (n: number) => {
            const msg = `Security filter: URL too long (${n} chars) refused — GET from 1.2.3.4: /x?q=${"a".repeat(n)}`;
            return med(Array.from({ length: 5 }, () => {
                const s = performance.now();
                scrubString(msg);
                return performance.now() - s;
            }));
        };
        run(5000);
        const t4 = Math.max(run(4096), 0.02);
        const t16 = run(16384);
        expect(t16 / t4).toBeLessThan(8);
    });
});
