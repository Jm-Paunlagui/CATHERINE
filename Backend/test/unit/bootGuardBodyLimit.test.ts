/** E3: bootGuard validates BODY_LIMIT with the same parser BodyParserMiddleware uses. */
import { validateBodyLimit } from "../../src/config/bootGuard";
import { BodyParserMiddleware, parseByteLimit as parserFromMiddleware } from "../../src/middleware/parsing/BodyParserMiddleware";
import { parseByteLimit } from "../../src/utils/parseByteLimit";

const KEY = "BODY_LIMIT";
let snapshot: string | undefined;
beforeEach(() => { snapshot = process.env[KEY]; });
afterEach(() => {
    if (snapshot === undefined) delete process.env[KEY];
    else process.env[KEY] = snapshot;
});

const run = (value: string | undefined) => {
    if (value === undefined) delete process.env[KEY];
    else process.env[KEY] = value;
    const v: string[] = [];
    validateBodyLimit(v);
    return v;
};

describe("validateBodyLimit", () => {
    it.each([undefined, "", "   ", "100kb", "1mb", "2048"])("accepts %j", (value) => {
        expect(run(value)).toEqual([]);
    });

    it.each(["banana", "-5kb", "0", "0kb", "kb"])("pushes one violation naming BODY_LIMIT for %j", (value) => {
        const v = run(value);
        expect(v).toHaveLength(1);
        expect(v[0]).toContain("BODY_LIMIT");
    });

    it("shares ONE parser with BodyParserMiddleware", () => {
        expect(parserFromMiddleware).toBe(parseByteLimit);
    });

    it("blank BODY_LIMIT means default in the middleware too (agrees with the guard, no crash)", () => {
        process.env[KEY] = "";
        expect(new BodyParserMiddleware()._globalBytes).toBe(100 * 1024);
        process.env[KEY] = "  ";
        expect(new BodyParserMiddleware()._globalBytes).toBe(100 * 1024);
    });
});
