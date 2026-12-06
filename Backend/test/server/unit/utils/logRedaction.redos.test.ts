/**
 * A1 (CWE-1333): the e-mail branch of IDENTIFIER_RE must be linear and must
 * leave output unchanged for every address the old regex masked.
 */
import { IDENTIFIER_RE, maskEmail, scrubString } from "../../../../src/utils/logRedaction";

/** Frozen copy of the e-mail branch as it was BEFORE the fix (the oracle). */
const OLD_EMAIL_SOURCE = String.raw`(?<email>[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,})`;
const OLD_EMAIL_RE = new RegExp(OLD_EMAIL_SOURCE, "giu");

/** New implementation under test: scrubString masks; mark equivalent via the masked text. */
const maskedNew = (s: string) => scrubString(s);
const maskedOld = (s: string) => {
    // original single-pass behaviour: identifier labels first (via the current identifier regex), e-mails via the frozen oracle
    const ids = new RegExp(IDENTIFIER_RE.source, IDENTIFIER_RE.flags);
    return s.replace(new RegExp(`${ids.source}|${OLD_EMAIL_SOURCE}`, "giu"), (m, ...rest: unknown[]) => {
        const groups = rest[rest.length - 1] as Record<string, string | undefined>; // cast: named-group object is always last
        return groups.email !== undefined ? maskEmail(m) : scrubString(m);
    });
};

const CORPUS = [
    "user john.doe@example.com logged in",
    "GID: 123456 EMP_ID=7788 USERID 4455 user: 99",
    "GIDs: 11, 22, 33 contact a.b-c+d@sub.example.org now",
    "x@y.zz and über.name@exämple.de",
    "Peña@exämple.de wrote",
    "plain text with no identifiers at all",
    "foo.bar@baz.com,qux@quux.io",
    "a@b.cd",
    "@@@ a@@b.com c@d@e.com",
    "trailing dot name.@example.com",
    "[BODY @ email=a@b.co, other=x]",
    "user+tag@mail.example.co.uk;next",
    "no-tld@host and host@x.y",
    "a".repeat(100) + "@example.com tail",
];

describe("IDENTIFIER_RE e-mail branch", () => {
    it("IDENTIFIER_RE no longer carries an e-mail branch (a linear scanner does the masking)", () => {
        expect(IDENTIFIER_RE.source).not.toContain("email");
        expect(IDENTIFIER_RE.source).not.toContain("@");
    });

    it("produces output identical to the old regex on the corpus", () => {
        for (const s of CORPUS) {
            expect(maskedNew(s)).toBe(maskedOld(s));
        }
    });

    it("masks a local part longer than 64 characters (no leak of a malformed address)", () => {
        const long = "a".repeat(100);
        const out = scrubString(`contact ${long}@example.com now`);
        expect(out).not.toContain(long);
        // masked exactly like an ordinary address: first character kept, rest starred
        expect(out).toMatch(/a\*+@example\.com/);
    });

    it("masks ordinary addresses end to end", () => {
        const out = scrubString("user john.doe@example.com logged in");
        expect(out).not.toContain("john.doe@example.com");
    });

    it("completes on ReDoS-shaped inputs", () => {
        const inputs = [
            "a".repeat(200_000),
            "a.".repeat(100_000),
            "a@".repeat(100_000),
            "a@" + "b.".repeat(100_000),
            "x@" + "a".repeat(100_000) + ".",
            "-".repeat(100_000) + "@",
        ];
        for (const s of inputs) {
            const t = performance.now();
            scrubString(s);
            expect(performance.now() - t).toBeLessThan(2000);
        }
    });
});
