/**
 * A8 - request-body logging cost. The request message (O(body): deepRedact +
 * JSON.stringify) is built once per request, reused by the Incoming and Complete
 * lines, and not built at all when the level filter would drop it.
 */
import express from "express";
import supertest from "supertest";
import { promises as fsp } from "fs";
import { defaultTraceability, TraceabilityMiddleware } from "../../../src/middleware/traceability/TraceabilityMiddleware";
import { logger } from "../../../src/utils/logger";

const L = logger as unknown as { currentLevel: number };

function makeBody(rows: number) {
    return {
        items: Array.from({ length: rows }, (_, i) => ({
            id: i,
            code: `ITEM-${i}`,
            description: `Widget number ${i} for warehouse bay ${i % 40}`,
            qty: i % 17,
            price: `${i}.2500`,
        })),
    };
}

describe("large-body request logging", () => {
    const saved = L.currentLevel;
    beforeAll(() => {
        vi.spyOn(fsp, "appendFile").mockResolvedValue(undefined);
        vi.spyOn(fsp, "mkdir").mockResolvedValue(undefined);
        vi.spyOn(fsp, "stat").mockResolvedValue({ size: 0 } as unknown as Awaited<ReturnType<typeof fsp.stat>>);
    });
    afterAll(() => {
        L.currentLevel = saved;
        vi.restoreAllMocks();
    });

    const build = (trace: boolean, status = 200) => {
        const app = express();
        if (trace) app.use(defaultTraceability.handle);
        app.use(express.json({ limit: "10mb" }));
        if (trace) app.use(defaultTraceability.logIncoming);
        app.post("/api/v1/x", (_req, res) => res.status(status).json({ ok: status < 400 }));
        return supertest(app);
    };

    it("createRequestMessage is called ONCE per request (spy)", async () => {
        L.currentLevel = 6;
        const spy = vi.spyOn(TraceabilityMiddleware, "createRequestMessage");
        await build(true).post("/api/v1/x").send({ a: 1 });
        await vi.waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
        spy.mockRestore();
    });

    it("at ERROR level a 200 response builds the message 0 times", async () => {
        L.currentLevel = 3;
        const spy = vi.spyOn(TraceabilityMiddleware, "createRequestMessage");
        await build(true).post("/api/v1/x").send({ a: 1 });
        expect(spy).not.toHaveBeenCalled();
        spy.mockRestore();
    });

    it("at ERROR level a >= 400 response builds it once (Complete line only)", async () => {
        L.currentLevel = 3;
        const spy = vi.spyOn(TraceabilityMiddleware, "createRequestMessage");
        await build(true, 400).post("/api/v1/x").send({ a: 1 });
        expect(spy).toHaveBeenCalledTimes(1);
        spy.mockRestore();
    });

    it("multipart-style body replacement rebuilds the memo (stale body is never logged)", () => {
        const t = new TraceabilityMiddleware();
        const req = { method: "POST", originalUrl: "/x", query: {}, body: { a: 1 } } as unknown as import("express").Request;
        const first = t._requestMessage(req);
        expect(t._requestMessage(req)).toBe(first);
        req.body = { a: 2 }; // multer replaces req.body
        expect(t._requestMessage(req)).not.toBe(first);
        expect(t._requestMessage(req)).toContain("a=2");
    });

    it("level-filtered tracing costs about the same as no tracing (ratio < 1.5)", async () => {
        const body = makeBody(12000);
        const time = async (agent: ReturnType<typeof supertest>) => {
            await agent.post("/api/v1/x").send({ w: 1 });
            const t: number[] = [];
            for (let i = 0; i < 5; i++) {
                const s = performance.now();
                await agent.post("/api/v1/x").send(body);
                t.push(performance.now() - s);
                await logger.flush(20_000);
            }
            return t.sort((a, b) => a - b)[2];
        };
        L.currentLevel = 3;
        const traced = await time(build(true));
        const none = await time(build(false));
        expect(traced / none).toBeLessThan(1.5);
    }, 120_000);
});
