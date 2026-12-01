import { expect, test } from "@playwright/test";

import { PALETTES } from "../src/features/personalize/personalize.palettes";

const HARNESS = "http://localhost:5174/e2e/fixtures/button-harness.html?mode=text";
const TARGET = 4.6;
const THEMES = ["light", "dark"] as const;
const PALETTE_CASES: { id: string; customColor: string | null }[] = PALETTES.filter((palette) => palette.colors !== null).map(({ id }) => ({ id, customColor: null }));
PALETTE_CASES.push({ id: "custom", customColor: "#8b3c70" });

interface ContrastResult {
    name: string;
    color: string;
    background: string;
    ratio: number;
}

function deltaEOK(a: readonly number[], b: readonly number[]): number {
    const linear = (value: number): number => {
        const c = value / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    const lab = (rgb: readonly number[]): [number, number, number] => {
        const r = linear(rgb[0] ?? 0);
        const g = linear(rgb[1] ?? 0);
        const b = linear(rgb[2] ?? 0);
        const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
        const m = Math.cbrt(0.2119034982 * r + 0.680699766 * g + 0.1073969566 * b);
        const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
        return [
            0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
            1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
        ];
    };
    const x = lab(a);
    const y = lab(b);
    return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

async function renderedContrast(page: import("@playwright/test").Page): Promise<{ results: ContrastResult[]; grades: Record<string, number[][]> }> {
    const screenshot = await page.screenshot({ animations: "disabled" });
    return page.evaluate(async (pngBase64) => {
        const image = new Image();
        image.src = `data:image/png;base64,${pngBase64}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("Cannot sample rendered surface pixels");
        context.drawImage(image, 0, 0);

        const rgbFromCss = (value: string): [number, number, number, number] => {
            context.clearRect(0, 0, 1, 1);
            context.fillStyle = "rgba(0,0,0,0)";
            context.fillStyle = value;
            context.fillRect(0, 0, 1, 1);
            const pixel = context.getImageData(0, 0, 1, 1).data;
            return [pixel[0] ?? 0, pixel[1] ?? 0, pixel[2] ?? 0, (pixel[3] ?? 0) / 255];
        };
        const sample = (x: number, y: number): [number, number, number] => {
            const pixel = context.getImageData(Math.max(0, Math.round(x)), Math.max(0, Math.round(y)), 1, 1).data;
            return [pixel[0] ?? 0, pixel[1] ?? 0, pixel[2] ?? 0];
        };
        const channel = (value: number): number => {
            const c = value / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        };
        const luminance = (rgb: readonly number[]): number => 0.2126 * channel(rgb[0] ?? 0) + 0.7152 * channel(rgb[1] ?? 0) + 0.0722 * channel(rgb[2] ?? 0);
        const contrast = (a: readonly number[], b: readonly number[]): number => {
            const x = luminance(a);
            const y = luminance(b);
            return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
        };
        const over = (fg: readonly number[], bg: readonly number[], alpha: number): [number, number, number] => [
            Math.round((fg[0] ?? 0) * alpha + (bg[0] ?? 0) * (1 - alpha)),
            Math.round((fg[1] ?? 0) * alpha + (bg[1] ?? 0) * (1 - alpha)),
            Math.round((fg[2] ?? 0) * alpha + (bg[2] ?? 0) * (1 - alpha)),
        ];
        const surface = document.querySelector<HTMLElement>("#root > div");
        if (!surface) throw new Error("Harness surface missing");
        const entries: { name: string; text: HTMLElement; background: HTMLElement; pseudo?: string }[] = [];
        for (const element of document.querySelectorAll<HTMLElement>("[data-contrast-case]")) {
            entries.push({ name: element.dataset.contrastCase ?? "unnamed", text: element, background: element });
        }
        const input = document.querySelector<HTMLInputElement>('[data-testid="actual-error-input"]');
        const presetInput = document.querySelector<HTMLInputElement>('[data-testid="preset-input-error"]');
        if (!input || !presetInput) throw new Error("Input contrast cases missing");
        const errorText = input.parentElement?.parentElement?.querySelector<HTMLElement>("p");
        if (!errorText) throw new Error("Input error message missing");
        entries.push({ name: "actual-input-error-text", text: errorText, background: surface });
        entries.push({ name: "actual-input-placeholder", text: input, background: input, pseudo: "::placeholder" });
        entries.push({ name: "INPUT_ERROR-placeholder", text: presetInput, background: presetInput, pseudo: "::placeholder" });

        const results: ContrastResult[] = entries.map(({ name, text, background, pseudo }) => {
            const bgRect = background.getBoundingClientRect();
            const backgroundStyle = getComputedStyle(background);
            const borderX = Number.parseFloat(backgroundStyle.borderLeftWidth) || 0;
            const borderY = Number.parseFloat(backgroundStyle.borderTopWidth) || 0;
            const paddingX = Number.parseFloat(backgroundStyle.paddingLeft) || 0;
            const paddingY = Number.parseFloat(backgroundStyle.paddingTop) || 0;
            const insetX = background === surface ? 4 : borderX + Math.max(2, Math.min(5, paddingX / 2));
            const insetY = background === surface ? 4 : borderY + Math.max(2, Math.min(5, paddingY / 2));
            const bg = sample(bgRect.left + insetX, bgRect.top + insetY);
            const style = getComputedStyle(text, pseudo);
            const cssColor = rgbFromCss(style.color);
            let opacity = 1;
            for (let node: HTMLElement | null = text; node; node = node.parentElement) opacity *= Number.parseFloat(getComputedStyle(node).opacity || "1");
            const fg = over(cssColor, bg, cssColor[3] * opacity);
            return {
                name,
                color: `rgb(${fg.join(",")})`,
                background: `rgb(${bg.join(",")})`,
                ratio: contrast(fg, bg),
            };
        });

        const grades: Record<string, number[][]> = {};
        for (const family of ["success", "warn", "danger"]) {
            grades[family] = ["300", "400", "500", "600"].map((shade) => {
                const color = rgbFromCss(getComputedStyle(document.documentElement).getPropertyValue(`--${family}-foreground-${shade}`).trim());
                return color.slice(0, 3);
            });
        }
        return { results, grades };
    }, screenshot.toString("base64"));
}

for (const palette of PALETTE_CASES) {
    for (const theme of THEMES) {
        test(`${palette.id}/${theme}: production semantic text and graded pills meet ${TARGET}:1`, async ({ page }) => {
            await page.emulateMedia({ colorScheme: theme });
            await page.addInitScript(
                ({ mode, paletteId, customColor }: { mode: "light" | "dark"; paletteId: string; customColor: string | null }) => {
                    localStorage.setItem("aumovio-personalize", JSON.stringify({ mode, transparency: true, palette: paletteId, customColor }));
                    localStorage.setItem("aumovio-theme", mode);
                },
                { mode: theme, paletteId: palette.id, customColor: palette.customColor },
            );
            await page.goto(HARNESS);
            await expect(page.locator('[data-testid="semantic-harness"]')).toBeVisible();
            await expect.poll(() => page.locator("html").getAttribute("data-theme")).toBe(theme);
            await expect
                .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("aumovio-personalize") ?? "{}").palette as string))
                .toBe(palette.id);

            const { results, grades } = await renderedContrast(page);
            expect(results.length, "all pill, alert, message and Input cases measured").toBeGreaterThan(35);
            for (const result of results) {
                expect(
                    result.ratio,
                    `${palette.id}/${theme}/${result.name}: fg=${result.color}, composited rendered bg=${result.background}, contrast=${result.ratio}`,
                ).toBeGreaterThanOrEqual(TARGET);
            }

            for (const family of ["success", "warn", "danger"]) {
                const colors = grades[family]!;
                expect(new Set(colors.map((rgb) => rgb.join(","))).size, `${palette.id}/${theme}/${family}: every grade foreground remains distinct`).toBe(4);
                for (let index = 1; index < colors.length; index += 1) {
                    expect(
                        deltaEOK(colors[index - 1]!, colors[index]!),
                        `${palette.id}/${theme}/${family}: adjacent ${300 + (index - 1) * 100}/${300 + index * 100} grade distinction`,
                    ).toBeGreaterThanOrEqual(0.04);
                }
            }
        });
    }
}
