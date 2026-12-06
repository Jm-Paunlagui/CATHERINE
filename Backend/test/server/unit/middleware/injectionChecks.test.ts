import { TwoStepPattern, DEFAULT_INJECTION_CHECKS } from "../../../../src/middleware/security/injectionChecks";

/** The four original bridged patterns: the oracle for equivalence. */
const OLD = {
    or: /'\s*OR\s+.*=/i,
    update: /;\s*UPDATE\s+.*SET/i,
    comment: /\/\*.*\*\//,
    subshell: /\$\([^)]*\)/,
};
const NEW = {
    or: new TwoStepPattern(/'\s*OR\s/i, "="),
    update: new TwoStepPattern(/;\s*UPDATE\s/i, /SET/i),
    comment: new TwoStepPattern(/\/\*/, "*/"),
    subshell: new TwoStepPattern(/\$\(/, ")"),
};

const POSITIVES: Record<keyof typeof OLD, string[]> = {
    or: ["x' OR 1=1", "?id=1' or  a=b", "' OR '1'='1", "a' OR x LIKE y="],
    update: ["; UPDATE users SET a=1", ";update t set x", ";  UPDATE  a b c SET"],
    comment: ["/* hi */", "a/**/b", "/*x*/ and /*y*/"],
    subshell: ["$(ls)", "a$(cat /etc/passwd)b", "$( )"],
};
const NEGATIVES: Record<keyof typeof OLD, string[]> = {
    or: ["' OR 1", "ORDER=1", "x OR y = z", "' OR"],
    update: ["; UPDATE users", "UPDATE x SET y", ";UPDATE"],
    comment: ["/* never closed", "*/ before /*", "a/b"],
    subshell: ["$(", "$ (ls)", "(ls)", "$(never closed"],
};

describe("TwoStepPattern equivalence with the old bridged regexes", () => {
    for (const name of Object.keys(OLD) as (keyof typeof OLD)[]) {
        it(`${name}: positives still match`, () => {
            for (const s of POSITIVES[name]) {
                expect(OLD[name].test(s)).toBe(true);
                expect(NEW[name].test(s)).toBe(true);
            }
        });
        it(`${name}: negatives stay negative`, () => {
            for (const s of NEGATIVES[name]) {
                expect(OLD[name].test(s)).toBe(false);
                expect(NEW[name].test(s)).toBe(false);
            }
        });
    }

    it("closer must come AFTER the opener", () => {
        expect(NEW.comment.test("*/ then /*")).toBe(false);
        expect(NEW.or.test("= then ' OR x")).toBe(false);
    });

    it("newline superset: the two-step crosses \\n where the old `.*` did not", () => {
        expect(OLD.or.test("' OR a\n=")).toBe(false);
        expect(NEW.or.test("' OR a\n=")).toBe(true);
        expect(OLD.comment.test("/* a\n */")).toBe(false);
        expect(NEW.comment.test("/* a\n */")).toBe(true);
    });

    it("never loses a detection the old regexes had (randomised)", () => {
        const alphabet = ["'", " ", "OR", "=", ";", "UPDATE", "SET", "/*", "*/", "$(", ")", "a", "\t"];
        let seed = 42;
        const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
        for (let i = 0; i < 4000; i++) {
            let s = "";
            const n = 1 + Math.floor(rnd() * 12);
            for (let j = 0; j < n; j++) s += alphabet[Math.floor(rnd() * alphabet.length)];
            for (const k of Object.keys(OLD) as (keyof typeof OLD)[]) {
                if (OLD[k].test(s)) expect(NEW[k].test(s)).toBe(true);
            }
        }
    });
});

describe("TwoStepPattern construction", () => {
    it("rejects a global or sticky opener", () => {
        expect(() => new TwoStepPattern(/a/g, "b")).toThrow(TypeError);
        expect(() => new TwoStepPattern(/a/y, "b")).toThrow(TypeError);
    });

    it("exposes a readable source and tolerates a global closer being reused", () => {
        const p = new TwoStepPattern(/x/, /y/g);
        expect(p.source).toContain("x");
        expect(p.test("x y")).toBe(true);
        expect(p.test("x y")).toBe(true); // lastIndex must not leak between calls
        expect(p.test("y x")).toBe(false);
    });
});

describe("DEFAULT_INJECTION_CHECKS", () => {
    it("is frozen and keeps the original size and order of the list", () => {
        expect(Object.isFrozen(DEFAULT_INJECTION_CHECKS)).toBe(true);
        expect(DEFAULT_INJECTION_CHECKS).toHaveLength(29);
        expect(DEFAULT_INJECTION_CHECKS.filter((c) => c instanceof TwoStepPattern)).toHaveLength(4);
    });

    it.each([
        "/a/../b",
        "<script>x",
        "javascript:alert(1)",
        "' OR 1=1",
        "1 UNION SELECT a",
        "; DROP TABLE x",
        "';--",
        "/* x */",
        "$(id)",
        "`id`",
        "| cat x",
    ])("flags %j", (s) => {
        expect(DEFAULT_INJECTION_CHECKS.some((c) => c.test(s))).toBe(true);
    });

    it.each(["/api/v1/users?page=2&sort=name", "/api/v1/changelog/12", "/health"])("passes %j", (s) => {
        expect(DEFAULT_INJECTION_CHECKS.some((c) => c.test(s))).toBe(false);
    });

    it("is linear on adversarial URLs (every bridged opener, no closer)", () => {
        const UNIT = "/*a' OR a;UPDATE a$(a";
        const cost = (n: number) => {
            const url = `/x?q=${UNIT.repeat(Math.floor(n / UNIT.length))}`;
            const t = performance.now();
            DEFAULT_INJECTION_CHECKS.some((c) => c.test(url));
            return performance.now() - t;
        };
        cost(2000);
        expect(cost(60_000)).toBeLessThan(200);
    });
});
