/**
 * decorativeLoopCap.test.ts — WCAG 2.2.2 loop cap for inline animation strings (Batch D).
 *
 * Decorative loops (error-page art, coming-soon scaffold) carry a finite iteration count so they stop
 * after ~5 s. Only loaders and progress / typing indicators may stay `infinite`; each one is listed
 * here with the line text it matches and why. A new `infinite` anywhere in the scanned source fails
 * this test, and so does an allowlist entry that no longer matches (keeps the list honest).
 */
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { DECOR_LOOP_CAP_S, loopCount, loopDur } from "@/views/errors/art/shared";

const SRC = path.resolve(process.cwd(), "src");
const SCANNED_DIRS = ["views", "components/layout", "components/shared", "features"];

interface Exempt {
    file: string;
    /** Substring of the source line that is allowed to contain `infinite`. */
    line: string;
    reason: string;
}

const LOADER = "loader: conveys an ongoing process";
const EXEMPT: Exempt[] = [
    { file: "components/layout/LoadingScreen.tsx", line: "expandRing 3.5s", reason: `${LOADER} (boot screen radar rings)` },
    { file: "components/layout/LoadingScreen.tsx", line: "rotateSlow 8s", reason: `${LOADER} (boot screen outer ring)` },
    { file: "components/layout/LoadingScreen.tsx", line: "shieldPulse 2.4s", reason: `${LOADER} (boot screen shield pulse)` },
    { file: "components/layout/LoadingScreen.tsx", line: "bounceDot 1.2s", reason: `${LOADER} (boot screen dots)` },
    { file: "views/coming-soon/ComingSoon.tsx", line: "${anim} 1.2s ease-in-out infinite", reason: `${LOADER} (bouncing loading dots)` },
    { file: "views/coming-soon/ComingSoon.tsx", line: '"cs-stripe 0.8s linear infinite"', reason: "progress bar stripes: progress indicator" },
    { file: "views/coming-soon/ComingSoon.tsx", line: '"cs-sweep 2s ease-in-out infinite"', reason: "progress bar shine sweep: progress indicator" },
    { file: "views/coming-soon/ComingSoon.tsx", line: '"cs-cursor 1s step-end infinite"', reason: "terminal typing cursor: typing indicator" },
];

const INFINITE = /(?<![\w-])infinite(?![\w-])/;

function walk(dir: string, out: string[] = []): string[] {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, out);
        else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
    }
    return out;
}

function hits(): { file: string; no: number; text: string }[] {
    const found: { file: string; no: number; text: string }[] = [];
    for (const dir of SCANNED_DIRS) {
        for (const abs of walk(path.join(SRC, dir))) {
            const file = path.relative(SRC, abs).split(path.sep).join("/");
            fs.readFileSync(abs, "utf8")
                .split("\n")
                .forEach((text, i) => {
                    const t = text.trim();
                    if (t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")) return;
                    if (INFINITE.test(text)) found.push({ file, no: i + 1, text });
                });
        }
    }
    return found;
}

describe("decorative loop cap (WCAG 2.2.2)", () => {
    it("allows `infinite` only on allowlisted loaders / progress / typing indicators", () => {
        const stray = hits()
            .filter((h) => !EXEMPT.some((e) => e.file === h.file && h.text.includes(e.line)))
            .map((h) => `${h.file}:${h.no}: ${h.text.trim().slice(0, 120)}`);
        expect(stray).toEqual([]);
    });

    it("has no stale allowlist entries and a reason on each", () => {
        const all = hits();
        for (const e of EXEMPT) {
            expect(e.reason.length).toBeGreaterThan(5);
            expect(
                all.some((h) => h.file === e.file && h.text.includes(e.line)),
                `${e.file} :: ${e.line}`,
            ).toBe(true);
        }
    });

    it("loopDur x loopCount never exceeds the cap for whole-cycle loops", () => {
        for (const p of [0.22, 0.6, 1, 1.5, 2.4, 3, 3.8, 4, 5, 6, 7, 11]) {
            expect(loopDur(p) * loopCount(p)).toBeLessThanOrEqual(DECOR_LOOP_CAP_S + 1e-9);
            expect(loopCount(p)).toBeGreaterThanOrEqual(1);
        }
    });
});

/* ─── Rest pose of capped keyframes ───────────────────────────────────────────────
 * Capped loops end with `forwards`, so the 100% frame is where the element PARKS. A decorative
 * keyframe whose 100% frame is dim/hidden would leave art invisible after the cap. Only explicit
 * exit / fall / one-shot keyframes may end hidden. A keyframe with no 100% / `to` frame rests on the
 * element's own pose, which is always fine.
 */
const ERRORS_SRC = fs.readFileSync(path.join(SRC, "views/errors/ClientErrorResponses.tsx"), "utf8");
const REST_ALLOWLIST = ["err-hexfall", "err-code-fall", "err-page-fall", "err-shoot", "err-zzz"];
/** Below this a parked element reads as dim / hidden. */
const MIN_REST_OPACITY = 0.3;

/** name -> opacity of the 100% / `to` frame (undefined when the keyframe has no such frame or no opacity there). */
function restOpacities(): Map<string, number | undefined> {
    const out = new Map<string, number | undefined>();
    for (const m of ERRORS_SRC.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:\s*[^{}]+\{[^}]*\})+)\s*\}/g)) {
        const [, name = "", frames = ""] = m;
        let rest: number | undefined;
        for (const f of frames.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
            const [, sel = "", decl = ""] = f;
            const selectors = sel.split(",").map((x) => x.trim());
            if (!selectors.includes("100%") && !selectors.includes("to")) continue;
            const op = /opacity\s*:\s*([\d.]+)/.exec(decl);
            if (op?.[1]) rest = Number(op[1]);
        }
        out.set(name, rest);
    }
    return out;
}

describe("capped keyframes rest pose (forwards)", () => {
    const rest = restOpacities();

    it("parses the err-* keyframes", () => {
        expect(rest.size).toBeGreaterThan(30);
        for (const n of ["err-twinkle", "err-laser", "err-pulse-op"]) expect(rest.has(n)).toBe(true);
    });

    it("100% frame is not dim/hidden unless on the exit/fall allowlist", () => {
        const bad = [...rest].filter(([name, op]) => op !== undefined && op < MIN_REST_OPACITY && !REST_ALLOWLIST.includes(name)).map(([name, op]) => `${name} rests at opacity ${op}`);
        expect(bad).toEqual([]);
    });

    it("allowlist entries exist and really end hidden (keeps the list honest)", () => {
        for (const n of REST_ALLOWLIST) {
            expect(rest.has(n), n).toBe(true);
            expect(rest.get(n), n).toBeLessThan(MIN_REST_OPACITY);
        }
    });

    it("twinkle and laser rest on the element's natural pose (no explicit 100% frame)", () => {
        expect(rest.get("err-twinkle")).toBeUndefined();
        expect(rest.get("err-laser")).toBeUndefined();
    });
});
