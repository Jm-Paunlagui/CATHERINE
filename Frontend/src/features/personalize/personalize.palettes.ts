/**
 * personalize.palettes.js — Accent colour palette registry.
 *
 * Each palette defines FIVE anchor colours (one per design-system colour
 * family).  applyPaletteVars() generates full 11-shade scales from each anchor
 * and injects them as CSS custom property overrides on :root so every downstream
 * Tailwind utility (bg-orange-400, text-purple-400, …) picks up the new colour
 * without touching a single component.
 *
 * generateCustomColors(hex) derives 5 colours from a single user-picked hex
 * using HSL rotation (secondary is analogous) — deterministic so the same hex
 * always produces the same palette.
 */

// ── Types ──────────────────────────────────────────────────────────────────────

/** Light / dark rendering mode used by the token computations. */
type ThemeMode = "light" | "dark";

/** Zone-adaptive foreground bundle returned by {@link pickOnColor}. */
export interface OnColor {
    /** Tone of the ZONE itself ('dark' zone → white foregrounds). */
    tone: ThemeMode;
    text: string;
    textMuted: string;
    textFaint: string;
    hoverBg: string;
    hoverText: string;
    border: string;
    glassBg: string;
    glassBorder: string;
    ring: string;
}

/** Five accent anchors plus optional hand-tuned dark-mode surface colours. */
export interface PaletteColors {
    primary: string;
    secondary: string;
    blue: string;
    turquoise: string;
    yellow: string;
    darkSurface?: string;
    darkText?: string;
    darkMuted?: string;
}

/** Five surface hexes, elevation 0..4. */
export type SurfaceLevels = readonly [string, string, string, string, string];

/** Semantic text families whose colors remain independent from palette hue. */
export type SemanticTextFamily = "success" | "warn" | "danger";

/** Grade shades used by semantic metric pills. */
export type SemanticTextShade = "300" | "400" | "500" | "600";

/** Solved common text and grade-specific pill foregrounds. */
export interface SemanticForegrounds {
    common: Record<SemanticTextFamily, string>;
    graded: Record<SemanticTextFamily, Record<SemanticTextShade, string>>;
}

/** Shade keys of a generated colour scale. */
export type Shade = "50" | "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900" | "950";

/** A registry entry. `colors` is null for the user-driven "custom" entry. */
export interface Palette {
    id: string;
    name: string;
    colors: PaletteColors | null;
}

// ── Colour math helpers ────────────────────────────────────────────────────────

/** @param {string} hex — "#rrggbb" */
function hexToRgb(hex: string): { r: number; g: number; b: number } {
    const c = hex.replace("#", "");
    return {
        r: parseInt(c.slice(0, 2), 16),
        g: parseInt(c.slice(2, 4), 16),
        b: parseInt(c.slice(4, 6), 16),
    };
}

/** @returns {string} "#rrggbb" */
function rgbToHex(r: number, g: number, b: number): string {
    return (
        "#" +
        [r, g, b]
            .map((v) =>
                Math.max(0, Math.min(255, Math.round(v)))
                    .toString(16)
                    .padStart(2, "0"),
            )
            .join("")
    );
}

/** Linear-interpolate between two hex colours.  t=0 → base, t=1 → target. */
function mix(baseHex: string, targetHex: string, t: number): string {
    const a = hexToRgb(baseHex);
    const b = hexToRgb(targetHex);
    return rgbToHex(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
}

function hexToHsl(hex: string): { h: number; s: number; l: number } {
    let { r, g, b } = hexToRgb(hex);
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b),
        min = Math.min(r, g, b);
    let h = 0,
        s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r:
                h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
                break;
            case g:
                h = ((b - r) / d + 2) / 6;
                break;
            case b:
                h = ((r - g) / d + 4) / 6;
                break;
        }
    }
    return { h: h * 360, s: s * 100, l: l * 100 };
}

function hslToHex(h: number, s: number, l: number): string {
    s /= 100;
    l /= 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n: number): string => {
        const k = (n + h / 30) % 12;
        const c = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * c)
            .toString(16)
            .padStart(2, "0");
    };
    return `#${f(0)}${f(8)}${f(4)}`;
}

/** Relative luminance of a hex colour per WCAG 2.1 */
function relativeLuminance(hex: string): number {
    const { r, g, b } = hexToRgb(hex);
    const toLinear = (c: number): number => {
        c /= 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Zone-adaptive foreground bundle for any solid colour zone.
 *
 * Flip decision (revised): a zone is treated as "dark" — i.e. gets WHITE
 * foregrounds — whenever white text clears the WCAG AA large/UI threshold
 * (≥ 3:1) AND the zone's relative luminance sits below ~0.42.
 *
 * The previous heuristic (`cWhite >= cBlack * 0.85`) compared white-vs-black
 * contrast directly. For vivid mid-tone brand hues (e.g. the default orange
 * #ff4208 at L≈0.25, Ruby Punch #ff466e at L≈0.27), near-black technically
 * wins the raw ratio, so it picked BLACK text on saturated chrome — which
 * reads wrong on a coloured brand bar and contradicted the intended aesthetic
 * (white-on-brand). A luminance flip at ≈0.42 gives white on every saturated
 * or dark palette primary/secondary while still returning black on genuinely
 * pale/pastel zones (where white fails AA anyway). The `cWhite >= 3` guard
 * keeps us WCAG-safe: we never hand out white text that can't reach 3:1.
 *
 * @param {string} zoneHex
 * @returns {{ tone:'light'|'dark', text:string, textMuted:string, textFaint:string,
 *             hoverBg:string, hoverText:string, border:string,
 *             glassBg:string, glassBorder:string, ring:string }}
 *   tone is the tone of the ZONE itself ('dark' zone → white foregrounds).
 */
export function pickOnColor(zoneHex: string): OnColor {
    const cWhite = getContrastRatio("#ffffff", zoneHex);
    const zoneLum = relativeLuminance(zoneHex);
    // White wins when it's contrast-safe (≥ AA 3:1) and the zone is not pale.
    const zoneIsDark = cWhite >= 3 && zoneLum <= 0.42;
    if (zoneIsDark) {
        return {
            tone: "dark",
            text: "#ffffff",
            textMuted: "rgba(255,255,255,0.85)",
            textFaint: "rgba(255,255,255,0.65)",
            hoverBg: "rgba(255,255,255,0.12)",
            hoverText: "#ffffff",
            border: "rgba(255,255,255,0.25)",
            glassBg: "rgba(255,255,255,0.15)",
            glassBorder: "rgba(255,255,255,0.25)",
            ring: "rgba(255,255,255,0.55)",
        };
    }
    return {
        tone: "light",
        text: "#1a1a1a",
        textMuted: "rgba(0,0,0,0.78)",
        textFaint: "rgba(0,0,0,0.58)",
        hoverBg: "rgba(0,0,0,0.07)",
        hoverText: "#1a1a1a",
        border: "rgba(0,0,0,0.16)",
        glassBg: "rgba(0,0,0,0.06)",
        glassBorder: "rgba(0,0,0,0.16)",
        ring: "rgba(0,0,0,0.45)",
    };
}

/**
 * Foreground bundles for the two ends of the chrome gradient
 * (from = primary occupies the left 60% via `via-60%`; to = secondary right end).
 * In dark mode the chrome is rendered with `brightness-85`, so the zone colour
 * is dimmed by ×0.85 BEFORE the contrast math.
 * @param {string} primaryHex
 * @param {string} secondaryHex
 * @param {boolean} isDark
 * @returns {{ from: ReturnType<typeof pickOnColor>, to: ReturnType<typeof pickOnColor> }}
 */
export function computeChromeTokens(primaryHex: string, secondaryHex: string, isDark: boolean): { from: OnColor; to: OnColor } {
    const dim = (hex: string): string => {
        const { r, g, b } = hexToRgb(hex);
        return rgbToHex(r * 0.85, g * 0.85, b * 0.85);
    };
    const fromZone = isDark ? dim(primaryHex) : primaryHex;
    const toZone = isDark ? dim(secondaryHex) : secondaryHex;
    return { from: pickOnColor(fromZone), to: pickOnColor(toZone) };
}

/**
 * Generate a Tailwind-50-equivalent tint from any hex colour.
 * Uses HSL so the result has a genuine hue from the source colour,
 * not just a linear mix toward white.
 *
 * Red/pink hues (330°–30°) trigger "warning/error" associations on backgrounds
 * and receive extra desaturation. maxSaturation caps the chroma for palettes
 * that need a stricter ceiling.
 *
 * @param {string} hex
 * @param {number} [maxSaturation=8]
 * @returns {string}
 */
function generateTint50(hex: string, maxSaturation = 8): string {
    const { h, s } = hexToHsl(hex);
    const tintSaturation = Math.min(s * 0.35, maxSaturation);
    const isRedZone = h >= 330 || h <= 30;
    const finalSaturation = isRedZone ? Math.min(tintSaturation, 5) : tintSaturation;
    return hslToHex(h, finalSaturation, 97);
}

/**
 * Lighter variant of tint-50 (98.5 % lightness) for alternating rows / subtle zones.
 * Applies the same red-zone desaturation as generateTint50 for consistency.
 * @param {string} hex
 * @returns {string}
 */
function generateTint30(hex: string): string {
    const { h, s } = hexToHsl(hex);
    const tintSaturation = Math.min(s * 0.25, 6);
    const isRedZone = h >= 330 || h <= 30;
    const finalSaturation = isRedZone ? Math.min(tintSaturation, 4) : tintSaturation;
    return hslToHex(h, finalSaturation, 98.5);
}

// ── Accent colour helpers ─────────────────────────────────────────────────────

/**
 * Lighten a hex colour until its relative luminance reaches targetLuminance.
 * Used to derive --accent-on-dark values safe for display on dark surfaces.
 *
 * @param {string} hex
 * @param {number} [targetLuminance=0.3]
 * @returns {string}
 */
function lightenToLuminance(hex: string, targetLuminance = 0.3): string {
    const { h, s, l } = hexToHsl(hex);
    for (let lv = Math.max(l, 50); lv <= 95; lv += 3) {
        if (relativeLuminance(hslToHex(h, s, lv)) >= targetLuminance) {
            return hslToHex(h, s, lv);
        }
    }
    return hslToHex(h, s, 90);
}

// ── WCAG contrast + lightness helpers ─────────────────────────────────────────

/** WCAG contrast ratio between two hex colours (returns 1–21). */
export function getContrastRatio(hex1: string, hex2: string): number {
    const l1 = relativeLuminance(hex1);
    const l2 = relativeLuminance(hex2);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
}

/** Reduce lightness by `percent` relative to current lightness. */
function darken(hex: string, percent: number): string {
    const { h, s, l } = hexToHsl(hex);
    return hslToHex(h, s, Math.max(0, l * (1 - percent / 100)));
}

/** Increase lightness by `percent` relative to gap to 100. */
function lighten(hex: string, percent: number): string {
    const { h, s, l } = hexToHsl(hex);
    return hslToHex(h, s, Math.min(100, l + (100 - l) * (percent / 100)));
}

/** Iteratively darkens hex until contrast ratio against surfaceHex reaches targetRatio. Clamps at L=5. */
export function darkenToContrast(hex: string, surfaceHex: string, targetRatio: number): string {
    const { h, s, l } = hexToHsl(hex);
    for (let lv = l; lv >= 5; lv -= 2) {
        if (getContrastRatio(hslToHex(h, s, lv), surfaceHex) >= targetRatio) {
            return hslToHex(h, s, lv);
        }
    }
    return hslToHex(h, s, 5);
}

/** Iteratively lightens hex until contrast ratio against surfaceHex reaches targetRatio. Clamps at L=95. */
export function lightenToContrast(hex: string, surfaceHex: string, targetRatio: number): string {
    const { h, s, l } = hexToHsl(hex);
    for (let lv = l; lv <= 95; lv += 2) {
        if (getContrastRatio(hslToHex(h, s, lv), surfaceHex) >= targetRatio) {
            return hslToHex(h, s, lv);
        }
    }
    return hslToHex(h, s, 95);
}

/**
 * Compute palette-tinted light-mode text colours from the tint source hex.
 * Text carries a whisper of the palette hue — just enough to feel native,
 * not enough to look coloured.
 */
function computeLightTextColors(tintSourceHex: string) {
    const { h, s } = hexToHsl(tintSourceHex);
    const textSat = Math.min(s * 0.08, 8);
    return {
        primary: hslToHex(h, textSat, 13),
        secondary: hslToHex(h, textSat * 0.75, 38),
        tertiary: hslToHex(h, textSat * 0.5, 58),
    };
}

/**
 * Compute dark-mode secondary text from darkMuted.
 * darkMuted is designed for borders (low luminance) — must be lightened
 * to ~0.35 relative luminance to be readable as secondary text.
 */
function computeDarkSecondaryText(darkMuted: string): string {
    return lightenToLuminance(darkMuted, 0.35);
}

/**
 * Return the accessible accent text colour on a given surface.
 * Uses palette primary if contrast ≥ 4.5:1, otherwise adjusts.
 */
function computeAccentText(accentHex: string, surfaceHex: string, mode: ThemeMode): string {
    if (getContrastRatio(accentHex, surfaceHex) >= 4.5) return accentHex;
    return mode === "light" ? darkenToContrast(accentHex, surfaceHex, 4.5) : lightenToContrast(accentHex, surfaceHex, 4.5);
}

/**
 * Compute the active navigation state colour for a given surface.
 * In dark mode: boosts the palette primary to ≥0.25 relative luminance
 * and ≥3.5:1 contrast against the chrome surface.
 * In light mode: ensures the primary has ≥4.5:1 contrast.
 *
 * @param {string} primaryHex
 * @param {string} surfaceHex
 * @param {'light'|'dark'} mode
 * @returns {{ text: string, bg: string, border: string, dot: string }}
 */
function computeActiveState(primaryHex: string, surfaceHex: string, mode: ThemeMode): { text: string; bg: string; border: string; dot: string } {
    const { h, s, l } = hexToHsl(primaryHex);

    if (mode === "dark") {
        const activeSat = Math.max(s, 35);
        let activeL = l;
        let activeHex = hslToHex(h, activeSat, activeL);

        while (relativeLuminance(activeHex) < 0.25 && activeL < 85) {
            activeL += 2;
            activeHex = hslToHex(h, activeSat, activeL);
        }
        let contrast = getContrastRatio(activeHex, surfaceHex);
        while (contrast < 3.5 && activeL < 85) {
            activeL += 2;
            activeHex = hslToHex(h, activeSat, activeL);
            contrast = getContrastRatio(activeHex, surfaceHex);
        }
        return {
            text: activeHex,
            bg: `${activeHex}20`,
            border: activeHex,
            dot: activeHex,
        };
    } else {
        let activeHex = primaryHex;
        if (getContrastRatio(activeHex, surfaceHex) < 4.5) {
            activeHex = darkenToContrast(primaryHex, surfaceHex, 4.5);
        }
        return {
            text: activeHex,
            bg: `${activeHex}14`,
            border: activeHex,
            dot: activeHex,
        };
    }
}

const STATUS_HUES = {
    success: { hue: 145, saturation: 60 },
    warning: { hue: 38, saturation: 75 },
    danger: { hue: 0, saturation: 70 },
    info: { hue: 210, saturation: 60 },
    neutral: { hue: 0, saturation: 0 },
};

/**
 * Compute all 3 intensity levels for a semantic status colour,
 * adaptive to the current mode and surface. Includes hue collision
 * detection to prevent status colours blending into palette identity.
 *
 * @param {number} hue
 * @param {number} saturation
 * @param {string} surfaceHex
 * @param {'light'|'dark'} mode
 * @returns {{ bg: string, base: string, text: string }}
 */
function computeStatusColor(hue: number, saturation: number, surfaceHex: string, mode: ThemeMode): { bg: string; base: string; text: string } {
    const { h: surfH } = hexToHsl(surfaceHex);
    let adjustedHue = hue;
    const hueDiff = Math.abs(hue - surfH);
    const wrappedDiff = Math.min(hueDiff, 360 - hueDiff);
    if (wrappedDiff < 25) {
        adjustedHue = (hue + (hue > surfH ? 15 : -15) + 360) % 360;
    }

    if (mode === "light") {
        return {
            bg: hslToHex(adjustedHue, Math.min(saturation * 0.6, 40), 95),
            base: hslToHex(adjustedHue, saturation, 46),
            text: hslToHex(adjustedHue, saturation * 0.8, 30),
        };
    } else {
        return {
            bg: hslToHex(adjustedHue, Math.min(saturation * 0.35, 25), 16),
            base: hslToHex(adjustedHue, saturation, 60),
            text: hslToHex(adjustedHue, saturation * 0.7, 76),
        };
    }
}

/**
 * Generate the 5-level dark mode elevation ladder from a base darkSurface hex.
 * Each step lightens the hue/saturation slightly, creating perceptible depth.
 * @param {string} darkSurfaceHex
 * @param {number[]} [steps]
 * @returns {string[]} 5 hex values, darkest (content) to lightest (floating)
 */
function generateDarkElevation(darkSurfaceHex: string, steps: number[] = [0, 4, 8, 12, 16]): SurfaceLevels {
    const { h, s, l } = hexToHsl(darkSurfaceHex);
    // Callers always supply the five-step ladder; the tuple type documents that.
    return steps.map((step) => {
        const newL = Math.min(l + step, 25);
        const newS = Math.min(s + step / 4, s + 5);
        return hslToHex(h, newS, newL);
    }) as unknown as SurfaceLevels;
}

/**
 * Generate the 5-level light mode elevation ladder from a tint source hex.
 * Content area is lightest (96% L), navbar most tinted (90% L).
 * Level 4 (floating) is pure white for maximum pop.
 * @param {string} tintSourceHex
 * @param {number[]} [lightness]
 * @returns {string[]} 5 hex values
 */
function generateLightElevation(tintSourceHex: string, lightness: number[] = [96, 94, 92, 90, 100]): SurfaceLevels {
    const { h, s } = hexToHsl(tintSourceHex);
    const baseSat = Math.max(Math.min(s * 0.5, 18), 6);
    const isRedZone = h >= 330 || h <= 30;
    const finalBaseSat = isRedZone ? Math.min(baseSat, 10) : baseSat;
    return lightness.map((l) => {
        if (l === 100) return "#ffffff";
        const satBoost = (96 - l) * 0.4;
        const sat = Math.min(finalBaseSat + satBoost, 22);
        return hslToHex(h, sat, l);
    }) as unknown as SurfaceLevels;
}

/**
 * Compute the border colour used at elevation boundaries.
 * Dark mode: subtle white. Light mode: palette hue at low opacity.
 * @param {boolean} isDark
 * @param {string} tintSourceHex
 * @returns {string} CSS colour value
 */
function computeElevationBorder(isDark: boolean, tintSourceHex: string): string {
    if (isDark) return "rgba(255, 255, 255, 0.06)";
    const { h, s } = hexToHsl(tintSourceHex);
    const borderSat = Math.min(s * 0.3, 15);
    return `hsla(${Math.round(h)}, ${borderSat.toFixed(1)}%, 50%, 0.10)`;
}

// ── Tint source overrides ─────────────────────────────────────────────────────

/**
 * Maps palette ids to the color key that should supply the light-mode tint
 * source instead of `primary`. These overrides fix palettes whose primary
 * colour produces aggressive, invisible, or emotionally dissonant backgrounds.
 */
const TINT_SOURCE_OVERRIDES: Readonly<Record<string, "primary" | "secondary" | "blue" | "turquoise" | "yellow">> = {
    "too-much": "turquoise", // mauve primary → warm understated tint
    "cheap-motel": "turquoise", // hot pink primary → calming teal tint
    bloodlust: "blue", // near-black primary → warm parchment tint
    always: "yellow", // coral/red primary → calm teal-blue tint
    "just-leave": "yellow", // vivid gold primary → neutral warm grey tint
    "set-me-free": "secondary", // near-white primary → cool navy tint
    "past-times": "turquoise", // old-paper gold → fresh green tint
    "rough-sex": "blue", // baby pink primary → warm burgundy tint (mature)
    heartache: "blue", // baby pink primary → dusty rose tint (sophisticated)
    overboard: "yellow", // near-white blush → deep plum → subtle purple tint
    "i-see-you": "blue", // warm sand primary → subtle cool plum tint
};

/**
 * Return the hex colour to use as the tint source for light-mode surfaces.
 * Consults TINT_SOURCE_OVERRIDES first; falls back to primary if no override
 * is defined or the override key is absent from colors.
 *
 * @param {string|null} paletteId
 * @param {{ primary, secondary, blue, turquoise, yellow }} colors
 * @returns {string}
 */
function getTintSource(paletteId: string | null, colors: PaletteColors): string {
    if (paletteId) {
        const key = TINT_SOURCE_OVERRIDES[paletteId];
        if (key && colors[key]) return colors[key];
    }
    return colors.primary;
}

/**
 * Pure re-derivation of the WCAG-contrast reference surface used inside
 * applyPaletteVars() to compute --accent-foreground, --accent-icon,
 * --secondary-foreground, and the three auxiliary family foregrounds
 * (--blue-foreground, --turquoise-foreground, --yellow-foreground). Mirrors
 * that surface-elevation branch (isBrand / surfaceLevels / levels) exactly so
 * a DOM-free consumer (the contrast regression suite) can independently
 * reproduce the same reference surface without calling applyPaletteVars()
 * itself.
 *
 * @param {{ primary, secondary, blue, turquoise, yellow, darkSurface?, darkText?, darkMuted? }} colors
 * @param {boolean} isDark
 * @param {string|null} [paletteId=null]
 * @returns {string} worst-case (darkest light / lightest dark) surface hex — see worstCaseSurface()
 */
export function computeSurfaceForContrast(colors: PaletteColors, isDark: boolean, paletteId: string | null = null): string {
    return worstCaseSurface(computeSurfaceLevelsForContrast(colors, isDark, paletteId), isDark);
}

/**
 * Return the five actual surface levels palette application uses, without DOM access.
 * @param {PaletteColors} colors Palette anchors and optional dark surface.
 * @param {boolean} isDark Active color scheme.
 * @param {string|null} [paletteId=null] Palette registry ID.
 * @returns {SurfaceLevels} Elevation 0 through 4.
 */
export function computeSurfaceLevelsForContrast(colors: PaletteColors, isDark: boolean, paletteId: string | null = null): SurfaceLevels {
    const { darkSurface } = colors;
    const isBrand = paletteId !== null && ["aumovio-orange", "aumovio-purple"].includes(paletteId);
    const BRAND_DARK: SurfaceLevels = ["#0d0d14", "#141520", "#1a1d2c", "#222538", "#2a2d44"];
    const BRAND_LIGHT: SurfaceLevels = ["#ffffff", "#fafafa", "#f5f5f5", "#f0f0f0", "#ffffff"];
    let surfaceLevels: SurfaceLevels | null = null;

    if (isDark) {
        if (darkSurface) surfaceLevels = generateDarkElevation(darkSurface);
    } else if (!isBrand) {
        surfaceLevels = generateLightElevation(getTintSource(paletteId, colors));
    }

    const levels = surfaceLevels ?? (isDark ? BRAND_DARK : BRAND_LIGHT);
    return levels;
}

const SEMANTIC_TEXT_TARGET = 4.6;
const SEMANTIC_TEXT_ALPHA = [0.05, 0.1, 0.15, 0.2] as const;
const SEMANTIC_TEXT_STARTS: Record<SemanticTextFamily, { common: { light: string; dark: string }; graded: Record<SemanticTextShade, string> }> = {
    success: {
        common: { light: "#12512d", dark: "#56d38a" },
        graded: { "300": "#56d38a", "400": "#32cb70", "500": "#2aad5f", "600": "#228e4e" },
    },
    warn: {
        common: { light: "#665600", dark: "#ffdd33" },
        graded: { "300": "#ffdd33", "400": "#ffd600", "500": "#d9b600", "600": "#b39600" },
    },
    danger: {
        common: { light: "#781615", dark: "#eaabb6" },
        graded: { "300": "#e27a82", "400": "#d82822", "500": "#b82220", "600": "#981c1a" },
    },
};

function linearChannel(value: number): number {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function hexToOklab(hex: string): [number, number, number] {
    const { r, g, b } = hexToRgb(hex);
    const lr = linearChannel(r), lg = linearChannel(g), lb = linearChannel(b);
    const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
    const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
    const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
    return [
        0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
        1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
        0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
}

function deltaEOK(a: string, b: string): number {
    const x = hexToOklab(a), y = hexToOklab(b);
    return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

function interpolateHex(from: string, to: string, amount: number): string {
    const a = hexToRgb(from), b = hexToRgb(to);
    return rgbToHex(a.r + (b.r - a.r) * amount, a.g + (b.g - a.g) * amount, a.b + (b.b - a.b) * amount);
}

function semanticFillSurfaces(levels: SurfaceLevels, fill: string): string[] {
    return levels.flatMap((surface) => SEMANTIC_TEXT_ALPHA.map((alpha) => mix(surface, fill, alpha)));
}

function semanticTestSurfaces(levels: SurfaceLevels): string[] {
    const surfaces = new Set<string>(levels);
    const fills = Object.values(SEMANTIC_TEXT_STARTS).flatMap(({ graded }) => Object.values(graded));
    for (const surface of levels) {
        for (const fill of fills) {
            for (const alpha of SEMANTIC_TEXT_ALPHA) surfaces.add(mix(surface, fill, alpha));
        }
    }
    return [...surfaces];
}

function semanticLuminanceLimit(surfaces: readonly string[], isDark: boolean): number {
    const limits = surfaces.map((surface) => {
        const luminance = relativeLuminance(surface);
        return isDark
            ? SEMANTIC_TEXT_TARGET * (luminance + 0.05) - 0.05
            : (luminance + 0.05) / SEMANTIC_TEXT_TARGET - 0.05;
    });
    return isDark ? Math.max(...limits) : Math.min(...limits);
}

interface SemanticContrastFloor {
    luminance: number;
    minimum: number;
}

function contrastRatioFromLuminance(first: number, second: number): number {
    return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function meetsContrastOnLuminances(foreground: number, surfaces: readonly number[], minimum: number): boolean {
    return surfaces.every((surface) => contrastRatioFromLuminance(foreground, surface) >= minimum);
}

function semanticContrastFloors(start: string, surfaces: readonly string[]): SemanticContrastFloor[] {
    return surfaces.map((surface) => ({
        luminance: relativeLuminance(surface),
        minimum: Math.max(SEMANTIC_TEXT_TARGET, getContrastRatio(start, surface)),
    }));
}

function preservesContrastFloor(colorLuminance: number, floors: readonly SemanticContrastFloor[]): boolean {
    return floors.every(({ luminance, minimum }) => contrastRatioFromLuminance(colorLuminance, luminance) >= minimum);
}

function solveSemanticColor(start: string, surfaces: readonly string[], preserveSurfaces: readonly string[], isDark: boolean): string {
    const endpoint = isDark ? "#ffffff" : "#000000";
    const luminanceLimit = semanticLuminanceLimit(surfaces, isDark);
    const contrastFloors = semanticContrastFloors(start, preserveSurfaces);
    const surfaceLuminances = surfaces.map(relativeLuminance);
    let best: string | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    // Fixed 1/512 steps make search deterministic and bounded; validate each quantized result.
    for (let step = 0; step <= 512; step++) {
        const candidate = interpolateHex(start, endpoint, step / 512);
        const candidateLuminance = relativeLuminance(candidate);
        if (
            (isDark ? candidateLuminance >= luminanceLimit : candidateLuminance <= luminanceLimit) &&
            meetsContrastOnLuminances(candidateLuminance, surfaceLuminances, SEMANTIC_TEXT_TARGET) &&
            preservesContrastFloor(candidateLuminance, contrastFloors)
        ) {
            const distance = deltaEOK(candidate, start);
            if (distance < bestDistance) {
                best = candidate;
                bestDistance = distance;
            }
        }
    }
    if (!best) throw new Error(`No ${isDark ? "dark" : "light"} semantic foreground meets ${SEMANTIC_TEXT_TARGET}:1 for anchor ${start}.`);
    return best;
}

function solveGradedSemantic(
    family: SemanticTextFamily,
    levels: SurfaceLevels,
    isDark: boolean,
    additionalSurfaces: readonly string[] = [],
): Record<SemanticTextShade, string> {
    const shades: SemanticTextShade[] = ["300", "400", "500", "600"];
    type Candidate = { color: string; distance: number; lightness: number; a: number; b: number };
    type State = { cost: number; path: string[]; last: Candidate };
    const makeCandidates = (hueOffsets: readonly number[], saturationScales: readonly number[], lightnessStep: number) => shades.map((shade) => {
        const start = SEMANTIC_TEXT_STARTS[family].graded[shade];
        const { h, s } = hexToHsl(start);
        const options = new Map<string, Candidate>();
        const fill = SEMANTIC_TEXT_STARTS[family].graded[shade];
        // Each grade is checked against every actual surface and its matching
        // translucent pill fill, as rendered by the semantic pill contract.
        const gradeSurfaces = [...new Set([...levels, ...semanticFillSurfaces(levels, fill), ...additionalSurfaces])];
        const contrastFloors = semanticContrastFloors(start, gradeSurfaces);
        const luminanceLimit = semanticLuminanceLimit(gradeSurfaces, isDark);
        const surfaceLuminances = gradeSurfaces.map(relativeLuminance);
        for (const hueOffset of hueOffsets) {
            for (const saturationScale of saturationScales) {
                for (let step = 0; step <= 100 / lightnessStep; step++) {
                    const color = hslToHex((h + hueOffset + 360) % 360, saturationScale === 0 ? 0 : Math.min(100, s * saturationScale), step * lightnessStep);
                    const colorLuminance = relativeLuminance(color);
                    if (
                        (isDark ? colorLuminance >= luminanceLimit : colorLuminance <= luminanceLimit) &&
                        meetsContrastOnLuminances(colorLuminance, surfaceLuminances, SEMANTIC_TEXT_TARGET) &&
                        preservesContrastFloor(colorLuminance, contrastFloors)
                    ) {
                        const lab = hexToOklab(color);
                        const candidate = { color, distance: deltaEOK(color, start), lightness: lab[0], a: lab[1], b: lab[2] };
                        const existing = options.get(color);
                        if (!existing || candidate.distance < existing.distance) options.set(color, candidate);
                    }
                }
            }
        }
        if (!options.size) throw new Error(`No ${family}-${shade} foreground meets ${SEMANTIC_TEXT_TARGET}:1 without reducing source contrast.`);
        return [...options.values()];
    });
    const findBestPath = (candidates: Candidate[][]): State | null => {
        let states: State[] = candidates[0]!.map((candidate) => ({ cost: candidate.distance ** 2, path: [candidate.color], last: candidate }));
        for (let grade = 1; grade < shades.length; grade++) {
            const next: State[] = [];
            const orderedStates = states.slice().sort((first, second) => first.cost - second.cost);
            for (const candidate of candidates[grade]!) {
                for (const state of orderedStates) {
                    if (state.last.lightness < candidate.lightness + 0.04 || Math.hypot(state.last.a - candidate.a, state.last.b - candidate.b, state.last.lightness - candidate.lightness) < 0.04) continue;
                    next.push({ cost: state.cost + candidate.distance ** 2, path: [...state.path, candidate.color], last: candidate });
                    break;
                }
            }
            states = next;
            if (!states.length) return null;
        }
        return states.reduce((winner, state) => state.cost < winner.cost ? state : winner);
    };

    // Preserve familiar hue first. Then try achromatic candidates, which span
    // the full contrast-safe range without an arbitrary hue-offset boundary.
    let best = findBestPath(makeCandidates([-25, 0, 25], [0.7, 1, 1.3], 0.5));
    if (!best) best = findBestPath(makeCandidates([-120, -80, -40, 0, 40, 80, 120], [0.65, 1, 1.35], 0.5));
    if (!best) best = findBestPath(makeCandidates([0], [0], 0.5));
    if (!best) throw new Error(`No ordered ${family} grade palette meets ΔEOK ≥0.04 and ${SEMANTIC_TEXT_TARGET}:1.`);
    const result = Object.fromEntries(shades.map((shade, index) => [shade, best.path[index]!])) as Record<SemanticTextShade, string>;
    for (let index = 0; index < shades.length; index++) {
        const shade = shades[index]!;
        const color = result[shade];
        const start = SEMANTIC_TEXT_STARTS[family].graded[shade];
        const gradeSurfaces = [...new Set([...levels, ...semanticFillSurfaces(levels, start), ...additionalSurfaces])];
        const contrastFloors = semanticContrastFloors(start, gradeSurfaces);
        const colorLuminance = relativeLuminance(color);
        const surfaceLuminances = gradeSurfaces.map(relativeLuminance);
        if (!meetsContrastOnLuminances(colorLuminance, surfaceLuminances, SEMANTIC_TEXT_TARGET)) {
            throw new Error(`Quantized ${family}-${shades[index]} foreground failed ${SEMANTIC_TEXT_TARGET}:1 validation.`);
        }
        if (!preservesContrastFloor(colorLuminance, contrastFloors)) {
            throw new Error(`Quantized ${family}-${shade} foreground reduced source contrast.`);
        }
        if (index > 0) {
            const previous = result[shades[index - 1]!];
            if (hexToOklab(previous)[0] < hexToOklab(color)[0] + 0.04 || deltaEOK(previous, color) < 0.04) {
                throw new Error(`Quantized ${family} grade order or ΔEOK validation failed.`);
            }
        }
    }
    return result;
}

const semanticForegroundCache = new Map<string, SemanticForegrounds>();
const SEMANTIC_CACHE_LIMIT = 64;

/**
 * Solve common and graded semantic foreground colors against each actual palette surface
 * and all semantic fill grades composited at alpha .05/.10/.15/.20.
 * Security: quantized tokens pass exact contrast/source-floor checks (CWE-20); Big-O: O(F·G·H·Q·L·R + F·G·C²) time, O(G·C) space.
 * @param {PaletteColors} colors Palette anchors and optional dark surface.
 * @param {boolean} isDark Active theme.
 * @param {string|null} [paletteId=null] Palette identity, included in cache key.
 * @returns {SemanticForegrounds} Contrast-validated hex tokens.
 */
export function computeSemanticForegrounds(colors: PaletteColors, isDark: boolean, paletteId: string | null = null): SemanticForegrounds {
    const key = JSON.stringify([paletteId, isDark, colors]);
    const cached = semanticForegroundCache.get(key);
    if (cached) return cached;
    const levels = computeSurfaceLevelsForContrast(colors, isDark, paletteId);
    // Keep shipped Aumovio defaults byte-for-byte stable: their CSS foregrounds
    // were calibrated against every semantic fill, not only their own pill fill.
    const defaultPaletteSurfaces = paletteId === "aumovio-orange" ? semanticTestSurfaces(levels) : null;
    const result: SemanticForegrounds = { common: {} as SemanticForegrounds["common"], graded: {} as SemanticForegrounds["graded"] };
    for (const family of Object.keys(SEMANTIC_TEXT_STARTS) as SemanticTextFamily[]) {
        const start = SEMANTIC_TEXT_STARTS[family].common[isDark ? "dark" : "light"];
        result.common[family] = solveSemanticColor(start, defaultPaletteSurfaces ?? levels, levels, isDark);
        result.graded[family] = solveGradedSemantic(family, levels, isDark, defaultPaletteSurfaces ?? []);
    }
    if (semanticForegroundCache.size >= SEMANTIC_CACHE_LIMIT) semanticForegroundCache.delete(semanticForegroundCache.keys().next().value as string);
    semanticForegroundCache.set(key, result);
    return result;
}

/** Alpha of the deepest semantic icon-tile tint in use (warn /20). */
export const ICON_TILE_ALPHA = 0.2;
/** 3.0 + headroom for 8-bit rounding (same margin as BTN_TARGET_BORDER). */
export const ICON_TILE_TARGET = 3.3;

/**
 * Semantic families are never palette-shifted, so their icon glyph needs its own
 * solved token. `anchor` = the fixed -400 tint hue; `light` / `dark` = static
 * starting shades (success-700 / warn-700 / danger-500 and success-400 / warn-400 /
 * danger-300) that the solver only ever moves AWAY from the tile fill.
 */
export const SEMANTIC_ICON_ANCHORS = {
    success: { anchor: "#32cb70", light: "#1a703e", dark: "#32cb70" },
    warn: { anchor: "#ffd600", light: "#8c7600", dark: "#ffd600" },
    danger: { anchor: "#d82822", light: "#b82220", dark: "#e27a82" },
} as const;

export type SemanticIconFamily = keyof typeof SEMANTIC_ICON_ANCHORS;

/**
 * Pure solver for --success-icon / --warn-icon / --danger-icon. Each glyph is
 * >= ICON_TILE_TARGET:1 against its own -400 tint (alpha ICON_TILE_ALPHA, the
 * deepest in use) composited over the palette's worst-case surface, which also
 * guarantees it on the bare surface and on every shallower tint.
 * Security: CWE-20 n/a (internal constants only). Big-O: O(1) (3 families, bounded L-step loop).
 *
 * @param {PaletteColors} colors
 * @param {boolean} isDark
 * @param {string|null} [paletteId=null]
 * @returns {Record<"success"|"warn"|"danger", string>} hex per family
 */
export function computeSemanticIcons(colors: PaletteColors, isDark: boolean, paletteId: string | null = null): Record<SemanticIconFamily, string> {
    const surface = computeSurfaceForContrast(colors, isDark, paletteId);
    const out = {} as Record<SemanticIconFamily, string>;
    for (const family of Object.keys(SEMANTIC_ICON_ANCHORS) as SemanticIconFamily[]) {
        const s = SEMANTIC_ICON_ANCHORS[family];
        const fill = mix(surface, s.anchor, ICON_TILE_ALPHA);
        const start = isDark ? s.dark : s.light;
        out[family] = getContrastRatio(start, fill) >= ICON_TILE_TARGET ? start : isDark ? lightenToContrast(start, fill, ICON_TILE_TARGET) : darkenToContrast(start, fill, ICON_TILE_TARGET);
    }
    return out;
}

/**
 * Worst-case reference surface for text/icon contrast: the surface level a
 * foreground can sit on that gives it the LEAST contrast (lightest level in dark
 * mode, darkest in light mode). Solving against it guarantees the ratio on every
 * elevation level the palette actually renders.
 * @param {string[]} levels five surface hexes (elevation 0..4)
 * @param {boolean} isDark
 * @returns {string}
 */
export function worstCaseSurface(levels: readonly string[], isDark: boolean): string {
    const byLum = [...levels].sort((a, b) => relativeLuminance(a) - relativeLuminance(b));
    return (isDark ? byLum[byLum.length - 1] : byLum[0]) as string;
}

// ── Scale generation ──────────────────────────────────────────────────────────

const WHITE = "#ffffff";
const BLACK = "#000000";

/**
 * Generate an 11-shade scale from a single base colour (the "400" anchor).
 * Deterministic — same baseHex always returns the same object.
 *
 * @param {string} baseHex — e.g. "#ff4208"
 * @returns {{ "50":string, "100":string, …, "950":string }}
 */
export function generateScale(baseHex: string): Record<Shade, string> {
    const hex = baseHex.toLowerCase();
    return {
        50: mix(hex, WHITE, 0.96),
        100: mix(hex, WHITE, 0.82),
        200: mix(hex, WHITE, 0.64),
        300: mix(hex, WHITE, 0.4),
        400: hex,
        500: mix(hex, BLACK, 0.14),
        600: mix(hex, BLACK, 0.3),
        700: mix(hex, BLACK, 0.46),
        800: mix(hex, BLACK, 0.62),
        900: mix(hex, BLACK, 0.77),
        950: mix(hex, BLACK, 0.87),
    };
}

// ── Custom palette derivation ─────────────────────────────────────────────────

/**
 * Derive a complete, self-contained palette from a single picked hex.
 *
 * Returns the five light-mode anchors (deterministic HSL hue rotation) PLUS the
 * three dark-mode anchors (darkSurface / darkText / darkMuted) so the custom
 * palette generates its own dark theme exactly like the named palettes do —
 * instead of inheriting the dark surfaces of whichever named palette was
 * selected before it. The dark anchors are derived from the primary hue so the
 * dark background carries a whisper of the chosen colour.
 *
 * @param {string} primaryHex
 * @returns {{ primary, secondary, blue, turquoise, yellow, darkSurface, darkText, darkMuted }}
 */
export function generateCustomColors(primaryHex: string): Required<PaletteColors> {
    const { h, s, l } = hexToHsl(primaryHex.toLowerCase());
    const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));
    const sat = clamp(s, 35, 90);
    const lit = clamp(l, 30, 62);
    // Greys/near-blacks have no hue to stay analogous to, so their secondary stays grey too.
    const secondarySat = s < 10 ? s : clamp(sat * 1.05, 35, 90);
    return {
        primary: primaryHex.toLowerCase(),
        // Analogous (+25°), slightly deeper: keeps primary→secondary gradients in one colour family.
        secondary: hslToHex((h + 25) % 360, secondarySat, clamp(lit * 0.85, 25, 55)),
        blue: hslToHex((h + 205) % 360, clamp(sat * 0.95, 35, 85), clamp(lit * 0.95, 28, 58)),
        turquoise: hslToHex((h + 170) % 360, clamp(sat * 0.9, 30, 80), clamp(lit * 1.05, 30, 62)),
        yellow: hslToHex((h + 50) % 360, clamp(sat * 0.8, 30, 75), clamp(lit * 1.15, 35, 68)),
        // Dark-mode anchors — mirror the structure of the named palettes:
        //   darkSurface = very dark, lightly hue-tinted background (L ~7)
        //   darkText    = near-white, faintly tinted body text (L ~88)
        //   darkMuted   = mid-tone border / secondary colour (L ~34)
        darkSurface: hslToHex(h, clamp(s * 0.25, 8, 22), 7),
        darkText: hslToHex(h, clamp(s * 0.15, 4, 14), 88),
        darkMuted: hslToHex(h, clamp(s * 0.4, 12, 38), 34),
    };
}

// ── Runtime CSS variable application ─────────────────────────────────────────

const SHADES: readonly Shade[] = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];

/**
 * Override all five colour families on :root.
 * Affects every Tailwind utility that references these CSS variables
 * (bg-orange-400, text-purple-400, border-blue-300, …).
 *
 * For named palettes (those supplying darkSurface/darkText/darkMuted), also
 * injects --surface, --text, and --text-muted keyed to the current colour
 * scheme. Brand and custom palettes lack those keys; the variables are cleared
 * so CSS dark: variants take over unchanged.
 *
 * @param {{ primary, secondary, blue, turquoise, yellow, darkSurface?, darkText?, darkMuted? }} colors
 * @param {boolean} [isDark=false]
 * @param {string|null} [paletteId=null]
 * @returns {boolean} Whether the palette was applied; false preserves current inline values.
 */
export function applyPaletteVars(colors: PaletteColors, isDark: boolean = false, paletteId: string | null = null): boolean {
    let semanticForegrounds: SemanticForegrounds;
    try {
        semanticForegrounds = computeSemanticForegrounds(colors, isDark, paletteId);
    } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        console.error(`[palette] Refusing ${paletteId ?? "unnamed"} palette for ${isDark ? "dark" : "light"} theme: ${detail}`);
        return false;
    }
    const { primary, secondary, blue, turquoise, yellow, darkSurface, darkText, darkMuted } = colors;
    const root = document.documentElement;

    function applyFamily(famNames: string[], anchor: string): { r: number; g: number; b: number } {
        const scale = generateScale(anchor);
        for (const shade of SHADES) {
            for (const fam of famNames) {
                root.style.setProperty(`--color-${fam}-${shade}`, scale[shade]);
            }
        }
        const { r, g, b } = hexToRgb(anchor);
        return { r, g, b };
    }

    const pRgb = applyFamily(["orange", "primary"], primary);
    const sRgb = applyFamily(["purple", "secondary"], secondary);
    const bRgb = applyFamily(["blue"], blue);
    applyFamily(["turquoise"], turquoise);
    applyFamily(["yellow"], yellow);

    root.style.setProperty("--glow-orange", `0 8px 28px rgba(${pRgb.r}, ${pRgb.g}, ${pRgb.b}, 0.3)`);
    root.style.setProperty("--glow-purple", `0 8px 28px rgba(${sRgb.r}, ${sRgb.g}, ${sRgb.b}, 0.28)`);
    root.style.setProperty("--glow-blue", `0 8px 28px rgba(${bRgb.r}, ${bRgb.g}, ${bRgb.b}, 0.28)`);

    // ── Gradient button tokens ────────────────────────────────────────────────
    root.style.setProperty("--color-gradient-from", primary);
    root.style.setProperty("--color-gradient-to", secondary);
    // Gradient buttons are small — the midpoint colour dominates perceived contrast.
    root.style.setProperty("--color-gradient-text", pickOnColor(mix(primary, secondary, 0.5)).text);

    // ── Zone-adaptive chrome foreground tokens ────────────────────────────────
    // The chrome gradient has two zones: left 60% = primary (from), right = secondary (to).
    // White must never be hardcoded on chrome — pale palettes make it invisible.
    const chrome = computeChromeTokens(primary, secondary, isDark);
    for (const [end, bundle] of Object.entries(chrome)) {
        root.style.setProperty(`--chrome-${end}-text`, bundle.text);
        root.style.setProperty(`--chrome-${end}-text-muted`, bundle.textMuted);
        root.style.setProperty(`--chrome-${end}-text-faint`, bundle.textFaint);
        root.style.setProperty(`--chrome-${end}-hover-bg`, bundle.hoverBg);
        root.style.setProperty(`--chrome-${end}-hover-text`, bundle.hoverText);
        root.style.setProperty(`--chrome-${end}-border`, bundle.border);
        root.style.setProperty(`--chrome-${end}-glass-bg`, bundle.glassBg);
        root.style.setProperty(`--chrome-${end}-glass-border`, bundle.glassBorder);
        root.style.setProperty(`--chrome-${end}-ring`, bundle.ring);
    }
    root.dataset.chromeFrom = chrome.from.tone;
    root.dataset.chromeTo = chrome.to.tone;

    // ── On-fill text tokens (solid accent fills) ──────────────────────────────
    root.style.setProperty("--on-accent-text", pickOnColor(primary).text);
    root.style.setProperty("--on-secondary-text", pickOnColor(secondary).text);

    // ── Derived interaction tokens ────────────────────────────────────────────
    // These are computed here so all consumers can reference CSS variables
    // instead of hard-coding rgba(palette.primary, ...) in component classes.
    root.style.setProperty("--accent", primary);
    root.style.setProperty("--accent-subtle", `rgba(${pRgb.r},${pRgb.g},${pRgb.b},0.08)`);
    root.style.setProperty("--accent-muted", `rgba(${pRgb.r},${pRgb.g},${pRgb.b},0.40)`);
    root.style.setProperty("--accent-on-dark", lightenToLuminance(primary));
    root.style.setProperty("--shadow-tint", `rgba(${pRgb.r},${pRgb.g},${pRgb.b},0.04)`);
    // Consumed for text on solid primary fills (not the gradient) — see --color-gradient-text for that.
    root.style.setProperty("--text-on-accent", pickOnColor(primary).text);
    if (isDark && darkMuted) {
        const { r: mr, g: mg, b: mb } = hexToRgb(darkMuted);
        root.style.setProperty("--border-subtle", `rgba(${mr},${mg},${mb},0.25)`);
    } else {
        root.style.setProperty("--border-subtle", "rgba(0,0,0,0.08)");
    }

    // ── Palette-aware tint source ─────────────────────────────────────────────
    // Named palettes with problematic primaries (screaming pink, near-black,
    // near-white, dingy yellow) use an alternate colour from their palette as
    // the tint source so the light-mode background feels intentional and calm.
    const tintSource = getTintSource(paletteId, colors);
    const tintHex = generateTint50(tintSource);
    const tintHexAlt = generateTint30(tintSource);

    // ── Surface elevation ladder ──────────────────────────────────────────────
    const isBrand = paletteId !== null && ["aumovio-orange", "aumovio-purple"].includes(paletteId);
    const BRAND_DARK: SurfaceLevels = ["#0d0d14", "#141520", "#1a1d2c", "#222538", "#2a2d44"];
    const BRAND_LIGHT: SurfaceLevels = ["#ffffff", "#fafafa", "#f5f5f5", "#f0f0f0", "#ffffff"];
    let surfaceLevels: SurfaceLevels | null = null;

    if (isDark) {
        if (darkSurface) {
            surfaceLevels = generateDarkElevation(darkSurface);
            root.style.setProperty("--surface-0", surfaceLevels[0]);
            root.style.setProperty("--surface-1", surfaceLevels[1]);
            root.style.setProperty("--surface-2", surfaceLevels[2]);
            root.style.setProperty("--surface-3", surfaceLevels[3]);
            root.style.setProperty("--surface-4", surfaceLevels[4]);
        }
    } else {
        if (!isBrand) {
            surfaceLevels = generateLightElevation(tintSource);
            root.style.setProperty("--surface-0", surfaceLevels[0]);
            root.style.setProperty("--surface-1", surfaceLevels[1]);
            root.style.setProperty("--surface-2", surfaceLevels[2]);
            root.style.setProperty("--surface-3", surfaceLevels[3]);
            root.style.setProperty("--surface-4", surfaceLevels[4]);
        }
    }
    root.style.setProperty("--border-elevation", computeElevationBorder(isDark, tintSource));

    // Surface level fallbacks (brand palette uses CSS defaults, not JS-injected)
    const levels = surfaceLevels ?? (isDark ? BRAND_DARK : BRAND_LIGHT);
    const mode: ThemeMode = isDark ? "dark" : "light";

    // ── Card surface border token — Fix 1 (QA) ───────────────────────────────
    // Provides a visible delineating border for tinted card surfaces that are
    // indistinguishable from the page background in washed-out palettes.
    // When surface-to-white contrast < 1.25:1, opacity is raised to 0.22 so
    // cards are clearly separated from the page; otherwise stays at 0.04 (subtle).
    if (!isDark && surfaceLevels) {
        const surfaceVsWhite = getContrastRatio(surfaceLevels[1], "#ffffff");
        const opacity = surfaceVsWhite < 1.25 ? 0.22 : 0.04;
        root.style.setProperty("--color-card-surface-border", `rgba(${pRgb.r},${pRgb.g},${pRgb.b},${opacity})`);
    } else {
        root.style.setProperty("--color-card-surface-border", isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.04)");
    }

    // ── Active state tokens ───────────────────────────────────────────────────
    const navActive = computeActiveState(primary, levels[3], mode);
    const sideActive = computeActiveState(primary, levels[2], mode);

    // Fix 3 (QA): Dark mode hover must use a guaranteed-visible white tint (10%)
    // rather than a low-opacity accent tint (~5%) which blends into dark surfaces
    // for low-chroma palettes. 28 of 36 palettes failed this check in QA.
    const hoverBg = isDark ? "rgba(255,255,255,0.10)" : `${navActive.text}0A`;
    // Fix 3: Left border indicator on hover — palette-independent positional cue.
    // Half-opacity active border ensures hover is visually subordinate to active.
    const hoverBorder = isDark ? `${navActive.border}80` : "transparent";

    // Fix 2+4 (QA): Foreground accent guaranteed ≥ 4.5:1 contrast on the surface.
    // Use text-(--accent-foreground) for breadcrumbs, icons, inline accent text
    // instead of text-orange-400 which is the raw palette anchor (may be too light).
    // GAP FIX: solve against the WORST-CASE surface the foreground can sit on
    // (darkest light surface / lightest dark surface), not white / elevation 2.
    // Tinted light palettes (L 0.80-0.90) dropped --accent-foreground to ~4.0.
    const surfaceForContrast = worstCaseSurface(levels, isDark);
    const accentForeground = isDark ? lightenToContrast(primary, surfaceForContrast, 4.5) : darkenToContrast(primary, surfaceForContrast, 4.5);

    // Fix 4 (QA): Icon-specific accent with relaxed 3:1 threshold (WCAG non-text minimum).
    // Preserves more hue character than accentForeground while ensuring visibility.
    const accentIcon = isDark ? lightenToContrast(primary, surfaceForContrast, 3.0) : darkenToContrast(primary, surfaceForContrast, 3.0);

    root.style.setProperty("--nav-active-text", navActive.text);
    root.style.setProperty("--nav-active-bg", navActive.bg);
    root.style.setProperty("--nav-active-border", navActive.border);
    root.style.setProperty("--side-active-text", sideActive.text);
    root.style.setProperty("--side-active-bg", sideActive.bg);
    root.style.setProperty("--side-active-border", sideActive.border);
    root.style.setProperty("--nav-hover-bg", hoverBg);
    root.style.setProperty("--side-hover-bg", hoverBg);
    root.style.setProperty("--nav-hover-border", hoverBorder);
    root.style.setProperty("--side-hover-border", hoverBorder);
    root.style.setProperty("--accent-foreground", accentForeground);
    root.style.setProperty("--accent-icon", accentIcon);
    // Semantic icon-tile glyphs (success/warn/danger are never palette-shifted).
    const semanticIcons = computeSemanticIcons(colors, isDark, paletteId);
    for (const family of Object.keys(semanticIcons) as SemanticIconFamily[]) {
        root.style.setProperty(`--${family}-icon`, semanticIcons[family]);
    }
    for (const family of Object.keys(semanticForegrounds.common) as SemanticTextFamily[]) {
        root.style.setProperty(`--${family}-foreground`, semanticForegrounds.common[family]);
        for (const shade of Object.keys(semanticForegrounds.graded[family]) as SemanticTextShade[]) {
            root.style.setProperty(`--${family}-foreground-${shade}`, semanticForegrounds.graded[family][shade]);
        }
    }
    // Binary white/black foreground for a solid --accent-icon fill (e.g. Access
    // Control permission chips). Computed against accentIcon itself, NOT primary —
    // --on-accent-text is wrong here because accentIcon is a lightness-adjusted
    // (≥3:1) derivative of primary and can cross the white/black pick threshold
    // independently of the raw primary anchor.
    root.style.setProperty("--on-accent-icon-text", pickOnColor(accentIcon).text);

    // Shared resting border: dark mode keeps grey-500 but lightens it on lighter dark surfaces so it stays >=3:1;
    // light mode uses the owner's soft grey-300 from index.css.
    if (isDark) root.style.setProperty("--field-border", lightenToContrast("#787878", surfaceForContrast, 3.1));
    else root.style.removeProperty("--field-border");

    // ── Button tokens ──────────────────────────────────────────────────────────
    // Brand buttons are TINTED (modelled on the role badge): a light tint of the
    // palette colour + dark accent label in light mode, a dark tint + light label
    // in dark mode; the BORDER carries WCAG 1.4.11 (>=3:1 vs the worst-case surface,
    // darker than the surface in light / lighter in dark = owner direction).
    // Labels are solved against the DEEPEST (hover) tint composited on the
    // worst-case surface, so rest and hover both clear 4.5:1.
    const BTN_TARGET_TEXT = 4.6; // 4.5 + headroom for 8-bit rounding
    const BTN_TARGET_BORDER = 3.3; // 3.0 + headroom
    const tintAlpha = isDark ? 0.18 : 0.12;
    const tintAlphaHover = isDark ? 0.3 : 0.22;
    const btnFamilies: [string, string, { r: number; g: number; b: number }][] = [
        ["primary", primary, pRgb],
        ["accent", secondary, sRgb],
    ];
    for (const [name, anchor, rgb] of btnFamilies) {
        const deepest = mix(surfaceForContrast, anchor, tintAlphaHover);
        root.style.setProperty(`--btn-${name}-tint`, `rgba(${rgb.r},${rgb.g},${rgb.b},${tintAlpha})`);
        root.style.setProperty(`--btn-${name}-tint-hover`, `rgba(${rgb.r},${rgb.g},${rgb.b},${tintAlphaHover})`);
        root.style.setProperty(`--btn-${name}-fg`, isDark ? lightenToContrast(anchor, deepest, BTN_TARGET_TEXT) : darkenToContrast(anchor, deepest, BTN_TARGET_TEXT));
        root.style.setProperty(`--btn-${name}-border`, isDark ? lightenToContrast(anchor, surfaceForContrast, BTN_TARGET_BORDER) : darkenToContrast(anchor, surfaceForContrast, BTN_TARGET_BORDER));
    }
    // Solid fills (gradient button stops, outline hover). Label follows the app-wide text-on-fill
    // rule (pickOnColor: strong/dark fill -> white, light fill -> ink), then the stops are solved
    // so that label is >=4.5:1. Light mode: white on a darkened anchor.
    const BTN_INK = "#1a1a1a";
    let solidOn = "#ffffff";
    let solidPrimary = darkenToContrast(primary, "#ffffff", BTN_TARGET_TEXT);
    let solidAccent = darkenToContrast(secondary, "#ffffff", BTN_TARGET_TEXT);
    if (isDark) {
        // Dark mode: lift too-dark anchors until the fill is visible (>=3:1) on the card surface first.
        const btnSurface = levels[2];
        const visible = (hex: string): string => (getContrastRatio(hex, btnSurface) >= 3 ? hex : lightenToContrast(hex, btnSurface, 3.0));
        const vPrimary = visible(primary);
        const vAccent = visible(secondary);
        const wPrimary = darkenToContrast(vPrimary, "#ffffff", BTN_TARGET_TEXT);
        const wAccent = darkenToContrast(vAccent, "#ffffff", BTN_TARGET_TEXT);
        const whiteKeepsVisible = getContrastRatio(wPrimary, btnSurface) >= 3 && getContrastRatio(wAccent, btnSurface) >= 3;
        if (pickOnColor(vPrimary).text === "#ffffff" && whiteKeepsVisible) {
            solidPrimary = wPrimary;
            solidAccent = wAccent;
        } else {
            solidOn = BTN_INK;
            solidPrimary = lightenToContrast(vPrimary, BTN_INK, BTN_TARGET_TEXT);
            solidAccent = lightenToContrast(vAccent, BTN_INK, BTN_TARGET_TEXT);
        }
    }
    root.style.setProperty("--btn-primary-bg", solidPrimary);
    root.style.setProperty("--btn-primary-on", solidOn);
    root.style.setProperty("--btn-accent-bg", solidAccent);
    root.style.setProperty("--btn-accent-on", solidOn);
    // Hover moves the fill away from its label so contrast never drops (darken under white, lighten under ink).
    root.style.setProperty("--btn-solid-hover-brightness", solidOn === "#ffffff" ? "0.92" : "1.08");

    // ── Gradient clip-text stops (display headings) ───────────────────────────
    // Both stops guaranteed ≥ 3:1 (WCAG large/bold text) against the content surface,
    // otherwise pastel palettes render invisible gradient headings on white.
    const headingSurface = isDark ? levels[0] : surfaceForContrast;
    const gradTextFrom = isDark ? lightenToContrast(primary, headingSurface, 3.0) : darkenToContrast(primary, headingSurface, 3.0);
    const gradTextTo = isDark ? lightenToContrast(secondary, headingSurface, 3.0) : darkenToContrast(secondary, headingSurface, 3.0);
    root.style.setProperty("--gradient-text-from", gradTextFrom);
    root.style.setProperty("--gradient-text-to", gradTextTo);

    // ── Secondary-family accessible foreground (Button accent variant etc.) ──
    const secondaryForeground = isDark ? lightenToContrast(secondary, surfaceForContrast, 4.5) : darkenToContrast(secondary, surfaceForContrast, 4.5);
    root.style.setProperty("--secondary-foreground", secondaryForeground);

    // ── Family foregrounds — ≥4.5:1 readable text for the three auxiliary palette
    // families (blue/turquoise/yellow). Mirrors --accent-foreground/--secondary-foreground
    // so text-blue-400 / text-turquoise-400 / text-yellow-400 style usages that need to
    // sit as readable TEXT on a surface have a contrast-safe token, since applyFamily()
    // above overrides these three families' full 11-shade scales just like orange/purple.
    // --on-<fam>-text is the binary white/black foreground for a SOLID fill of that
    // family (mirrors --on-accent-icon-text) — computed from the raw anchor via
    // pickOnColor, so it is mode-independent (same value in light and dark).
    const famAnchors = { blue, turquoise, yellow };
    for (const [fam, anchor] of Object.entries(famAnchors)) {
        const famFg = isDark ? lightenToContrast(anchor, surfaceForContrast, 4.5) : darkenToContrast(anchor, surfaceForContrast, 4.5);
        root.style.setProperty(`--${fam}-foreground`, famFg);
        root.style.setProperty(`--on-${fam}-text`, pickOnColor(anchor).text);
    }

    // Fix (QA — dark-mode nav legibility): per-group palette families.
    // The sidebar gives each nav group its own hue (Finance=yellow, Records=blue,
    // Management=purple/secondary, …). Those GROUP_COLOR_MAP entries previously
    // used the raw -400 anchor for dots and active text, which is invisible in
    // dark mode when a palette's family anchor is near-black (e.g. Toasted Copper
    // yellow #3a2824, secondary #42342f → invisible Finance/Management dots and
    // an unreadable active item). Compute contrast-safe per-family colours against
    // the sidebar surface, mirroring the primary (--side-active-*). Palette-agnostic.
    const sidebarSurface = levels[2];
    const navGroupFamilies = { purple: secondary, blue, yellow, turquoise };
    for (const [fam, anchor] of Object.entries(navGroupFamilies)) {
        const fa = computeActiveState(anchor, sidebarSurface, mode);
        root.style.setProperty(`--side-${fam}-text`, fa.text);
        root.style.setProperty(`--side-${fam}-bg`, fa.bg);
    }

    // ── Status colour tokens ──────────────────────────────────────────────────
    // Computed against surface-0 (content area — where most statuses appear).
    const statusSurface = levels[0];
    Object.entries(STATUS_HUES).forEach(([status, { hue, saturation }]) => {
        const sc = computeStatusColor(hue, saturation, statusSurface, mode);
        root.style.setProperty(`--status-${status}-bg`, sc.bg);
        root.style.setProperty(`--status-${status}-base`, sc.base);
        root.style.setProperty(`--status-${status}-text`, sc.text);
    });

    // ── Palette-aware surface colours ─────────────────────────────────────────
    // Dark surfaces are tinted with the secondary colour's hue at dramatically
    // reduced saturation so the background feels cohesive without being garish.
    // Cool hues (teal, blue, purple — H 170-300) get a visible tint; warm hues
    // (red, orange, pink — outside that range) stay near-neutral.
    const { h: sh, s: ss } = hexToHsl(secondary);
    const warmFactor = sh >= 170 && sh <= 300 ? 1.0 : sh > 300 || sh < 30 ? 0.25 : 0.55;
    const dSat = Math.min(ss * warmFactor * 0.24, 20);
    root.style.setProperty("--palette-surface-dark", hslToHex(sh, dSat, 5));
    root.style.setProperty("--palette-surface-2-dark", hslToHex(sh, dSat * 1.25, 10));
    root.style.setProperty("--palette-surface-3-dark", hslToHex(sh, dSat * 1.5, 15));

    // Light surfaces: use the tint source (override-aware) so the page
    // background is always comfortable — never a screaming pink or muddy yellow.
    root.style.setProperty("--palette-surface-light", tintHex);
    root.style.setProperty("--palette-surface-2-light", mix(tintHex, "#f0f0f0", 0.35));
    root.style.setProperty("--palette-surface-3-light", "#f0f0f0");

    // ── Semantic dark-mode overrides ──────────────────────────────────────────
    // Set when a named palette supplies explicit dark-mode anchors so that
    // --bg-surface, --bg-surface-2, --text-primary, and --text-muted in the
    // [data-theme=dark] CSS block resolve to palette-specific values instead
    // of the brand defaults.  Brand palettes (no dark keys) and the custom
    // palette clear these variables so the existing fallback chain in
    // index.css takes over unchanged.
    //
    // In light mode, named palettes also receive HSL-derived tints so every
    // surface has a whisper of the palette's primary colour instead of plain
    // white.
    if (darkSurface && darkText && darkMuted) {
        if (isDark) {
            root.style.setProperty("--color-dark-surface", darkSurface);
            root.style.setProperty("--color-dark-text", darkText);
            root.style.setProperty("--color-dark-muted", darkMuted);
            // Elevated surface (navbar/sidebar header): 6 % lighter than darkSurface
            const { h: dh, s: ds, l: dl } = hexToHsl(darkSurface);
            root.style.setProperty("--color-dark-surface-elevated", hslToHex(dh, ds, Math.min(dl + 6, 28)));
            root.style.removeProperty("--color-light-surface");
            root.style.removeProperty("--color-light-surface-alt");
        } else {
            root.style.removeProperty("--color-dark-surface");
            root.style.removeProperty("--color-dark-text");
            root.style.removeProperty("--color-dark-muted");
            root.style.removeProperty("--color-dark-surface-elevated");
            root.style.setProperty("--color-light-surface", tintHex);
            root.style.setProperty("--color-light-surface-alt", tintHexAlt);
        }
    } else {
        root.style.removeProperty("--color-dark-surface");
        root.style.removeProperty("--color-dark-text");
        root.style.removeProperty("--color-dark-muted");
        root.style.removeProperty("--color-dark-surface-elevated");
        root.style.removeProperty("--color-light-surface");
        root.style.removeProperty("--color-light-surface-alt");
    }

    // ── Palette-aware text colour tokens ──────────────────────────────────────
    // tintSource and tintHex are computed earlier in this function — reuse them.
    if (isDark) {
        if (darkSurface && darkText && darkMuted) {
            root.style.setProperty("--text-primary", darkText);
            root.style.setProperty("--text-secondary", computeDarkSecondaryText(darkMuted));
            root.style.removeProperty("--text-tertiary"); // CSS uses opacity on darkMuted
            const accentTxt = computeAccentText(primary, darkSurface, "dark");
            root.style.setProperty("--text-accent", accentTxt);
            root.style.setProperty("--text-accent-hover", lighten(accentTxt, 12));
        } else {
            // Brand/custom palette — clear overrides so CSS [data-theme=dark] defaults take over
            root.style.removeProperty("--text-primary");
            root.style.removeProperty("--text-secondary");
            root.style.removeProperty("--text-tertiary");
            root.style.removeProperty("--text-accent");
            root.style.removeProperty("--text-accent-hover");
        }
    } else {
        const lt = computeLightTextColors(tintSource);
        root.style.setProperty("--text-primary", lt.primary);
        root.style.setProperty("--text-secondary", lt.secondary);
        root.style.setProperty("--text-tertiary", lt.tertiary);
        const accentTxt = computeAccentText(primary, tintHex, "light");
        root.style.setProperty("--text-accent", accentTxt);
        root.style.setProperty("--text-accent-hover", darken(accentTxt, 12));
    }
    return true;
}

/** Remove all inline overrides, restoring the @theme stylesheet values. */
export function clearPaletteVars() {
    const root = document.documentElement;
    const families = ["orange", "primary", "purple", "secondary", "blue", "turquoise", "yellow"];
    for (const fam of families) {
        for (const shade of SHADES) {
            root.style.removeProperty(`--color-${fam}-${shade}`);
        }
    }
    root.style.removeProperty("--glow-orange");
    root.style.removeProperty("--glow-purple");
    root.style.removeProperty("--glow-blue");
    root.style.removeProperty("--color-gradient-from");
    root.style.removeProperty("--color-gradient-to");
    root.style.removeProperty("--color-gradient-text");
    // ── Zone-adaptive chrome foreground tokens ────────────────────────────────
    for (const end of ["from", "to"]) {
        ["text", "text-muted", "text-faint", "hover-bg", "hover-text", "border", "glass-bg", "glass-border", "ring"].forEach((suffix) => root.style.removeProperty(`--chrome-${end}-${suffix}`));
    }
    delete root.dataset.chromeFrom;
    delete root.dataset.chromeTo;
    root.style.removeProperty("--on-accent-text");
    root.style.removeProperty("--on-secondary-text");
    root.style.removeProperty("--on-accent-icon-text");
    root.style.removeProperty("--field-border");
    root.style.removeProperty("--btn-solid-hover-brightness");
    for (const n of ["primary", "accent"]) for (const t of ["tint", "tint-hover", "fg", "border", "bg", "on"]) root.style.removeProperty(`--btn-${n}-${t}`);
    root.style.removeProperty("--gradient-text-from");
    root.style.removeProperty("--gradient-text-to");
    root.style.removeProperty("--secondary-foreground");
    // ── Family foregrounds (blue/turquoise/yellow) ────────────────────────────
    for (const fam of ["blue", "turquoise", "yellow"]) {
        root.style.removeProperty(`--${fam}-foreground`);
        root.style.removeProperty(`--on-${fam}-text`);
    }
    root.style.removeProperty("--palette-surface-dark");
    root.style.removeProperty("--palette-surface-2-dark");
    root.style.removeProperty("--palette-surface-3-dark");
    root.style.removeProperty("--palette-surface-light");
    root.style.removeProperty("--palette-surface-2-light");
    root.style.removeProperty("--palette-surface-3-light");
    root.style.removeProperty("--color-dark-surface");
    root.style.removeProperty("--color-dark-text");
    root.style.removeProperty("--color-dark-muted");
    root.style.removeProperty("--color-dark-surface-elevated");
    root.style.removeProperty("--color-light-surface");
    root.style.removeProperty("--color-light-surface-alt");
    root.style.removeProperty("--accent");
    root.style.removeProperty("--accent-subtle");
    root.style.removeProperty("--accent-muted");
    root.style.removeProperty("--accent-on-dark");
    root.style.removeProperty("--shadow-tint");
    root.style.removeProperty("--border-subtle");
    root.style.removeProperty("--text-on-accent");
    root.style.removeProperty("--text-primary");
    root.style.removeProperty("--text-secondary");
    root.style.removeProperty("--text-tertiary");
    root.style.removeProperty("--text-accent");
    root.style.removeProperty("--text-accent-hover");
    // ── Surface elevation ─────────────────────────────────────────────────────
    for (let i = 0; i <= 4; i++) root.style.removeProperty(`--surface-${i}`);
    root.style.removeProperty("--border-elevation");

    // ── Active state tokens ───────────────────────────────────────────────────
    [
        "--nav-active-text",
        "--nav-active-bg",
        "--nav-active-border",
        "--side-active-text",
        "--side-active-bg",
        "--side-active-border",
        "--nav-hover-bg",
        "--side-hover-bg",
        "--nav-hover-border",
        "--side-hover-border",
        "--accent-foreground",
        "--accent-icon",
        "--success-icon",
        "--warn-icon",
        "--danger-icon",
        "--color-card-surface-border",
        "--side-purple-text",
        "--side-purple-bg",
        "--side-blue-text",
        "--side-blue-bg",
        "--side-yellow-text",
        "--side-yellow-bg",
        "--side-turquoise-text",
        "--side-turquoise-bg",
    ].forEach((v) => root.style.removeProperty(v));
    for (const family of ["success", "warn", "danger"] as const) {
        root.style.removeProperty(`--${family}-foreground`);
        for (const shade of ["300", "400", "500", "600"] as const) root.style.removeProperty(`--${family}-foreground-${shade}`);
    }

    // ── Status colour tokens ──────────────────────────────────────────────────
    ["success", "warning", "danger", "info", "neutral"].forEach((s) => {
        ["bg", "base", "text"].forEach((l) => root.style.removeProperty(`--status-${s}-${l}`));
    });
}

// ── Palette registry ──────────────────────────────────────────────────────────

/** Named palettes (anchors + optional dark-mode surfaces) plus the user-driven "custom" entry. */
export const PALETTES: Palette[] = [
    // ── Brand ─────────────────────────────────────────────────────────────────
    {
        id: "aumovio-orange",
        name: "Aumovio Orange",
        colors: {
            primary: "#ff4208",
            secondary: "#4827af",
            blue: "#18a9e7",
            turquoise: "#12caae",
            yellow: "#cec43a",
        },
    },
    {
        id: "aumovio-purple",
        name: "Aumovio Purple",
        colors: {
            primary: "#4827af",
            secondary: "#ff4208",
            blue: "#7c3aed",
            turquoise: "#a78bfa",
            yellow: "#e879f9",
        },
    },

    // ── Named (dark-mode-extended) ────────────────────────────────────────────

    {
        id: "skydive",
        name: "Skydive",
        colors: {
            primary: "#434645",
            secondary: "#4c7a82",
            blue: "#1c6870",
            turquoise: "#114751",
            yellow: "#112328",
            darkSurface: "#0a1214",
            darkText: "#c2d8dc",
            darkMuted: "#3a5a62",
        },
    },
    {
        id: "the-divine",
        name: "Toasted Copper",
        colors: {
            primary: "#7b5235",
            secondary: "#42342f",
            blue: "#fbc27b",
            turquoise: "#cbdbe2",
            yellow: "#3a2824",
            darkSurface: "#1a120d",
            darkText: "#f0dcc8",
            darkMuted: "#6b4d38",
        },
    },
    {
        id: "too-much",
        name: "Crimson Orchid",
        colors: {
            primary: "#ab648f",
            secondary: "#e41144",
            blue: "#9b122e",
            turquoise: "#75122e",
            yellow: "#260b18",
            darkSurface: "#140610",
            darkText: "#f0c2d8",
            darkMuted: "#6e3050",
        },
    },
    {
        id: "through-the-window",
        name: "Slate Harbour",
        colors: {
            primary: "#171f24",
            secondary: "#466271",
            blue: "#667a86",
            turquoise: "#74868e",
            yellow: "#bad0d5",
            darkSurface: "#0c1115",
            darkText: "#d4e4e8",
            darkMuted: "#3a5060",
        },
    },
    {
        id: "bloodlust",
        name: "Deep Garnet",
        colors: {
            primary: "#3b080f",
            secondary: "#7c121c",
            blue: "#c2a08d",
            turquoise: "#6f6e69",
            yellow: "#3e3f3d",
            darkSurface: "#1a0408",
            darkText: "#e8c8b8",
            darkMuted: "#5c2028",
        },
    },
    {
        id: "muted",
        name: "Dusty Rosewood",
        colors: {
            primary: "#985a5f",
            secondary: "#ae9fa3",
            blue: "#c3d6de",
            turquoise: "#7d9cb2",
            yellow: "#50708f",
            darkSurface: "#141218",
            darkText: "#dce4ea",
            darkMuted: "#5a4850",
        },
    },
    {
        id: "not-enough",
        name: "Olive Field",
        colors: {
            primary: "#4a5435",
            secondary: "#263138",
            blue: "#eae1e4",
            turquoise: "#67677a",
            yellow: "#df8435",
            darkSurface: "#111610",
            darkText: "#e4ddd0",
            darkMuted: "#485038",
        },
    },
    {
        id: "desperate-touch",
        name: "Rose Quartz",
        colors: {
            primary: "#ca92a6",
            secondary: "#ec86a3",
            blue: "#a46781",
            turquoise: "#547ca5",
            yellow: "#847c94",
            darkSurface: "#160d14",
            darkText: "#f2d4e0",
            darkMuted: "#6a4058",
        },
    },
    {
        id: "high-standards",
        name: "High Standards",
        colors: {
            primary: "#ae8d30",
            secondary: "#5b4a3a",
            blue: "#2b492b",
            turquoise: "#1e3b23",
            yellow: "#47453d",
            darkSurface: "#0e0d08",
            darkText: "#ddd0a0",
            darkMuted: "#5c5428",
        },
    },
    {
        id: "fade-away",
        name: "Storm Slate",
        colors: {
            primary: "#323e48",
            secondary: "#5f6067",
            blue: "#5e4d58",
            turquoise: "#505c54",
            yellow: "#808f87",
            darkSurface: "#0e1216",
            darkText: "#c4ccd2",
            darkMuted: "#3e484e",
        },
    },
    {
        id: "office",
        name: "Office",
        colors: {
            primary: "#8f6a0a",
            secondary: "#94906f",
            blue: "#dedbc4",
            turquoise: "#92a197",
            yellow: "#4e5142",
            darkSurface: "#12110a",
            darkText: "#e8e0c4",
            darkMuted: "#5c5830",
        },
    },
    {
        id: "cigarette-smoke",
        name: "Steel Blue",
        colors: {
            primary: "#435061",
            secondary: "#2a3a50",
            blue: "#5f6e7c",
            turquoise: "#153034",
            yellow: "#101e1d",
            darkSurface: "#080e12",
            darkText: "#b8c8d4",
            darkMuted: "#2e4050",
        },
    },
    {
        id: "horizon",
        name: "Horizon",
        colors: {
            primary: "#6f7a6f",
            secondary: "#0e4a42",
            blue: "#205c54",
            turquoise: "#a5847e",
            yellow: "#e37a6f",
            darkSurface: "#0a1210",
            darkText: "#d4dcd0",
            darkMuted: "#3c5a4e",
        },
    },
    {
        id: "never-again",
        name: "Sage Mist",
        colors: {
            primary: "#ccdcc4",
            secondary: "#979a78",
            blue: "#525c3c",
            turquoise: "#34150c",
            yellow: "#1f0b09",
            darkSurface: "#0e0806",
            darkText: "#e4ecd8",
            darkMuted: "#504830",
        },
    },
    {
        id: "star",
        name: "Star",
        colors: {
            primary: "#1d333a",
            secondary: "#52747d",
            blue: "#a4ccd4",
            turquoise: "#2d5e56",
            yellow: "#16322b",
            darkSurface: "#0a1418",
            darkText: "#c8e4ea",
            darkMuted: "#2e5058",
        },
    },
    {
        id: "just-leave",
        name: "Amber Sun",
        colors: {
            primary: "#ffc525",
            secondary: "#ff8a27",
            blue: "#be7b47",
            turquoise: "#fbf0ea",
            yellow: "#353130",
            darkSurface: "#161210",
            darkText: "#fce8c4",
            darkMuted: "#6e4c20",
        },
    },
    {
        id: "i-see-you",
        name: "Warm Sandstone",
        colors: {
            primary: "#d8aa8d",
            secondary: "#6b403d",
            blue: "#3b2c40",
            turquoise: "#272844",
            yellow: "#0e101f",
            darkSurface: "#0a0a14",
            darkText: "#e8ccb8",
            darkMuted: "#4a3040",
        },
    },
    {
        id: "past-times",
        name: "Golden Ochre",
        colors: {
            primary: "#dab123",
            secondary: "#5a3f1b",
            blue: "#e65922",
            turquoise: "#c0e59c",
            yellow: "#ebd475",
            darkSurface: "#141006",
            darkText: "#f4e4b0",
            darkMuted: "#6e5018",
        },
    },
    {
        id: "rough-sex",
        name: "Blush Petal",
        colors: {
            primary: "#ffc0cb",
            secondary: "#ccc1b5",
            blue: "#92272c",
            turquoise: "#60161a",
            yellow: "#270409",
            darkSurface: "#120306",
            darkText: "#f4d4da",
            darkMuted: "#5c2028",
        },
    },
    {
        id: "cheap-motel",
        name: "Neon Fuchsia",
        colors: {
            primary: "#ff0066",
            secondary: "#6a2141",
            blue: "#3c0f24",
            turquoise: "#008b8b",
            yellow: "#8fa382",
            darkSurface: "#10060e",
            darkText: "#f8c0d8",
            darkMuted: "#5c1838",
        },
    },
    {
        id: "crybaby",
        name: "Powder Sky",
        colors: {
            primary: "#ade4eb",
            secondary: "#59a5cb",
            blue: "#3075b4",
            turquoise: "#003bd2",
            yellow: "#0b1242",
            darkSurface: "#060a18",
            darkText: "#c8e8f0",
            darkMuted: "#1e3868",
        },
    },
    {
        id: "wave",
        name: "Wave",
        colors: {
            primary: "#cbdcd6",
            secondary: "#59c3ad",
            blue: "#009f8c",
            turquoise: "#07594a",
            yellow: "#072d24",
            darkSurface: "#04140f",
            darkText: "#d4ece4",
            darkMuted: "#1e5040",
        },
    },
    {
        id: "set-me-free",
        name: "Periwinkle Frost",
        colors: {
            primary: "#e0e3ff",
            secondary: "#3c4774",
            blue: "#41010a",
            turquoise: "#d52229",
            yellow: "#ffd0d3",
            darkSurface: "#0e0408",
            darkText: "#f0e8f4",
            darkMuted: "#4c2030",
        },
    },
    {
        id: "choking",
        name: "Spring Meadow",
        colors: {
            primary: "#a1ee9e",
            secondary: "#b4cfc5",
            blue: "#7e5f80",
            turquoise: "#47324c",
            yellow: "#1b0b1a",
            darkSurface: "#0c060c",
            darkText: "#d4f0d0",
            darkMuted: "#3e4840",
        },
    },
    {
        id: "overboard",
        name: "Coral Blush",
        colors: {
            primary: "#e7d5d8",
            secondary: "#ff4171",
            blue: "#a29f42",
            turquoise: "#ba2d54",
            yellow: "#2f0a3a",
            darkSurface: "#14060e",
            darkText: "#f4dce0",
            darkMuted: "#6a2040",
        },
    },
    {
        id: "bruised",
        name: "Indigo Depths",
        colors: {
            primary: "#3b5866",
            secondary: "#4a1c5d",
            blue: "#f89ad4",
            turquoise: "#937ca8",
            yellow: "#0a0b52",
            darkSurface: "#08061a",
            darkText: "#d8c0ec",
            darkMuted: "#3c2858",
        },
    },
    {
        id: "broken",
        name: "Arctic Ice",
        colors: {
            primary: "#f0faff",
            secondary: "#a7efff",
            blue: "#3ee2ff",
            turquoise: "#00a2ff",
            yellow: "#3036ff",
            darkSurface: "#040a14",
            darkText: "#d8f0fc",
            darkMuted: "#184060",
        },
    },
    {
        id: "calm",
        name: "Calm",
        colors: {
            primary: "#795138",
            secondary: "#e1af88",
            blue: "#e4ca9e",
            turquoise: "#ede0bc",
            yellow: "#fffee1",
            darkSurface: "#120c08",
            darkText: "#f4e4d0",
            darkMuted: "#5a4028",
        },
    },
    {
        id: "crackle",
        name: "Crackle",
        colors: {
            primary: "#fff7db",
            secondary: "#87541b",
            blue: "#461413",
            turquoise: "#2a0005",
            yellow: "#00c2b2",
            darkSurface: "#100804",
            darkText: "#f8ecd0",
            darkMuted: "#5c3818",
        },
    },
    {
        id: "always",
        name: "Ruby Punch",
        colors: {
            primary: "#ff466e",
            secondary: "#e04675",
            blue: "#70597d",
            turquoise: "#505c7c",
            yellow: "#176383",
            darkSurface: "#0e0810",
            darkText: "#f0c4d4",
            darkMuted: "#583048",
        },
    },
    {
        id: "fighting-on",
        name: "Iris Violet",
        colors: {
            primary: "#5d52e6",
            secondary: "#998ee6",
            blue: "#cfcbf6",
            turquoise: "#fffbb8",
            yellow: "#d9c44c",
            darkSurface: "#0a0818",
            darkText: "#e0dcf8",
            darkMuted: "#342e6e",
        },
    },
    {
        id: "heartache",
        name: "Rose Petal",
        colors: {
            primary: "#ffc2cc",
            secondary: "#cd8492",
            blue: "#a55667",
            turquoise: "#752535",
            yellow: "#4b0d18",
            darkSurface: "#14060a",
            darkText: "#f8d4dc",
            darkMuted: "#5c2030",
        },
    },
    {
        id: "eternity",
        name: "Eternity",
        colors: {
            primary: "#fdf8ff",
            secondary: "#e1c7f9",
            blue: "#9b6fc4",
            turquoise: "#67106d",
            yellow: "#13101b",
            darkSurface: "#0c0810",
            darkText: "#f0e4f8",
            darkMuted: "#402858",
        },
    },
    {
        id: "never",
        name: "Terracotta",
        colors: {
            primary: "#cb624f",
            secondary: "#bfe4af",
            blue: "#999583",
            turquoise: "#5a4f5c",
            yellow: "#331b26",
            darkSurface: "#120a0e",
            darkText: "#e4d4c8",
            darkMuted: "#4e3840",
        },
    },
    {
        id: "wildfire",
        name: "Wildfire",
        colors: {
            primary: "#297475",
            secondary: "#fbc674",
            blue: "#f6613c",
            turquoise: "#e52327",
            yellow: "#a91823",
            darkSurface: "#0e0804",
            darkText: "#f8dcc0",
            darkMuted: "#5c3018",
        },
    },
    {
        id: "soft-boy",
        name: "Denim Dusk",
        colors: {
            primary: "#335e7d",
            secondary: "#6c5c8f",
            blue: "#ff5c77",
            turquoise: "#fca881",
            yellow: "#f7caaa",
            darkSurface: "#0c0a14",
            darkText: "#e8d4e4",
            darkMuted: "#3e2c58",
        },
    },
    {
        id: "corporate",
        name: "Corporate",
        colors: {
            primary: "#455a64",
            secondary: "#263238",
            blue: "#546e7a",
            turquoise: "#607d8b",
            yellow: "#90a4ae",
            darkSurface: "#0c1014",
            darkText: "#c8d8e0",
            darkMuted: "#2e4450",
        },
    },

    // ── Custom (user-picked primary, rest derived) ─────────────────────────────
    { id: "custom", name: "Custom", colors: null },
];

/** Return a palette entry by id, or the first entry as fallback. */
export function findPalette(id: string): Palette {
    return (PALETTES.find((p) => p.id === id) ?? PALETTES[0]) as Palette;
}
