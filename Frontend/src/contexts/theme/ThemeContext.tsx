import { useCallback, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { applyPaletteVars, clearPaletteVars, findPalette, generateCustomColors } from "@/features/personalize/personalize.palettes";
import { ThemeContext, type ResolvedTheme, type ThemeContextValue, type ThemeMode } from "@/contexts/theme/useTheme";

const PERSONALIZE_KEY = "aumovio-personalize";
const LEGACY_KEY = "aumovio-theme";

const THEME_MODES: readonly ThemeMode[] = ["light", "dark", "system"];

function isThemeMode(value: unknown): value is ThemeMode {
    return typeof value === "string" && (THEME_MODES as readonly string[]).includes(value);
}

interface ThemePrefs {
    mode: ThemeMode;
    transparency: boolean;
    palette: string;
    customColor: string | null;
}

function getSystemTheme(): ResolvedTheme {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function loadPrefs(): ThemePrefs {
    try {
        const raw = localStorage.getItem(PERSONALIZE_KEY);
        if (raw) {
            const p = JSON.parse(raw) as { mode?: unknown; transparency?: unknown; palette?: unknown; customColor?: unknown };
            return {
                mode: isThemeMode(p.mode) ? p.mode : "system",
                transparency: p.transparency !== false,
                palette: typeof p.palette === "string" ? p.palette : "aumovio-orange",
                customColor: typeof p.customColor === "string" ? p.customColor : null,
            };
        }
    } catch {
        // Malformed JSON or a localStorage read failure (private mode, quota,
        // blocked storage) — fall through to the legacy-key / system-default
        // read below rather than let a bad stored value break theming.
    }
    const legacy = localStorage.getItem(LEGACY_KEY);
    return {
        mode: isThemeMode(legacy) ? legacy : isThemeMode(process.env.NEXT_PUBLIC_THEME) ? process.env.NEXT_PUBLIC_THEME : "system",
        transparency: true,
        palette: "aumovio-orange",
        customColor: null,
    };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const init = useMemo(() => loadPrefs(), []);

    const [mode, setMode] = useState<ThemeMode>(init.mode);
    const [transparency, setTransparency] = useState(init.transparency);
    const [palette, setPaletteState] = useState(init.palette);
    const [customColor, setCustomColorState] = useState<string | null>(init.customColor);

    const [resolved, setResolved] = useState<ResolvedTheme>(() => (mode === "system" ? getSystemTheme() : mode));

    // Re-resolve `resolved` synchronously during render when `mode` changes
    // (React's documented "adjusting state when a prop changes" pattern),
    // instead of in the effect below — fixing the useMemo call above (see
    // the fix earlier in this file) let the React Compiler-backed lint fully
    // analyse this component for the first time and it surfaced this exact
    // shape too: the old effect called setResolved(...) synchronously on
    // every mode change. Deriving here avoids a flash of the previous
    // resolved theme before a post-render effect would have corrected it,
    // and covers both original branches (mode !== "system" -> mode itself;
    // mode === "system" -> current OS preference).
    const [prevMode, setPrevMode] = useState(mode);
    if (mode !== prevMode) {
        setPrevMode(mode);
        setResolved(mode === "system" ? getSystemTheme() : mode);
    }

    // OS dark-mode listener — purely a subscription to an external source
    // (matchMedia), with the resulting setResolved() called from the
    // "change" event handler, not synchronously within the effect body.
    useEffect(() => {
        if (mode !== "system") return;
        const mql = window.matchMedia("(prefers-color-scheme: dark)");
        const handler = (e: MediaQueryListEvent) => setResolved(e.matches ? "dark" : "light");
        mql.addEventListener("change", handler);
        return () => mql.removeEventListener("change", handler);
    }, [mode]);

    // Apply theme to DOM + persist all prefs
    useEffect(() => {
        document.documentElement.setAttribute("data-theme", resolved);
        try {
            localStorage.setItem(PERSONALIZE_KEY, JSON.stringify({ mode, transparency, palette, customColor }));
            localStorage.setItem(LEGACY_KEY, mode);
        } catch {
            // Quota exceeded or blocked (private mode) — theming for THIS
            // session still applies via the DOM attribute set above; only the
            // cross-reload persistence is lost.
        }
    }, [mode, resolved, transparency, palette, customColor]);

    // Transparency — set data-transparency attribute on <html>.
    // CSS in index.css targets html[data-transparency="off"] to disable all
    // backdrop-filter effects. useLayoutEffect runs before paint so there is
    // no flash when the stored preference is "off" on initial load.
    useLayoutEffect(() => {
        document.documentElement.setAttribute("data-transparency", transparency ? "on" : "off");
    }, [transparency]);

    // Palette CSS variable overrides.
    // `resolved` is a dep so dark-mode toggles immediately re-inject the correct
    // --surface / --text / --text-muted values for named palettes.
    useEffect(() => {
        if (palette === "aumovio-orange") {
            clearPaletteVars();
            return;
        }
        if (palette === "custom") {
            if (customColor) applyPaletteVars(generateCustomColors(customColor), resolved === "dark", "custom");
            return;
        }
        const entry = findPalette(palette);
        if (entry?.colors) applyPaletteVars(entry.colors, resolved === "dark", entry.id);
    }, [palette, customColor, resolved]);

    const toggle = useCallback((): void => setMode((m) => (m === "system" ? "light" : m === "light" ? "dark" : "system")), []);
    const setPalette = useCallback((id: string) => setPaletteState(id), []);
    const setCustomColor = useCallback((hex: string | null) => setCustomColorState(hex), []);

    const value = useMemo<ThemeContextValue>(
        () => ({
            mode,
            theme: resolved,
            isDark: resolved === "dark",
            setMode,
            toggle,
            transparency,
            setTransparency,
            palette,
            setPalette,
            customColor,
            setCustomColor,
        }),
        [mode, resolved, toggle, transparency, palette, customColor, setPalette, setCustomColor],
    );

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
