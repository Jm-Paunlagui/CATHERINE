/**
 * QA item 15 - an invalid BODY_LIMIT env value.
 *
 * Current behaviour, pinned: BodyParserMiddleware parses the limit at
 * construction (parseByteLimit) and throws RangeError naming the bad value.
 * The module builds its default instance at load, so a bad BODY_LIMIT fails the
 * import of the body-parser module (and therefore of app.ts) before the server
 * listens: fail closed, never a silently unlimited or default body size.
 *
 * src/config/bootGuard.ts validateBodyLimit refuses the same values at boot (E3,
 * see test/unit/bootGuardBodyLimit.test.ts). A blank BODY_LIMIT is "unset" and
 * uses the default (it used to throw here; the guard and the middleware now agree).
 */
import { BodyParserMiddleware } from "../../../../src/middleware/parsing/BodyParserMiddleware";

describe("invalid BODY_LIMIT env", () => {
    const saved = process.env.BODY_LIMIT;
    afterEach(() => {
        if (saved === undefined) delete process.env.BODY_LIMIT;
        else process.env.BODY_LIMIT = saved;
        vi.resetModules();
    });

    it.each(["banana", "-5kb", "10 xb", "kb", "5 megabytes", "1e3kb"])("BODY_LIMIT=%j -> RangeError at construction, naming the value", (bad) => {
        process.env.BODY_LIMIT = bad;
        expect(() => new BodyParserMiddleware()).toThrow(RangeError);
        expect(() => new BodyParserMiddleware()).toThrow(`Invalid body limit: ${bad}`);
    });

    it("a blank BODY_LIMIT falls back to the 100kb default instead of throwing", () => {
        process.env.BODY_LIMIT = "";
        expect(new BodyParserMiddleware()._globalBytes).toBe(100 * 1024);
    });

    it("an explicit constructor limit still wins over a bad env (tests and custom instances are unaffected)", () => {
        process.env.BODY_LIMIT = "banana";
        expect(new BodyParserMiddleware({ limit: "5kb" })._globalBytes).toBe(5 * 1024);
    });

    it("a bad BODY_LIMIT fails the module load (default instance) instead of booting with a guessed limit", async () => {
        process.env.BODY_LIMIT = "banana";
        vi.resetModules();
        await expect(import("../../../../src/middleware/parsing/BodyParserMiddleware")).rejects.toThrow(/Invalid body limit: banana/);
    });

    it("control: a valid value loads and is honoured", async () => {
        process.env.BODY_LIMIT = "64kb";
        vi.resetModules();
        const mod = await import("../../../../src/middleware/parsing/BodyParserMiddleware");
        expect(mod.defaultBodyParser._globalBytes).toBe(64 * 1024);
    });
});
