/**
 * D2: the e-mail masker must mask every substring the ORIGINAL regex masked
 * (superset), with no length bound on domain/TLD and no loss of a second
 * address that starts right after a prior match.
 */
import { scrubString, maskEmail } from "../../../../src/utils/logRedaction";

/** Frozen ORIGINAL e-mail branch (pre-A1) used as the oracle. */
const OLD_EMAIL_RE = /(?<email>[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,})/giu;
const oracle = (s: string): string => s.replace(new RegExp(OLD_EMAIL_RE.source, OLD_EMAIL_RE.flags), (m) => maskEmail(m));

function prng(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

describe("e-mail masking is a superset of the original regex", () => {
    it("masks the three D2 repro inputs", () => {
        const long = "x@" + "a".repeat(260) + ".com";
        expect(scrubString(long)).toBe(oracle(long));
        expect(scrubString(long)).not.toContain("x@");
        expect(scrubString(long).startsWith("x*@")).toBe(true);

        const chained = "a@b.cc1x@y.zz";
        expect(scrubString(chained)).toBe(oracle(chained));
        expect(scrubString(chained)).toBe("a*@b.cc1*@y.zz");

        const longTld = "foo@bar." + "q".repeat(30) + "1z@q.com";
        expect(scrubString(longTld)).toBe(oracle(longTld));
        expect(scrubString(longTld)).not.toContain("1z@q.com");
    });

    it("equals the oracle on a fixed adversarial corpus", () => {
        const corpus = [
            "a@@b.com", "c@d@e.com", "@", "@@", "a@", "@b.com", "a@b", "a@b.c", "a@.com", "a@b..com",
            "a@b.com.", "a@b.c.d.ee", "a@b.cc-dd", "a@b-.cc", "x@y.zz,w@v.uu", "name@host.com1@z.org",
            "über.name@exämple.de", "𝒜@b.cc", "a@𝒜.cc", "a@b.𝒜𝒜", "+@a.bb", "-a@b.cc", "a%b_c@d.ee",
            "no at sign here", "[BODY @ email=a@b.co, other=x]", "a@b.c1d.ee", "a@b.cc.d", "a@b.c.dd.e",
        ];
        for (const s of corpus) expect(scrubString(s)).toBe(oracle(s));
    });

    it("equals the oracle on 4000 seeded random strings", () => {
        const alphabet = ["a", "b", "Z", "1", "9", ".", "-", "_", "@", "@", "+", "%", " ", ",", "é", "𝒜", "ß"];
        const rnd = prng(20261206);
        for (let i = 0; i < 4000; i++) {
            const len = 1 + Math.floor(rnd() * 40);
            let s = "";
            for (let j = 0; j < len; j++) s += alphabet[Math.floor(rnd() * alphabet.length)];
            expect(scrubString(s), JSON.stringify(s)).toBe(oracle(s));
        }
    });

    it("stays linear on adversarial runs (ratio only)", () => {
        const time = (s: string) => {
            const r: number[] = [];
            for (let i = 0; i < 5; i++) {
                const t = performance.now();
                scrubString(s);
                r.push(performance.now() - t);
            }
            return r.sort((x, y) => x - y)[2];
        };
        const shapes: Array<(n: number) => string> = [
            (n) => "a@".repeat(n),
            (n) => "a@b.".repeat(n),
            (n) => "x@" + "a.".repeat(n),
            (n) => "x@" + "a".repeat(n) + ".",
            (n) => "a.b@".repeat(n) + "c",
            (n) => "-".repeat(n) + "@",
        ];
        for (const shape of shapes) {
            time(shape(2000));
            const small = Math.max(time(shape(8000)), 0.05);
            const big = time(shape(64000));
            expect(big / small).toBeLessThan(24);
        }
    });
});
