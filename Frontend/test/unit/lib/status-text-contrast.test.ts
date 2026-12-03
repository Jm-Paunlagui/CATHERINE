import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { PALETTES, applyPaletteVars, computeSurfaceLevelsForContrast, generateCustomColors, getContrastRatio, type PaletteColors } from "@/features/personalize/personalize.palettes";

describe("status text contrast", () => {
    it.each([":root", '[data-theme="dark"]'])("keeps static %s defaults readable", (selector) => {
        const css = readFileSync(path.resolve(process.cwd(), "src/assets/styles/index.css"), "utf8");
        const block = css.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`))?.[1];
        const token = (name: string): string => {
            const value = block?.match(new RegExp(`--${name}:\\s*(#[\\da-fA-F]{6})`))?.[1];
            if (!value) throw new Error(`Missing ${name} in ${selector}`);
            return value;
        };
        const surfaces = [0, 1, 2, 3, 4].map((level) => token(`surface-${level}`));
        for (const status of ["success", "warning", "danger", "info", "neutral"]) {
            const text = token(`status-${status}-text`);
            for (const surface of [token(`status-${status}-bg`), ...surfaces]) {
                expect(getContrastRatio(text, surface), `${status}: ${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
            }
        }
    });

    const palettes = [
        ...PALETTES.filter((palette): palette is typeof palette & { colors: PaletteColors } => palette.colors !== null),
        { id: "custom-green", colors: generateCustomColors("#00ff00") },
    ];

    for (const { id, colors } of palettes) {
        for (const isDark of [false, true]) {
            it(`${id}/${isDark ? "dark" : "light"}: text is readable on status fills and surfaces`, () => {
                const root = document.documentElement;
                const styleBefore = root.style.cssText;
                const chromeFrom = root.getAttribute("data-chrome-from");
                const chromeTo = root.getAttribute("data-chrome-to");
                const failures: string[] = [];

                try {
                    expect(applyPaletteVars(colors, isDark, id), `${id}: palette must apply`).toBe(true);
                    const surfaces = computeSurfaceLevelsForContrast(colors, isDark, id);
                    for (const status of ["success", "warning", "danger", "info", "neutral"]) {
                        const text = root.style.getPropertyValue(`--status-${status}-text`);
                        const background = root.style.getPropertyValue(`--status-${status}-bg`);
                        for (const surface of [background, ...surfaces]) {
                            const ratio = getContrastRatio(text, surface);
                            if (!Number.isFinite(ratio) || ratio < 4.5) failures.push(`${status}: ${text} on ${surface} = ${ratio}`);
                        }
                    }
                    expect(failures, failures.join("\n")).toEqual([]);
                } finally {
                    root.style.cssText = styleBefore;
                    if (chromeFrom === null) root.removeAttribute("data-chrome-from");
                    else root.setAttribute("data-chrome-from", chromeFrom);
                    if (chromeTo === null) root.removeAttribute("data-chrome-to");
                    else root.setAttribute("data-chrome-to", chromeTo);
                }
            });
        }
    }
});
