/**
 * reducedMotionCss.test.ts — guards the single global prefers-reduced-motion
 * block at the very end of src/assets/styles/index.css (WU-3).
 *
 * The runtime contract these tests protect: lifecycle animations must still
 * FIRE `animationend` under reduced motion (react-toastify, usePresence and
 * onAnimationEnd handlers wait for it), so they swap animation-name instead of
 * being set to `none`.
 */
import { describe, expect, it } from "vitest";

import { css } from "./cssSource";

const HEADER = "@media (prefers-reduced-motion: reduce) {";
const start = css.indexOf(HEADER);

/** Brace-matched end index (exclusive) of the block opening at `start`. */
function endOf(from: number): number {
    let depth = 0;
    for (let i = css.indexOf("{", from); i < css.length; i++) {
        if (css[i] === "{") depth++;
        else if (css[i] === "}" && --depth === 0) return i + 1;
    }
    throw new Error("unterminated block");
}

const end = endOf(start);
const body = css.slice(css.indexOf("{", start) + 1, end - 1);

/** `selectors { decls }` pairs inside the reduced-motion block. */
const rules = [...body.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selectors: (m[1] ?? "").replace(/\/\*[\s\S]*?\*\//g, "").split(",").map((x) => x.trim()).filter(Boolean), decls: m[2] ?? "" }));
const selectorsWith = (re: RegExp): string[] => rules.filter((r) => re.test(r.decls)).flatMap((r) => r.selectors);

describe("reduced-motion block placement", () => {
    it("is the only prefers-reduced-motion at-rule in the stylesheet", () => {
        const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
        expect(code.match(/@media\s*\(prefers-reduced-motion/g)).toHaveLength(1);
    });

    it("is the last thing in the file (nothing after it can override it)", () => {
        expect(css.slice(end).trim()).toBe("");
    });

    it("is unlayered: no @layer block encloses it", () => {
        let depth = 0;
        const layerOpen: number[] = [];
        for (const m of css.matchAll(/@layer\s+[\w, -]*\{|[{}]/g)) {
            if (m.index >= start) break;
            if (m[0] === "}") {
                depth--;
                while (layerOpen.length && (layerOpen[layerOpen.length - 1] ?? 0) >= depth) layerOpen.pop();
            } else {
                if (m[0].startsWith("@layer")) layerOpen.push(depth);
                depth++;
            }
        }
        expect(layerOpen).toEqual([]);
        expect(depth).toBe(0);
    });
});

describe("lifecycle classes keep firing animationend", () => {
    const lifecycle = [".animate-toast-in-right", ".animate-toast-in-left", ".animate-toast-in-up", ".animate-toast-out", ".animate-dialog-in", ".animate-dialog-out", ".animate-scale-out", ".animate-page-exit", ".animate-page-enter", ".animate-fade-out", ".animate-shake", ".animate-shake-h", ".animate-wobble", ".animate-headshake", ".animate-scale-in", ".animate-fade-in"];

    it("none of them is set to `animation: none` or `animation-name: none`", () => {
        const killed = [...selectorsWith(/animation\s*:\s*none/), ...selectorsWith(/animation-name\s*:\s*none/)];
        for (const cls of lifecycle) expect(killed, cls).not.toContain(cls);
    });

    it("entrances swap to fade-in, exits to fade-out", () => {
        const toFadeIn = rules.filter((r) => /animation-name:\s*fade-in;/.test(r.decls)).flatMap((r) => r.selectors);
        const toFadeOut = rules.filter((r) => /animation-name:\s*fade-out;/.test(r.decls)).flatMap((r) => r.selectors);
        for (const c of [".animate-toast-in-right", ".animate-toast-in-left", ".animate-toast-in-up", ".animate-dialog-in", ".animate-page-enter", ".animate-bounce-in", ".animate-scale-spring", ".animate-slide-up", ".animate-fade-in-up", "[data-row-enter]"]) expect(toFadeIn, c).toContain(c);
        for (const c of [".animate-toast-out", ".animate-dialog-out", ".animate-scale-out", ".animate-page-exit"]) expect(toFadeOut, c).toContain(c);
    });

    it("keeps a non-zero duration on the swapped animations so animationend still fires", () => {
        for (const r of rules.filter((x) => /animation-name:\s*fade-(in|out)/.test(x.decls))) expect(r.decls).toMatch(/animation-duration:\s*var\(--duration-(fast|exit-fast)\)/);
    });

    it("validation shake is colour-only and the other attention seekers hold still", () => {
        expect(rules.find((r) => r.selectors.includes(".animate-shake"))?.decls).toContain("animation-name: shake-color");
        const still = rules.find((r) => r.selectors.includes(".animate-wobble"));
        expect(still?.selectors).toEqual(expect.arrayContaining([".animate-shake-h", ".animate-wobble", ".animate-headshake"]));
        expect(still?.decls).toContain("animation-name: attention-still");
    });

    it("every swap target is a real keyframe", () => {
        for (const name of ["fade-in", "fade-out", "shake-color", "attention-still"]) expect(css).toContain(`@keyframes ${name} {`);
    });
});

describe("every one-shot / finite animation class is covered", () => {
    const covered = new Set(rules.flatMap((r) => r.selectors));
    const top = css.slice(0, start);

    it("each finite `.animate-*` class (outside the block) appears in the reduced-motion block", () => {
        const missing: string[] = [];
        for (const m of top.matchAll(/^(\.animate-[\w-]+)\s*\{([^}]*)\}/gm)) {
            const cls = m[1] ?? "";
            const decl = /animation:\s*([^;]+);/.exec(m[2] ?? "")?.[1] ?? "";
            if (decl.includes("infinite")) continue;
            if (!covered.has(cls)) missing.push(cls);
        }
        expect(missing).toEqual([]);
    });

    it("loaders keep running: they are not in the stop list", () => {
        const stopped = selectorsWith(/animation\s*:\s*none/);
        for (const keep of [".animate-spin", ".animate-spin-slow", ".animate-spin-reverse", ".animate-pulse", ".animate-ping-loader", ".spinner", ".loader-dots span", ".loader-bars span"]) expect(stopped, keep).not.toContain(keep);
    });

    it("decorative loops are stopped", () => {
        const stopped = selectorsWith(/animation\s*:\s*none/);
        for (const c of [".animate-float", ".animate-float-sm", ".animate-float-lg", ".animate-bounce-slow", ".animate-heartbeat", ".animate-pulse-scale", ".animate-ping", ".animate-gradient", ".animate-shimmer", ".skeleton", ".fab-hint::after"]) expect(stopped, c).toContain(c);
        expect(selectorsWith(/display\s*:\s*none/)).toContain(".ripple");
    });
});

describe("hover / press / transition handling", () => {
    it("removes hover and press transforms", () => {
        const off = selectorsWith(/transform\s*:\s*none/);
        for (const c of [".hover-lift:hover", ".hover-lift:active", ".hover-lift-sm:hover", ".hover-lift-lg:hover", ".hover-press:active", ".scale-hover:hover", ".scale-hover:active", ".card-tilt"]) expect(off, c).toContain(c);
        expect(selectorsWith(/(^|[\s;])scale\s*:\s*none/)).toEqual(expect.arrayContaining(['[class*="hover:scale-"]:hover', '[class*="active:scale-"]:active']));
        expect(selectorsWith(/(^|[\s;])rotate\s*:\s*none/)).toContain('[class*="hover:rotate-"]:hover');
    });

    it("never resets `translate` (it would break -translate-x-1/2 centring)", () => {
        expect(body).not.toMatch(/(^|[\s;])translate\s*:\s*none/);
    });

    it("transition classes keep only non-movement properties", () => {
        const r = rules.find((x) => /transition-property/.test(x.decls));
        expect(r?.decls).toContain("transition-property: opacity, color, background-color, border-color, box-shadow");
        for (const c of [".transition-smooth", ".transition-spring", ".transition-bounce", ".transition-snap", ".transition-lazy", ".transition-transform-spring", ".transition-scale-spring", ".transition-button", ".transition-overlay", ".hover-lift", ".hover-press", ".scale-hover", ".fab-icon-box", ".fab-label"]) expect(r?.selectors, c).toContain(c);
    });

    it("server-lock dimming has no transition under reduced motion", () => {
        expect(rules.find((x) => x.selectors.includes("html[data-server-locked] :where([data-server-inert])"))?.decls).toMatch(/transition:\s*none/);
    });
});
