/**
 * S1 - CWE-1333: the label branches of IDENTIFIER_RE chained optional
 * `["']?\s*[:=#]?\s*["']?\s*` groups (cubic on `GID` + spaces + non-digit) and
 * the `user` branch chained `\s*:?\s*` (quadratic). Reachable unauthenticated via
 * request body / URL logging. Fixed with an unambiguous separator grammar.
 *
 * REDOS_N overrides the adversarial length (default 100k); the pre-fix proof
 * runs with a small N because the old regex would otherwise never return.
 */
import { IDENTIFIER_RE, scrubString } from "../../../src/utils/logRedaction";

const N = Number(process.env.REDOS_N ?? 100_000);
const BUDGET_MS = 50;

/** Verbatim copy of the pre-fix regex (safe on short inputs) for parity checks. */
const OLD_RE =
    /\bGIDs\s*:\s*(?<gidList>\d{2,}(?:\s*,\s*\d{2,})*)|\bGID(?![A-Za-z_])["']?\s*[:=#]?\s*["']?\s*(?<gid>\d{2,})|\b(?:EMP_ID|ADMIN_ID)(?![A-Za-z_])["']?\s*[:=#]?\s*["']?\s*(?<empId>\d{2,})|\b(?:USERID|USERNAME)(?![A-Za-z_])["']?\s*[:=#]?\s*["']?\s*(?<userId>\d{2,})|\buser\b\s*:?\s*(?<user>\d{2,})/giu;

const LABELS = ["GID", '"GID"', "EMP_ID", '"EMP_ID"', "ADMIN_ID", "USERID", "USERNAME", "user", "GIDs:"];
const FILLERS: Record<string, string> = {
    spaces: " ",
    tabs: "\t",
    quotes: '"',
    "single quotes": "'",
    "colon/eq/hash run": ":=#",
    "space+colon": " :",
    "quote+space": '" ',
};

describe("IDENTIFIER_RE adversarial timing (CWE-1333)", () => {
    for (const label of LABELS) {
        for (const [name, filler] of Object.entries(FILLERS)) {
            it(`${label} + ${name} x ${N} + "x" stays under ${BUDGET_MS} ms`, () => {
                const s = label + filler.repeat(Math.ceil(N / filler.length)) + "x";
                const t0 = performance.now();
                scrubString(s);
                const ms = performance.now() - t0;
                expect(ms).toBeLessThan(BUDGET_MS);
            });
        }
    }

    it("GIDs list with long comma/space runs stays linear", () => {
        const s = "GIDs: 12" + " ,".repeat(N) + "x";
        const t0 = performance.now();
        scrubString(s);
        expect(performance.now() - t0).toBeLessThan(BUDGET_MS * 4);
    });

    it("repeated labels each followed by whitespace stay linear", () => {
        const s = ("GID" + " ".repeat(50)).repeat(Math.ceil(N / 53)) + "x";
        const t0 = performance.now();
        scrubString(s);
        expect(performance.now() - t0).toBeLessThan(BUDGET_MS * 4);
    });
});

describe("IDENTIFIER_RE parity with the pre-fix regex", () => {
    const seps = ["", " ", "  ", "\t", ":", ": ", " : ", "=", "#", '"', "'", '":', '":"', '": "', "\":'", '"=', "= ", "# ", " \"", ' "', "::", '""', ": :"];
    const vals = ["1", "12", "123", "30901", "12345678901"];
    const labels = ["GID", "gid", "GIDs", "EMP_ID", "ADMIN_ID", "USERID", "USERNAME", "user", "User", "GIDx", "GID_", "xGID", "users", "GIDs:"];
    const corpus: string[] = [];
    for (const l of labels) for (const sp of seps) for (const v of vals) {
        corpus.push(`${l}${sp}${v}`, `a ${l}${sp}${v}, b`, `{"${l}"${sp}${v}}`);
    }
    corpus.push(
        "GIDs: 12, 34",
        "GIDs: 12 , 34 ,56",
        "GIDs : 1, 22, 33",
        "for user 123",
        "user: 123",
        "user : 123",
        "user :123",
        "users 123",
        "GID 12 and GID=34 and EMP_ID#56",
        "nothing to see 12345",
        "GID \"123\"",
        "GID : \"123\"",
        "GID\t:\t123",
    );

    it("matches and capture groups are identical on a combinatorial benign corpus", () => {
        const snap = (re: RegExp, s: string) =>
            JSON.stringify([...s.matchAll(new RegExp(re.source, re.flags))].map((m) => [m.index, m[0], { ...m.groups }]));
        for (const s of corpus) expect(snap(IDENTIFIER_RE, s), s).toBe(snap(OLD_RE, s));
    });

    it("every documented form is still masked", () => {
        const forms = [
            '{"GID":"123"}', '{"EMP_ID":123}', "GID=123", "GID#123", "GID123", "GID: 123", "GIDs: 12, 34", "user: 123", "for user 123",
            "USERID: 123", "USERNAME=123", "ADMIN_ID 123", '{"ADMIN_ID":"123"}', '{"USERID":"123"}',
        ];
        for (const f of forms) {
            const out = scrubString(f);
            expect(out, f).toMatch(/(emp|usr)_[0-9a-f]{10}/);
        }
        expect(scrubString("GID" + " ".repeat(40) + "12345")).toMatch(/emp_[0-9a-f]{10}/);
    });
});
