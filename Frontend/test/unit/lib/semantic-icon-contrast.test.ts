/**
 * semantic-icon-contrast.test.ts — E7 (unit V1).
 *
 * Contract: for EVERY palette x {light, dark} x tint alpha {0.10, 0.15, 0.20}, each solved
 * --success-icon / --warn-icon / --danger-icon glyph is >= 3:1 (WCAG 1.4.11 / rule I2)
 * against its own -400 tint composited over the palette's worst-case surface, and
 * >= 3:1 on the bare surface. Pure — no DOM.
 */

import { describe, expect, it } from "vitest";
import {
    PALETTES,
    SEMANTIC_ICON_ANCHORS,
    computeSemanticIcons,
    computeSurfaceForContrast,
    getContrastRatio,
    type PaletteColors,
    type SemanticIconFamily,
} from "@/features/personalize/personalize.palettes";

const ALPHAS = [0.1, 0.15, 0.2] as const;
const FAMILIES = Object.keys(SEMANTIC_ICON_ANCHORS) as SemanticIconFamily[];

/** sRGB alpha composite of `fg` over `bg` (matches CSS `bg-x-400/NN` over the surface). */
function composite(bg: string, fg: string, alpha: number): string {
    const ch = (hex: string, i: number): number => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
    const out = [0, 1, 2].map((i) => Math.round(ch(bg, i) + (ch(fg, i) - ch(bg, i)) * alpha));
    return `#${out.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

const palettes = PALETTES.filter((p): p is typeof p & { colors: PaletteColors } => p.colors !== null);

describe("semantic icon tokens (--success-icon / --warn-icon / --danger-icon)", () => {
    it("covers every real palette", () => {
        expect(palettes.length).toBeGreaterThan(10);
    });

    for (const isDark of [false, true]) {
        const theme = isDark ? "dark" : "light";
        describe(theme, () => {
            const min: Record<string, number> = {};
            for (const p of palettes) {
                it(`${p.id}: icons >= 3:1 on own tint (0.10-0.20) and bare surface`, () => {
                    const surface = computeSurfaceForContrast(p.colors, isDark, p.id);
                    const icons = computeSemanticIcons(p.colors, isDark, p.id);
                    for (const fam of FAMILIES) {
                        expect(icons[fam]).toMatch(/^#[0-9a-f]{6}$/);
                        const bare = getContrastRatio(icons[fam], surface);
                        expect(bare, `${fam} bare ${p.id} ${theme}`).toBeGreaterThanOrEqual(3);
                        for (const a of ALPHAS) {
                            const fill = composite(surface, SEMANTIC_ICON_ANCHORS[fam].anchor, a);
                            const r = getContrastRatio(icons[fam], fill);
                            min[`${fam}`] = Math.min(min[`${fam}`] ?? Infinity, r);
                            expect(r, `${fam} @${a} ${p.id} ${theme}`).toBeGreaterThanOrEqual(3);
                        }
                    }
                });
            }
            it("reports min ratio per token", () => {
                if (process.env["ICON_MIN_REPORT"]) console.log(theme, JSON.stringify(min));
                expect(Object.keys(min).length).toBe(FAMILIES.length);
            });
        });
    }

    it("never moves toward the tile fill (solver only increases contrast vs static start)", () => {
        for (const p of palettes) {
            for (const isDark of [false, true]) {
                const surface = computeSurfaceForContrast(p.colors, isDark, p.id);
                const icons = computeSemanticIcons(p.colors, isDark, p.id);
                for (const fam of FAMILIES) {
                    const s = SEMANTIC_ICON_ANCHORS[fam];
                    const fill = composite(surface, s.anchor, 0.2);
                    expect(getContrastRatio(icons[fam], fill)).toBeGreaterThanOrEqual(Math.min(getContrastRatio(isDark ? s.dark : s.light, fill), 3.3) - 1e-9);
                }
            }
        }
    });
});
