import type { Request } from "express";
import { BodyParserMiddleware, parseByteLimit } from "../../../../src/middleware/parsing/BodyParserMiddleware";
import { BODY_LIMITS } from "../../../../src/constants/bodyLimits";

const req = (method: string, path: string) => ({ method, path }) as unknown as Request;

describe("parseByteLimit", () => {
    it.each([
        ["100kb", 100 * 1024],
        ["1mb", 1024 ** 2],
        ["256KB", 256 * 1024],
        ["1.5mb", Math.floor(1.5 * 1024 ** 2)],
        ["2gb", 2 * 1024 ** 3],
        ["512", 512],
        ["10b", 10],
        [2048, 2048],
    ])("%s -> %s", (input, bytes) => {
        expect(parseByteLimit(input)).toBe(bytes);
    });

    it.each(["", "abc", "10 xb", "-1kb", "kb"])("rejects %j", (v) => {
        expect(() => parseByteLimit(v)).toThrow(RangeError);
    });

    it("rejects a negative or non-finite number", () => {
        expect(() => parseByteLimit(-1)).toThrow(RangeError);
        expect(() => parseByteLimit(Number.NaN)).toThrow(RangeError);
    });
});

describe("BodyParserMiddleware route limits", () => {
    const saved = process.env.BODY_LIMIT;
    afterEach(() => {
        if (saved === undefined) delete process.env.BODY_LIMIT;
        else process.env.BODY_LIMIT = saved;
    });

    it("defaults to 100kb when BODY_LIMIT is unset", () => {
        delete process.env.BODY_LIMIT;
        const b = new BodyParserMiddleware();
        expect(b._limit).toBe(BODY_LIMITS.DEFAULT);
        expect(b._globalBytes).toBe(100 * 1024);
    });

    it("an explicit limit beats the env", () => {
        process.env.BODY_LIMIT = "10mb";
        expect(new BodyParserMiddleware({ limit: "5kb" })._globalBytes).toBe(5 * 1024);
    });

    it("picks the route parser by method + path, else the global one", () => {
        const b = new BodyParserMiddleware({ limit: "100kb" });
        const global = b._pick(req("POST", "/api/v1/auth/login"));
        expect(b._pick(req("POST", "/api/v1/changelog"))).not.toBe(global);
        expect(b._pick(req("POST", "/api/v1/changelog/"))).toBe(b._pick(req("POST", "/api/v1/changelog")));
        expect(b._pick(req("PUT", "/api/v1/changelog/42"))).toBe(b._pick(req("POST", "/api/v1/changelog")));
        expect(b._pick(req("POST", "/api/v1/client/errors"))).not.toBe(global);
        // wrong method, wrong depth, look-alike paths stay global
        expect(b._pick(req("GET", "/api/v1/changelog"))).toBe(global);
        expect(b._pick(req("PUT", "/api/v1/changelog"))).toBe(global);
        expect(b._pick(req("POST", "/api/v1/changelog/1/x"))).toBe(global);
        expect(b._pick(req("POST", "/api/v1/changelogs"))).toBe(global);
        expect(b._pick(req("DELETE", "/api/v1/client/errors"))).toBe(global);
    });

    it("effective limit is max(global, route): a bigger global is never lowered", () => {
        const b = new BodyParserMiddleware({ limit: "2mb" });
        expect(b._routeLimits.map((r) => r.bytes)).toEqual([2 * 1024 ** 2, 2 * 1024 ** 2, 2 * 1024 ** 2]);
        expect(b._pick(req("POST", "/api/v1/changelog"))).toBe(b._pick(req("POST", "/api/v1/auth/login")));
        expect(b._parsers.size).toBe(1); // one pair per DISTINCT effective limit
    });

    it("builds one parser pair per distinct limit", () => {
        const b = new BodyParserMiddleware({ limit: "100kb" });
        expect(b._parsers.size).toBe(3); // 100kb, 1mb, 256kb
    });

    it("accepts a custom route table", () => {
        const b = new BodyParserMiddleware({ limit: "1kb", routeLimits: [{ method: "POST", path: /^\/big$/, limit: "5kb" }] });
        expect(b._pick(req("POST", "/big"))).not.toBe(b._pick(req("POST", "/small")));
    });

    it("jsonHandler / urlencodedHandler dispatch and the empty-body default still works", () => {
        const b = new BodyParserMiddleware();
        const r = { method: "GET", path: "/x", headers: {}, body: undefined } as unknown as Request;
        const next = vi.fn();
        b.defaultBodyHandler(r, undefined, next);
        expect(r.body).toEqual({});
        expect(next).toHaveBeenCalledOnce();
        const next2 = vi.fn();
        b.jsonHandler({ method: "GET", path: "/x", headers: {} } as unknown as Request, {} as never, next2);
        b.urlencodedHandler({ method: "GET", path: "/x", headers: {} } as unknown as Request, {} as never, next2);
        expect(next2).toHaveBeenCalledTimes(2);
    });
});
