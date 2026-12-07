/**
 * designTokens.test.ts — static guards on the motion / radius / spacing tokens
 * in src/assets/styles/index.css (WU-1 of the Apple-style motion plan).
 * Parses the stylesheet text; jsdom does not resolve custom properties.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { OVERLAY_EXIT_MS, POPOVER_EXIT_MS } from "@/assets/styles/pre-set-styles";

const css = readFileSync(path.resolve(process.cwd(), "src/assets/styles/index.css"), "utf8");

/** Body of the first top-level block that starts with `header` (brace-matched). */
function block(header: string, from = 0): string {
    const start = css.indexOf(header, from);
    if (start < 0) throw new Error(`block not found: ${header}`);
    let depth = 0;
    for (let i = css.indexOf("{", start); i < css.length; i++) {
        if (css[i] === "{") depth++;
        else if (css[i] === "}" && --depth === 0) return css.slice(css.indexOf("{", start) + 1, i);
    }
    throw new Error(`unterminated block: ${header}`);
}

function decl(body: string, name: string): string {
    const m = new RegExp(`${name}:\\s*([^;]+);`).exec(body);
    if (!m?.[1]) throw new Error(`declaration not found: ${name}`);
    return m[1].trim();
}

const theme = block("@theme {");
const root = block(":root {", css.lastIndexOf(":root {", css.indexOf("--ease-standard:")));

describe("radius tokens", () => {
    it.each([
        ["--radius-micro", "6px"],
        ["--radius-control", "10px"],
        ["--radius-control-lg", "12px"],
        ["--radius-surface", "16px"],
        ["--radius-overlay", "24px"],
        ["--radius-pill", "9999px"],
    ])("%s = %s", (name, value) => {
        expect(decl(theme, name)).toBe(value);
    });

    it("keeps concentric steps: micro = control - 4, control-lg = surface - 4", () => {
        const px = (n: string): number => parseInt(decl(theme, n), 10);
        expect(px("--radius-micro")).toBe(px("--radius-control") - 4);
        expect(px("--radius-control-lg")).toBe(px("--radius-surface") - 4);
    });
});

describe("spacing tokens", () => {
    it("defines hairline and touch", () => {
        expect(decl(theme, "--spacing-hairline")).toBe("1px");
        expect(decl(theme, "--spacing-touch")).toBe("44px");
    });

    it.each(["inset", "stack"])("%s scale is 4/8/16/24/32", (kind) => {
        const got = ["xs", "sm", "md", "lg", "xl"].map((k) => decl(theme, `--spacing-${kind}-${k}`));
        expect(got).toEqual(["4px", "8px", "16px", "24px", "32px"]);
    });

    it("inline scale is 4/8/12/16", () => {
        const got = ["xs", "sm", "md", "lg"].map((k) => decl(theme, `--spacing-inline-${k}`));
        expect(got).toEqual(["4px", "8px", "12px", "16px"]);
    });

    it("never overrides the numeric spacing scale", () => {
        expect(theme).not.toMatch(/--spacing:\s/);
        expect(theme).not.toMatch(/--spacing-\d/);
    });
});

describe("easing tokens", () => {
    it("--ease-smooth has a cubic-bezier fallback in :root", () => {
        expect(decl(root, "--ease-smooth")).toMatch(/^cubic-bezier\(/);
    });

    it.each(["--ease-spring", "--ease-spring-soft", "--ease-spring-hard", "--ease-bounce", "--ease-bounce-out", "--ease-overshoot"])("%s aliases --ease-smooth (no overshoot)", (name) => {
        expect(decl(root, name)).toBe("var(--ease-smooth)");
    });

    it("keeps --ease-snap as its own curve", () => {
        expect(decl(root, "--ease-snap")).toBe("cubic-bezier(0.2, 0, 0, 1)");
    });

    it("no cubic-bezier control point leaves 0..1 on the y axis in any easing token", () => {
        for (const m of root.matchAll(/--ease-[\w-]+:\s*cubic-bezier\(([^)]+)\)/g)) {
            const ys = (m[1] ?? "").split(",").map((n) => parseFloat(n));
            expect(Math.min(ys[1] ?? 0, ys[3] ?? 0)).toBeGreaterThanOrEqual(0);
            expect(Math.max(ys[1] ?? 0, ys[3] ?? 0)).toBeLessThanOrEqual(1);
        }
    });

    it("wraps the linear() spring in @supports and its samples are monotonic and <= 1", () => {
        const sup = block("@supports (transition-timing-function: linear(0, 1))");
        const lin = /--ease-smooth:\s*linear\(([^)]+)\)/.exec(sup);
        expect(lin).not.toBeNull();
        const samples = (lin?.[1] ?? "").split(",").map((part) => parseFloat(part.trim().split(/\s+/)[0] ?? "NaN"));
        expect(samples.length).toBeGreaterThan(8);
        expect(samples[0]).toBe(0);
        expect(samples[samples.length - 1]).toBe(1);
        for (const [i, v] of samples.entries()) {
            expect(Number.isFinite(v)).toBe(true);
            expect(v).toBeLessThanOrEqual(1);
            if (i > 0) expect(v).toBeGreaterThanOrEqual(samples[i - 1] ?? 0);
        }
    });
});

describe("duration tokens", () => {
    it("exit durations are ~70% of their entrance", () => {
        expect(decl(root, "--duration-exit-fast")).toBe("100ms");
        expect(decl(root, "--duration-exit")).toBe("175ms");
        expect(decl(root, "--duration-exit-moderate")).toBe("250ms");
    });

    it("JS exit constants mirror the CSS tokens", () => {
        expect(`${OVERLAY_EXIT_MS}ms`).toBe(decl(root, "--duration-exit-moderate"));
        expect(`${POPOVER_EXIT_MS}ms`).toBe(decl(root, "--duration-exit"));
    });
});
