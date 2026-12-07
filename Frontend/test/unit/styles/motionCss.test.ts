/**
 * motionCss.test.ts — static guards on keyframes / animation classes /
 * transition lists in src/assets/styles/index.css (WU-2 of the Apple-style
 * motion plan). Text-level: jsdom does not run CSS animations.
 */
import { describe, expect, it } from "vitest";

import { ANIM_DELAY_250, ANIMATE_DIALOG_IN, ANIMATE_DIALOG_OUT, ANIMATE_PING_LOADER, staggerDelay, staggerDelayDense } from "@/assets/styles/pre-set-styles";

import { block, css, rule } from "./cssSource";

const keyframes = (name: string): string => block(`@keyframes ${name}`);
const anim = (cls: string): string => {
    const m = /animation:\s*([^;]+);/.exec(rule(cls));
    if (!m?.[1]) throw new Error(`no animation on ${cls}`);
    return m[1];
};

describe("keyframes: no overshoot", () => {
    it.each(["scale-spring", "bounce-in", "dialog-in", "dialog-out", "scale-in", "scale-out"])("%s never scales above 1", (name) => {
        for (const m of keyframes(name).matchAll(/scale\(([\d.]+)\)/g)) expect(parseFloat(m[1] ?? "2")).toBeLessThanOrEqual(1);
    });

    it("scale-spring and bounce-in have only a start and an end frame", () => {
        for (const name of ["scale-spring", "bounce-in"]) {
            const body = keyframes(name);
            expect(body.match(/\d+%/g)).toEqual(["0%", "100%"]);
        }
    });

    it("scale-out ends at 0.96", () => {
        expect(keyframes("scale-out")).toContain("scale(0.96)");
    });

    it("toast-out only slides + fades (react-toastify collapses the height)", () => {
        const body = keyframes("toast-out");
        expect(body).toContain("translateX(110%)");
        expect(body).not.toMatch(/max-height|padding|margin/);
    });

    it("shake-color keeps the danger colour but never moves", () => {
        const body = keyframes("shake-color");
        expect(body).toContain("rgb(239 68 68)");
        expect(body).not.toMatch(/transform|translate/);
    });

    it("attention-still holds opacity only", () => {
        const body = keyframes("attention-still");
        expect(body).toMatch(/opacity:\s*1/);
        expect(body).not.toMatch(/transform|translate/);
    });
});

describe("animation classes", () => {
    it("exits use the exit duration tokens and accelerate", () => {
        expect(anim(".animate-scale-out")).toContain("var(--duration-exit)");
        expect(anim(".animate-dialog-out")).toContain("var(--duration-exit-moderate)");
        expect(anim(".animate-dialog-out")).toContain("var(--ease-accelerate)");
        expect(anim(".animate-toast-out")).toContain("var(--duration-exit-moderate)");
    });

    it("dialog-in uses the moderate duration and --ease-smooth", () => {
        expect(anim(".animate-dialog-in")).toBe("dialog-in var(--duration-moderate) var(--ease-smooth) both");
    });

    it("bounce-in settles in --duration-moderate with --ease-smooth", () => {
        expect(anim(".animate-bounce-in")).toBe("bounce-in var(--duration-moderate) var(--ease-smooth) both");
    });

    it.each(["up", "down", "left", "right"])("fade-in-%s uses a token duration, not 0.6s", (d) => {
        expect(anim(`.animate-fade-in-${d}`)).toContain("var(--duration-moderate)");
    });

    it("ripple uses a token duration", () => {
        expect(anim(".ripple")).not.toContain("0.6s");
    });

    it.each([
        [".animate-float", "1"],
        [".animate-float-sm", "2"],
        [".animate-float-lg", "1"],
        [".animate-bounce-slow", "2"],
        [".animate-heartbeat", "3"],
        [".animate-pulse-scale", "3"],
        [".animate-ping", "5"],
        [".animate-gradient", "1"],
        [".after\\:animate-gradient::after", "1"],
        [".fab-hint::after", "2"],
    ])("decorative loop %s stops after %s iterations", (cls, n) => {
        const v = anim(cls);
        expect(v).not.toContain("infinite");
        expect(v.trim().endsWith(` ${n}`)).toBe(true);
    });

    it("always-on ai-ring caps at two laps", () => {
        expect(rule(".ai-ring-active::before")).toContain("animation-iteration-count: 2");
        expect(rule(".ai-ring-active::after")).toContain("animation-iteration-count: 2");
    });

    it("loaders keep looping", () => {
        expect(anim(".animate-ping-loader")).toContain("infinite");
        for (const cls of [".animate-spin", ".animate-spin-slow", ".animate-spin-reverse", ".animate-pulse", ".animate-shimmer", ".spinner"]) {
            expect(anim(cls), cls).toContain("infinite");
        }
    });
});

describe("transition lists cover the separate transform properties (P12)", () => {
    // Every `transition:` value that lists `transform` must also list translate, scale and rotate.
    it("no transition lists transform without translate + scale + rotate", () => {
        const bad: string[] = [];
        for (const m of css.matchAll(/transition:\s*([^;]+);/g)) {
            const v = m[1] ?? "";
            if (!/(^|[\s,])transform\s/.test(v)) continue;
            for (const prop of ["translate", "scale", "rotate"]) if (!new RegExp(`(^|[\\s,])${prop}\\s`).test(v)) bad.push(`${prop} missing in: ${v.replace(/\s+/g, " ").slice(0, 80)}`);
        }
        expect(bad).toEqual([]);
    });

    it("transition-button animates scale fast with --ease-smooth", () => {
        expect(rule(".transition-button")).toContain("scale var(--duration-fast) var(--ease-smooth)");
    });
});

describe("hover / press", () => {
    it("hover-press no longer grows on hover and presses to 0.98", () => {
        expect(css).not.toMatch(/\.hover-press:hover/);
        expect(rule(".hover-press:active")).toContain("scale(0.98)");
    });

    it("hover-lift-lg lifts 3px", () => {
        expect(rule(".hover-lift-lg:hover")).toContain("translateY(-3px)");
    });
});

describe("skeleton radius (P6)", () => {
    it("border-radius sits in @layer components so rounded-* utilities win", () => {
        const layer = block("@layer components");
        expect(layer).toMatch(/\.skeleton\s*\{[^}]*border-radius:\s*var\(--radius-micro\)/);
        expect(rule(".skeleton")).not.toContain("border-radius");
    });
});

describe("hit-area utility", () => {
    it("is a @utility, scoped to coarse pointers, 44 px minimum, centred", () => {
        const body = block("@utility hit-area");
        expect(body).toContain("@media (pointer: coarse)");
        expect(body).toContain("max(100%, var(--spacing-touch))");
        expect(body).toContain("translate: -50% -50%");
    });
});

describe("misc tokens", () => {
    it("delay-250 exists", () => {
        expect(rule(".delay-250")).toContain("250ms");
    });

    it("toastify radius follows the surface token", () => {
        expect(css).toContain("--toastify-toast-bd-radius: var(--radius-surface)");
    });

    it("never writes a raw cubic-bezier overshoot into a component rule", () => {
        const idx = css.indexOf("ANIMATIONS");
        expect(css.slice(idx)).not.toMatch(/cubic-bezier\([^)]*(1\.[1-9]|-0\.[1-9])/);
    });
});

describe("pre-set-styles exports", () => {
    it("exposes the new class names", () => {
        expect(ANIMATE_DIALOG_IN).toBe("animate-dialog-in");
        expect(ANIMATE_DIALOG_OUT).toBe("animate-dialog-out");
        expect(ANIMATE_PING_LOADER).toBe("animate-ping-loader");
        expect(ANIM_DELAY_250).toBe("delay-250");
    });

    it("staggerDelay steps by 50 ms and caps at 300 ms", () => {
        expect([0, 1, 2, 3, 4, 5, 6, 99].map(staggerDelay)).toEqual(["delay-0", "delay-50", "delay-100", "delay-150", "delay-200", "delay-250", "delay-300", "delay-300"]);
        expect(staggerDelayDense(2)).toBe("delay-75");
    });
});
