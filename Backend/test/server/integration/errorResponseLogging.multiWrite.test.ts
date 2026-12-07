/**
 * QA item 16 (the part that holds today) - an error body written through
 * SEVERAL res.write calls (not res.json) is logged IN FULL on the
 * "[Request Complete]" line, with and without compression, while it stays under
 * captureResponseBody's 64 KiB buffer cap.
 *
 * Owner rule: logs are never truncated. Error bodies (>= 400) are captured with
 * NO size cap, so the >64 KiB cases below must also appear in full (defect E1).
 */
import express from "express";
import supertest from "supertest";
import { promises as fsp } from "fs";
import { defaultTraceability } from "../../../src/middleware/traceability/TraceabilityMiddleware";
import { defaultErrorHandler } from "../../../src/middleware/errorHandling/ErrorHandlerMiddleware";
import { defaultCompression } from "../../../src/middleware/performance/CompressionMiddleware";
import { logger } from "../../../src/utils/logger";

describe("multi-write error body on the Complete line (small and above 64 KiB)", () => {
    const saved = logger.currentLevel;
    let completes: string[];
    beforeEach(() => {
        logger.currentLevel = 6;
        completes = [];
        vi.spyOn(logger, "logCompletedRequest").mockImplementation(async (_req, _res, _ms, msg) => {
            completes.push(String(msg));
        });
        vi.spyOn(fsp, "appendFile").mockResolvedValue(undefined);
    });
    afterEach(() => {
        logger.currentLevel = saved;
        vi.restoreAllMocks();
    });

    /** Same order as app.ts: Traceability (3) -> Compression (6) -> capture (10) -> handler. */
    function chain(withCompression: boolean, handler: express.RequestHandler) {
        const a = express();
        a.use(defaultTraceability.handle);
        if (withCompression) a.use(defaultCompression.handle.bind(defaultCompression));
        a.use(defaultErrorHandler.captureResponseBody.bind(defaultErrorHandler));
        a.get("/x", handler);
        return supertest(a);
    }

    const PART = "y".repeat(20 * 1024); // 3 x 20 KiB + framing ~ 60 KiB < 64 KiB

    it.each([false, true])("~60 KiB over five writes + an end chunk appears in full (compression=%s)", async (compress) => {
        const r = await chain(compress, (_req, res) => {
            res.status(500).setHeader("Content-Type", "application/json");
            res.write('{"status":"error","detail":"');
            res.write(PART);
            res.write(PART);
            res.write(PART);
            res.end('"}');
        }).get("/x").set("Accept-Encoding", compress ? "gzip" : "identity");
        expect(r.status).toBe(500);
        const line = completes.find((l) => l.includes("[GET @ /x]"))!;
        expect(line).toContain(`[RESPONSE @ {"status":"error","detail":"${PART}${PART}${PART}"}]`);
    });

    it.each([false, true])("writes with an empty res.end() are logged in full too (compression=%s)", async (compress) => {
        await chain(compress, (_req, res) => {
            res.status(400).setHeader("Content-Type", "text/plain");
            res.write("first-");
            res.write(PART);
            res.write("-last");
            res.end();
        }).get("/x").set("Accept-Encoding", compress ? "gzip" : "identity");
        const line = completes.find((l) => l.includes("[GET @ /x]"))!;
        expect(line).toContain(`[RESPONSE @ first-${PART}-last]`);
    });

    const BIG = "z".repeat(32 * 1024);

    it.each([false, true])("96 KiB over several writes + an end chunk is logged in full (compression=%s)", async (compress) => {
        const r = await chain(compress, (_req, res) => {
            res.status(500).setHeader("Content-Type", "application/json");
            res.write('{"d":"');
            res.write(BIG);
            res.write(BIG);
            res.write(BIG);
            res.end('"}');
        }).get("/x").set("Accept-Encoding", compress ? "gzip" : "identity");
        expect(r.status).toBe(500);
        const line = completes.find((l) => l.includes("[GET @ /x]"))!;
        expect(line).toContain(`[RESPONSE @ {"d":"${BIG}${BIG}${BIG}"}]`);
    });

    it.each([false, true])("96 KiB over writes + an empty res.end() is logged in full (compression=%s)", async (compress) => {
        await chain(compress, (_req, res) => {
            res.status(400).setHeader("Content-Type", "text/plain");
            res.write("start-");
            res.write(BIG);
            res.write(BIG);
            res.write(BIG);
            res.end();
        }).get("/x").set("Accept-Encoding", compress ? "gzip" : "identity");
        const line = completes.find((l) => l.includes("[GET @ /x]"))!;
        expect(line).toContain(`[RESPONSE @ start-${BIG}${BIG}${BIG}]`);
    });

    it("an attachment error download is not buffered and logs an explicit marker", async () => {
        await chain(false, (_req, res) => {
            res.status(500).setHeader("Content-Disposition", 'attachment; filename="a.bin"');
            res.write("part1-");
            res.end("part2");
        }).get("/x");
        const line = completes.find((l) => l.includes("[GET @ /x]"))!;
        expect(line).toContain("[RESPONSE @ [response body not captured — attachment download]]");
    });

    it("a multi-write SUCCESS body is never buffered or logged", async () => {
        await chain(false, (_req, res) => {
            res.write("ok-");
            res.end("done");
        }).get("/x");
        const line = completes.find((l) => l.includes("[GET @ /x]"))!;
        expect(line).not.toContain("[RESPONSE @");
    });
});
