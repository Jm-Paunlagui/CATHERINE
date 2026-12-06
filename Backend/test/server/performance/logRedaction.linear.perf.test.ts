/**
 * A1 - scrubString is linear in the length of an alphanumeric run, and so is
 * the request-log path that feeds it. Frozen old regex is the output oracle.
 */
import express from "express";
import supertest from "supertest";
import { promises as fsp } from "fs";
import { scrubString, IDENTIFIER_RE } from "../../../src/utils/logRedaction";
import { defaultTraceability } from "../../../src/middleware/traceability/TraceabilityMiddleware";
import { logger } from "../../../src/utils/logger";

function medianMs(fn: () => void, reps = 5): number {
    const t: number[] = [];
    for (let i = 0; i < reps; i++) {
        const s = performance.now();
        fn();
        t.push(performance.now() - s);
    }
    t.sort((a, b) => a - b);
    return t[Math.floor(reps / 2)];
}

/** Frozen ORIGINAL identifier regex incl. the unbounded e-mail branch (the oracle). */
const OLD_RE = new RegExp(
    IDENTIFIER_RE.source + String.raw`|(?<email>[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,})`,
    IDENTIFIER_RE.flags,
);

describe("scrubString scaling", () => {
    const sizes = [4000, 8000, 16000];

    it("16k / 4k stays under 8x on a single alphanumeric run (quadratic would be ~16x)", () => {
        scrubString(`[POST @ /x] [BODY @ note=${"a".repeat(2000)}]`); // warm-up
        const t = sizes.map((n) => medianMs(() => scrubString(`[POST @ /api/v1/x] [BODY @ note=${"a".repeat(n)}]`)));
        expect(t[2] / Math.max(t[0], 0.01)).toBeLessThan(8);
    });

    it("a single 16k run costs within a small factor of 16k of spaced text", () => {
        const run = medianMs(() => scrubString(`note=${"a".repeat(16000)}`));
        const spaced = medianMs(() => scrubString(`note=${"a b ".repeat(4000)}`));
        expect(run).toBeLessThan(10 * Math.max(spaced, 0.05) + 5);
    });

    it("the frozen old regex really is the worse one (oracle sanity)", () => {
        const s = `note=${"a".repeat(16000)}`;
        const oldMs = medianMs(() => s.replace(new RegExp(OLD_RE.source, OLD_RE.flags), "x"), 3);
        const newMs = medianMs(() => scrubString(s), 3);
        expect(oldMs).toBeGreaterThan(newMs);
    });

    it("output equals the old regex on the corpus (incl. Unicode, GIDs, USERID, lists)", () => {
        const corpus = [
            "user john.doe@example.com logged in",
            "GID: 123456 EMP_ID=7788 USERID 4455 user: 99",
            "GIDs: 11, 22, 33 contact a.b-c+d@sub.example.org now",
            "x@y.zz and über.name@exämple.de",
            "Peña@exämple.de",
            "foo.bar@baz.com,qux@quux.io",
        ];
        for (const s of corpus) {
            // old regex finds each match; scrubString of that piece is the old replacement
            const o = s.replace(new RegExp(OLD_RE.source, OLD_RE.flags), (m) => scrubString(m));
            expect(scrubString(s)).toBe(o);
        }
    });

    it("a local part over 64 characters is masked (pins the unbounded local part)", () => {
        const out = scrubString(`${"a".repeat(80)}@example.com`);
        expect(out).not.toContain("a".repeat(80));
    });
});

describe("request logging path", () => {
    const L = logger as unknown as { currentLevel: number };
    const saved = L.currentLevel;
    beforeAll(() => {
        vi.spyOn(fsp, "appendFile").mockResolvedValue(undefined);
        vi.spyOn(fsp, "mkdir").mockResolvedValue(undefined);
        vi.spyOn(fsp, "stat").mockResolvedValue({ size: 0 } as unknown as Awaited<ReturnType<typeof fsp.stat>>);
        L.currentLevel = 6;
    });
    afterAll(() => {
        L.currentLevel = saved;
        vi.restoreAllMocks();
    });

    it("POST latency with a 16 KB letter run is not super-linear vs 8 KB", async () => {
        const app = express();
        app.use(defaultTraceability.handle);
        app.use(express.json({ limit: "1mb" }));
        app.use(defaultTraceability.logIncoming);
        app.post("/api/v1/echo", (_req, res) => res.status(200).json({ ok: true }));
        const agent = supertest(app);
        await agent.post("/api/v1/echo").send({ note: "warm" });
        const time = async (n: number) => {
            const t: number[] = [];
            for (let i = 0; i < 5; i++) {
                const s = performance.now();
                await agent.post("/api/v1/echo").send({ note: "a".repeat(n) });
                t.push(performance.now() - s);
            }
            return t.sort((a, b) => a - b)[2];
        };
        const t8 = await time(8000);
        const t16 = await time(16000);
        expect(t16 / Math.max(t8, 0.5)).toBeLessThan(4);
    });
});
