/**
 * B4 - ErrorHandlerMiddleware.captureResponseBody (chain step 10) used to copy
 * every non-SSE response body into res.locals.body while nothing read it. It
 * now buffers only responses >= 400 and TraceabilityMiddleware consumes it.
 */
import fs from "fs";
import path from "path";
import { defaultErrorHandler } from "../../../src/middleware/errorHandling/ErrorHandlerMiddleware";

function fakeRes(statusCode: number) {
    return {
        statusCode,
        locals: {} as Record<string, unknown>,
        getHeader(_n: string): unknown {
            return undefined;
        },
        write(_c: unknown) {
            return true;
        },
        end(_c?: unknown) {
            return this;
        },
    } as unknown as import("express").Response;
}

describe("captureResponseBody", () => {
    it("res.locals.body is READ in src (TraceabilityMiddleware), not only written", () => {
        const file = path.resolve(__dirname, "../../../src/middleware/traceability/TraceabilityMiddleware.ts");
        expect(fs.readFileSync(file, "utf8")).toMatch(/locals\?\.body/);
    });

    it("a 200 response leaves locals.body undefined (nothing is buffered)", () => {
        const res = fakeRes(200);
        defaultErrorHandler.captureResponseBody({ headers: {} } as import("express").Request, res, () => {});
        res.write("part");
        res.end("rest");
        expect(res.locals.body).toBeUndefined();
    });

    it("a 400 response captures the body", () => {
        const res = fakeRes(400);
        defaultErrorHandler.captureResponseBody({ headers: {} } as import("express").Request, res, () => {});
        res.write("part-");
        res.end("rest");
        expect(res.locals.body).toBe("part-rest");
    });

    it("per-response overhead on < 400 stays under 1.5x of no capture", () => {
        const req = { headers: {} } as unknown as import("express").Request;
        const body = JSON.stringify({ data: "x".repeat(16 * 1024) });
        const N = 4000;
        const bench = (withCap: boolean) => {
            const t: number[] = [];
            for (let r = 0; r < 5; r++) {
                const s = performance.now();
                for (let i = 0; i < N; i++) {
                    const res = fakeRes(200);
                    if (withCap) defaultErrorHandler.captureResponseBody(req, res, () => {});
                    res.end(body);
                }
                t.push(performance.now() - s);
            }
            return t.sort((a, b) => a - b)[2];
        };
        bench(true);
        bench(false);
        const withCap = bench(true);
        const without = bench(false);
        // Allow a small absolute floor so a sub-millisecond baseline cannot fail on noise.
        expect(withCap).toBeLessThan(1.5 * without + 5);
    });

    it("an error response over 64 KiB is captured whole (logs are never truncated)", () => {
        const res = fakeRes(500);
        defaultErrorHandler.captureResponseBody({ headers: {} } as import("express").Request, res, () => {});
        res.end("e".repeat(100 * 1024));
        expect(String(res.locals.body)).toBe("e".repeat(100 * 1024));
    });
});
