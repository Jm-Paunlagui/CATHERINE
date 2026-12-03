import { expect, test, type Page } from "@playwright/test";

import { PALETTES } from "../src/features/personalize/personalize.palettes";

const palettes = [
    ...PALETTES.filter((palette) => palette.colors !== null).map(({ id }) => ({ id, customColor: null })),
    { id: "custom", customColor: "#00ff00" },
];

async function contrast(page: Page, id: string): Promise<number> {
    return page.getByTestId(id).evaluate((button) => {
        const surface = button.closest('[data-testid="legacy-surface"]');
        if (!surface) throw new Error("Missing button surface");
        const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("Cannot resolve CSS colors");
        const color = (value: string): number[] => {
            context.clearRect(0, 0, 1, 1);
            context.fillStyle = value;
            context.fillRect(0, 0, 1, 1);
            return Array.from(context.getImageData(0, 0, 1, 1).data);
        };
        const over = (fg: number[], bg: number[]): number[] => {
            const alpha = (fg[3] ?? 0) / 255;
            return [0, 1, 2].map((i) => (fg[i] ?? 0) * alpha + (bg[i] ?? 0) * (1 - alpha));
        };
        const style = getComputedStyle(button);
        const bg = over(color(style.backgroundColor), color(getComputedStyle(surface).backgroundColor));
        const fg = over(color(style.color), bg);
        const luminance = (rgb: number[]): number => {
            const channel = (value: number): number => {
                const c = value / 255;
                return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
            };
            return 0.2126 * channel(rgb[0] ?? 0) + 0.7152 * channel(rgb[1] ?? 0) + 0.0722 * channel(rgb[2] ?? 0);
        };
        const a = luminance(fg);
        const b = luminance(bg);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
}

for (const palette of palettes) {
    for (const theme of ["light", "dark"] as const) {
        test(`${palette.id}/${theme}: legacy button labels meet 4.5:1`, async ({ page }) => {
            await page.emulateMedia({ colorScheme: theme });
            await page.addInitScript(
                ({ mode, paletteId, customColor }) => {
                    localStorage.setItem("aumovio-personalize", JSON.stringify({ mode, transparency: true, palette: paletteId, customColor }));
                    localStorage.setItem("aumovio-theme", mode);
                },
                { mode: theme, paletteId: palette.id, customColor: palette.customColor },
            );
            await page.goto("http://localhost:5174/e2e/fixtures/button-harness.html?mode=legacy");
            await page.addStyleTag({ content: "*, *::before, *::after { transition-duration: 0s !important; animation-duration: 0s !important; }" });
            await expect(page.getByTestId("legacy-surface")).toBeVisible();
            await expect.poll(() => page.locator("html").getAttribute("data-theme")).toBe(theme);
            if (palette.id !== "aumovio-orange") {
                await expect.poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue("--danger-foreground"))).not.toBe("");
            }
            for (const id of ["legacy-danger", "legacy-warning"]) {
                await page.mouse.move(0, 0);
                expect(await contrast(page, id), `${palette.id}/${theme}/${id}/rest`).toBeGreaterThanOrEqual(4.5);
                await page.getByTestId(id).hover();
                expect(await contrast(page, id), `${palette.id}/${theme}/${id}/hover`).toBeGreaterThanOrEqual(4.5);
            }
        });
    }
}
