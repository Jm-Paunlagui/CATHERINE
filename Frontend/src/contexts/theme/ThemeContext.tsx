"use client";

/**
 * ThemeProvider — theme mode, transparency and palette.
 *
 * Hydration-safe: nothing here reads storage or matchMedia while rendering. Prefs and the OS
 * scheme come from external stores via `useSyncExternalStore`, whose server snapshot is a
 * build-time constant — so prerendered HTML and the first client pass agree, then React
 * re-renders with the stored values. DOM writes (data-theme, data-transparency, palette vars)
 * sit in layout effects gated on `useHydrated()`; the static boot script in <head> has already
 * set data-theme before first paint. Persistence happens only in the setters.
 */
import { useCallback, useLayoutEffect, useMemo, useSyncExternalStore, type Dispatch, type ReactNode, type SetStateAction } from "react";

import { getServerSystemTheme, getServerThemePrefs, readSystemTheme, readThemePrefs, subscribeSystemTheme, subscribeThemePrefs, writeThemePrefs, type ThemePrefs } from "@/contexts/theme/themeStore";
import { ThemeContext, type ResolvedTheme, type ThemeContextValue, type ThemeMode } from "@/contexts/theme/useTheme";
import { applyPaletteVars, clearPaletteVars, findPalette, generateCustomColors } from "@/features/personalize/personalize.palettes";
import { useHydrated } from "@/hooks/useHydrated";

function resolveAction<T>(action: SetStateAction<T>, current: T): T {
    return typeof action === "function" ? (action as (prev: T) => T)(current) : action;
}

function update(patch: (cur: ThemePrefs) => ThemePrefs): void {
    writeThemePrefs(patch(readThemePrefs()));
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const prefs = useSyncExternalStore(subscribeThemePrefs, readThemePrefs, getServerThemePrefs);
    const system = useSyncExternalStore(subscribeSystemTheme, readSystemTheme, getServerSystemTheme);
    const hydrated = useHydrated();

    const { mode, transparency, palette, customColor } = prefs;
    const resolved: ResolvedTheme = mode === "system" ? system : mode;

    // Resolved theme → <html data-theme>. (The boot script already set it pre-paint.)
    useLayoutEffect(() => {
        if (!hydrated) return;
        document.documentElement.setAttribute("data-theme", resolved);
    }, [hydrated, resolved]);

    // Transparency — html[data-transparency="off"] disables all backdrop-filter effects in index.css.
    useLayoutEffect(() => {
        if (!hydrated) return;
        document.documentElement.setAttribute("data-transparency", transparency ? "on" : "off");
    }, [hydrated, transparency]);

    // Palette CSS variable overrides. `resolved` is a dep so dark-mode toggles re-inject the right
    // --surface / --text / --text-muted values for named palettes.
    useLayoutEffect(() => {
        if (!hydrated) return;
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
    }, [hydrated, palette, customColor, resolved]);

    const setMode = useCallback<Dispatch<SetStateAction<ThemeMode>>>((action) => update((cur) => ({ ...cur, mode: resolveAction(action, cur.mode) })), []);
    const setTransparency = useCallback<Dispatch<SetStateAction<boolean>>>((action) => update((cur) => ({ ...cur, transparency: resolveAction(action, cur.transparency) })), []);
    const toggle = useCallback((): void => update((cur) => ({ ...cur, mode: cur.mode === "system" ? "light" : cur.mode === "light" ? "dark" : "system" })), []);
    const setPalette = useCallback((id: string) => update((cur) => ({ ...cur, palette: id })), []);
    const setCustomColor = useCallback((hex: string | null) => update((cur) => ({ ...cur, customColor: hex })), []);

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
        [mode, resolved, setMode, toggle, transparency, setTransparency, palette, customColor, setPalette, setCustomColor],
    );

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
