/**
 * A2 - CWE-1333 in SecurityFilterMiddleware's injection scan, plus the 414 guard.
 * The filter is chain step 2: it runs before any rate limit and a non-matching
 * payload records no strike, so its scan cost had to be linear.
 */
import request from "supertest";
import express from "express";
import app from "../../../src/app";
import { SecurityFilterMiddleware } from "../../../src/middleware/security/SecurityFilterMiddleware";
import { logger } from "../../../src/utils/logger";

function timed(path: string) {
    const t = performance.now();
    return request(app).get(path).then((r) => ({ status: r.status, ms: performance.now() - t }));
}

describe("security filter ReDoS", () => {
    it("the `$(` scan scales linearly (4x length -> < 6x time)", () => {
        const f = new SecurityFilterMiddleware({ maxUrlChars: 1_000_000 });
        const patterns = f._injectionPatterns;
        const cost = (n: number) => {
            const s = "$(".repeat(n);
            const reps: number[] = [];
            for (let i = 0; i < 5; i++) {
                const t = performance.now();
                patterns.some((p) => p.test(s));
                reps.push(performance.now() - t);
            }
            return reps.sort((a, b) => a - b)[2];
        };
        cost(1000);
        const small = Math.max(cost(2000), 0.02);
        const big = cost(8000);
        expect(big / small).toBeLessThan(6);
    });

    it("an unauthenticated GET with a ~4 KB `$(` query is not slower than a benign one and is not a strike", async () => {
        const n = 1990; // 3980 chars, under the 4096 URL cap
        await timed("/api/v1/nope?q=" + "~".repeat(2 * n)); // warm-up
        const benign = await timed("/api/v1/nope?q=" + "~".repeat(2 * n));
        const evil: { status: number; ms: number }[] = [];
        for (let i = 0; i < 5; i++) evil.push(await timed("/api/v1/nope?q=" + "$(".repeat(n)));
        const avg = evil.reduce((a, b) => a + b.ms, 0) / evil.length;
        expect(evil.every((e) => e.status === 404)).toBe(true); // 404, not 403: sails past, no strike
        expect(avg).toBeLessThan(benign.ms * 3 + 20);
    });
});

describe("414 URI Too Long", () => {
    function build(opts: ConstructorParameters<typeof SecurityFilterMiddleware>[0] = {}) {
        const f = new SecurityFilterMiddleware(opts);
        const a = express();
        a.use(f.handle);
        a.get("/api/v1/x", (_req, res) => res.status(200).json({ ok: true }));
        return { f, agent: request(a) };
    }

    it("refuses a decoded URL over the cap with 414, a request id, and no strike", async () => {
        const { f, agent } = build({ suspiciousThreshold: 2 });
        for (let i = 0; i < 6; i++) {
            const r = await agent.get(`/api/v1/x?q=${"a".repeat(5000)}`);
            expect(r.status).toBe(414);
            expect(r.body.error.type).toBe("UriTooLongError");
            expect(r.body.requestId).toBeTruthy();
            expect(r.headers["x-request-id"]).toBe(r.body.requestId);
        }
        // never struck: a normal request from the same IP still passes
        expect((await agent.get("/api/v1/x?q=ok")).status).toBe(200);
        expect(f.getStats()).toMatchObject({ totalTracked: 0 });
    });

    it("measures the DECODED url (an encoded payload cannot dodge the cap)", async () => {
        const { agent } = build();
        const r = await agent.get(`/api/v1/x?q=${"%61".repeat(1500)}`); // 4500 raw chars, 1500 decoded
        expect(r.status).toBe(200);
        const r2 = await agent.get(`/api/v1/x?q=${"%61".repeat(5000)}`); // decodes to 5000
        expect(r2.status).toBe(414);
    });

    it("honours the maxUrlChars option", async () => {
        const { agent } = build({ maxUrlChars: 50 });
        expect((await agent.get(`/api/v1/x?q=${"a".repeat(80)}`)).status).toBe(414);
        expect((await agent.get("/api/v1/x?q=a")).status).toBe(200);
    });

    it("logs the FULL url (logs are never truncated) and works through the real app", async () => {
        const spy = vi.spyOn(logger, "warning").mockImplementation((() => Promise.resolve()) as never);
        const url = `/api/v1/nope?q=${"b".repeat(6000)}`;
        const r = await request(app).get(url);
        const lines = spy.mock.calls.map((c) => String(c[0]));
        spy.mockRestore();
        expect(r.status).toBe(414);
        const line = lines.find((l) => l.includes("URL too long"));
        expect(line).toBeDefined();
        expect(line).toContain("b".repeat(6000));
    });

    it("the 414 check precedes the injection scan (a long malicious URL is 414, not a strike)", async () => {
        const { agent } = build();
        const r = await agent.get(`/api/v1/x?q=${"$(".repeat(4000)}`);
        expect(r.status).toBe(414);
    });
});
