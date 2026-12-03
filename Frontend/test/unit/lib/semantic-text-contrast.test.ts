/**
 * Semantic text contrast contract: quantized common and grade-specific
 * foregrounds against every actual palette surface and every semantic fill.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

import { PALETTES, computeSemanticForegrounds, computeSurfaceLevelsForContrast, generateCustomColors, getContrastRatio, type PaletteColors, type SemanticTextFamily, type SemanticTextShade } from "@/features/personalize/personalize.palettes";

const TARGET = 4.6;
const ALPHAS = [0.05, 0.1, 0.15, 0.2] as const;
const SHADES: readonly SemanticTextShade[] = ["300", "400", "500", "600"];
const FAMILIES: readonly SemanticTextFamily[] = ["success", "warn", "danger"];
const FILL_HEX: Record<SemanticTextFamily, Record<SemanticTextShade, string>> = {
    success: { "300": "#56d38a", "400": "#32cb70", "500": "#2aad5f", "600": "#228e4e" },
    warn: { "300": "#ffdd33", "400": "#ffd600", "500": "#d9b600", "600": "#b39600" },
    danger: { "300": "#e27a82", "400": "#d82822", "500": "#b82220", "600": "#981c1a" },
};
const STARTS: Record<SemanticTextFamily, { common: { light: string; dark: string }; graded: Record<SemanticTextShade, string> }> = {
    success: {
        common: { light: "#12512d", dark: "#56d38a" },
        graded: FILL_HEX.success,
    },
    warn: {
        common: { light: "#665600", dark: "#ffdd33" },
        graded: FILL_HEX.warn,
    },
    danger: {
        common: { light: "#781615", dark: "#eaabb6" },
        graded: FILL_HEX.danger,
    },
};
const PALETTE_LIST = PALETTES.filter((palette): palette is typeof palette & { colors: PaletteColors } => palette.colors !== null);
const CSS = readFileSync(path.resolve(process.cwd(), "src/assets/styles/index.css"), "utf8");

function composite(background: string, foreground: string, alpha: number): string {
    const channel = (hex: string, index: number): number => parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
    return `#${[0, 1, 2]
        .map((index) =>
            Math.round(channel(background, index) + (channel(foreground, index) - channel(background, index)) * alpha)
                .toString(16)
                .padStart(2, "0"),
        )
        .join("")}`;
}

function channel(value: number): number {
    const srgb = value / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function oklab(hex: string): [number, number, number] {
    const rgb = [0, 1, 2].map((index) => parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16)).map(channel);
    const r = rgb[0]!;
    const g = rgb[1]!;
    const b = rgb[2]!;
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

function deltaEOK(a: string, b: string): number {
    const x = oklab(a);
    const y = oklab(b);
    return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

function cssDefault(selector: ":root" | '[data-theme="dark"]', token: string): string {
    const block = CSS.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`))?.[1];
    const value = block?.match(new RegExp(`--${token}:\\s*(#[\\da-fA-F]{6})`))?.[1];
    if (!value) throw new Error(`Missing ${token} default in ${selector}`);
    return value.toLowerCase();
}

function assertPaletteMatrix(colors: PaletteColors, paletteId: string, isDark: boolean): void {
    const theme = isDark ? "dark" : "light";
    const context = `${paletteId}/${theme}`;
    const surfaces = computeSurfaceLevelsForContrast(colors, isDark, paletteId);
    let solved: ReturnType<typeof computeSemanticForegrounds>;
    try {
        solved = computeSemanticForegrounds(colors, isDark, paletteId);
    } catch (error) {
        const family = error instanceof Error ? error.message.match(/No ordered (\w+) grade palette/)?.[1] : undefined;
        const fillMatrix = FAMILIES.flatMap((fillFamily) => SHADES.flatMap((shade) => ALPHAS.map((alpha) => `${fillFamily}-${shade}@${alpha}`))).join(",");
        throw new Error(`${context}/solver infeasible family=${family ?? "common-or-grade"} grades=300>400>500>600 ` + `surfaces=${surfaces.join(",")} fills/alpha=${fillMatrix}; no quantized foreground/color/ratio emitted. ` + `${error instanceof Error ? error.message : String(error)}`);
    }
    const failures: string[] = [];
    if (JSON.stringify(solved) !== JSON.stringify(computeSemanticForegrounds(colors, isDark, paletteId))) {
        failures.push(`${context}/solver mapping is nondeterministic`);
    }

    for (const family of FAMILIES) {
        const common = solved.common[family];
        if (!/^#[\da-f]{6}$/i.test(common)) failures.push(`${context}/${family}/common fg=${common} is not quantized hex`);
        for (const surface of surfaces) {
            const ratio = getContrastRatio(common, surface);
            if (ratio < TARGET) failures.push(`${context}/${family}/common surface=${surface} fill=bare alpha=0 fg=${common} ratio=${ratio} < ${TARGET}`);
            const startRatio = getContrastRatio(STARTS[family].common[theme], surface);
            if (ratio < startRatio) failures.push(`${context}/${family}/common surface=${surface} fill=bare alpha=0 fg=${common} ratio=${ratio} < static=${STARTS[family].common[theme]} ratio=${startRatio}`);
        }

        const grades = solved.graded[family];
        for (let gradeIndex = 0; gradeIndex < SHADES.length; gradeIndex += 1) {
            const shade = SHADES[gradeIndex]!;
            const foreground = grades[shade];
            if (!/^#[\da-f]{6}$/i.test(foreground)) failures.push(`${context}/${family}-${shade} fg=${foreground} is not quantized hex`);
            for (const surface of surfaces) {
                const bareRatio = getContrastRatio(foreground, surface);
                if (bareRatio < TARGET) failures.push(`${context}/${family}-${shade} surface=${surface} fill=bare alpha=0 fg=${foreground} ratio=${bareRatio} < ${TARGET}`);
                const startBareRatio = getContrastRatio(STARTS[family].graded[shade], surface);
                if (bareRatio < startBareRatio) failures.push(`${context}/${family}-${shade} surface=${surface} fill=bare alpha=0 fg=${foreground} ratio=${bareRatio} < static=${STARTS[family].graded[shade]} ratio=${startBareRatio}`);
                for (const alpha of ALPHAS) {
                    const fill = composite(surface, FILL_HEX[family][shade], alpha);
                    const ratio = getContrastRatio(foreground, fill);
                    if (ratio < TARGET) failures.push(`${context}/${family}-${shade} surface=${surface} fill=${FILL_HEX[family][shade]} composite=${fill} alpha=${alpha} fg=${foreground} ratio=${ratio} < ${TARGET}`);
                    const startRatio = getContrastRatio(STARTS[family].graded[shade], fill);
                    if (ratio < startRatio) failures.push(`${context}/${family}-${shade} surface=${surface} fill=${FILL_HEX[family][shade]} composite=${fill} alpha=${alpha} fg=${foreground} ratio=${ratio} < static=${STARTS[family].graded[shade]} ratio=${startRatio}`);
                }
            }
        }

        for (let index = 1; index < SHADES.length; index += 1) {
            const previousShade = SHADES[index - 1]!;
            const shade = SHADES[index]!;
            const previous = oklab(grades[previousShade])[0];
            const current = oklab(grades[shade])[0];
            const separation = deltaEOK(grades[previousShade], grades[shade]);
            if (previous <= current) failures.push(`${context}/${family} grade-order L_OK(${previousShade})=${previous} <= L_OK(${shade})=${current}; ${grades[previousShade]} vs ${grades[shade]}`);
            if (separation < 0.04) failures.push(`${context}/${family} ΔEOK(${previousShade},${shade})=${separation} < 0.04; ${grades[previousShade]} vs ${grades[shade]}`);
        }
    }

    if (paletteId === "aumovio-orange") {
        const selector = isDark ? '[data-theme="dark"]' : ":root";
        for (const family of FAMILIES) {
            const commonDefault = cssDefault(selector, `${family}-foreground`);
            if (solved.common[family] !== commonDefault) failures.push(`${context}/${family}/common fg=${solved.common[family]} != CSS=${commonDefault}`);
            for (const shade of SHADES) {
                const gradeDefault = cssDefault(selector, `${family}-foreground-${shade}`);
                if (solved.graded[family][shade] !== gradeDefault) failures.push(`${context}/${family}-${shade} fg=${solved.graded[family][shade]} != CSS=${gradeDefault}`);
            }
        }
    }
    expect(failures, failures.join("\n") || `${context}: no semantic contrast regressions`).toEqual([]);
}

describe("semantic foreground solver", () => {
    it("covers every configured palette and theme without silently accepting infeasible output", () => {
        expect(PALETTE_LIST.length).toBeGreaterThan(10);
    });

    for (const palette of PALETTE_LIST) {
        for (const isDark of [false, true]) {
            const theme = isDark ? "dark" : "light";
            it(`${palette.id}/${theme}: common and all grade tokens clear every surface/fill/alpha`, () => {
                assertPaletteMatrix(palette.colors, palette.id, isDark);
            });
        }
    }

    const hues = Array.from({ length: 12 }, (_, index) => index * 30);
    const lightnesses = [25, 50, 75] as const;
    for (const hue of hues) {
        for (const lightness of lightnesses) {
            // Use an HSL-derived seed, independent of custom-palette internals.
            const h = hue / 60;
            const c = (1 - Math.abs((lightness / 100) * 2 - 1)) * 0.8;
            const x = c * (1 - Math.abs((h % 2) - 1));
            const m = lightness / 100 - c / 2;
            const triplet = h < 1 ? [c, x, 0] : h < 2 ? [x, c, 0] : h < 3 ? [0, c, x] : h < 4 ? [0, x, c] : h < 5 ? [x, 0, c] : [c, 0, x];
            const customHex = `#${triplet
                .map((value) =>
                    Math.round((value + m) * 255)
                        .toString(16)
                        .padStart(2, "0"),
                )
                .join("")}`;
            const custom = generateCustomColors(customHex);
            for (const isDark of [false, true]) {
                const theme = isDark ? "dark" : "light";
                it(`custom hue=${hue} lightness=${lightness}/${theme}: supported palette clears full semantic matrix`, () => {
                    assertPaletteMatrix(custom, `custom-${customHex}`, isDark);
                });
            }
        }
    }

    for (const isDark of [false, true]) {
        const theme = isDark ? "dark" : "light";
        it(`custom #00ff00/${theme}: supported custom palette clears full semantic matrix`, () => {
            assertPaletteMatrix(generateCustomColors("#00ff00"), "custom-#00ff00", isDark);
        });
    }

    it("applies the previously constrained dark custom palette", async () => {
        const { applyPaletteVars, computeSemanticForegrounds } = await import("@/features/personalize/personalize.palettes");
        const colors = generateCustomColors("#00ff00");
        const expected = computeSemanticForegrounds(colors, true, "custom");
        const styleBefore = document.documentElement.style.cssText;
        const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

        try {
            expect(applyPaletteVars(colors, true, "custom")).toBe(true);
            expect(document.documentElement.style.getPropertyValue("--success-foreground")).toBe(expected.common.success);
            expect(error).not.toHaveBeenCalled();
        } finally {
            document.documentElement.style.cssText = styleBefore;
            error.mockRestore();
        }
    });
});
