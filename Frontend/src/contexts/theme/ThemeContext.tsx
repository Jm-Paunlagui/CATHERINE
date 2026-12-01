"use client";

/**
 * ThemeProvider — theme mode, transparency and palette.
 *
 * Hydration-safe: nothing here reads storage or matchMedia while rendering. Prefs and the OS
 * scheme come from external stores via `useSyncExternalStore`, whose server snapshot is a
 * build-time constant — so prerendered HTML and the first client pass agree, then React
 * re-renders with the stored values. DOM writes (data-theme, data-transparency, palette vars)
 * sit in layout effects gated on `useHydrated()`; the static boot script in <head> has already
 * set data-theme before first paint. Preference persistence follows successful palette application;
 * invalid initial palettes fall back to brand orange before corrected preferences are stored.
 */
import { useCallback, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type Dispatch, type ReactNode, type SetStateAction } from "react";

import { getServerSystemTheme, getServerThemePrefs, readSystemTheme, readThemePrefs, subscribeSystemTheme, subscribeThemePrefs, writeThemePrefs, type ThemePrefs } from "@/contexts/theme/themeStore";
import { ThemeContext, type ResolvedTheme, type ThemeContextValue, type ThemeMode } from "@/contexts/theme/useTheme";
import { applyPaletteVars, clearPaletteVars, findPalette, generateCustomColors } from "@/features/personalize/personalize.palettes";
import { useHydrated } from "@/hooks/useHydrated";
import { toast } from "@/components/ui/toast.utils";

type AcceptedAppearance = Pick<ThemePrefs, "mode" | "palette" | "customColor"> & { resolved: ResolvedTheme };

function resolveAction<T>(action: SetStateAction<T>, current: T): T {
    return typeof action === "function" ? (action as (prev: T) => T)(current) : action;
}

function update(patch: (cur: ThemePrefs) => ThemePrefs): void {
    writeThemePrefs(patch(readThemePrefs()));
}

function applyAppearance(prefs: ThemePrefs, resolved: ResolvedTheme): boolean {
    if (prefs.palette === "aumovio-orange") {
        clearPaletteVars();
        return true;
    }
    if (prefs.palette === "custom") {
        return prefs.customColor ? applyPaletteVars(generateCustomColors(prefs.customColor), resolved === "dark", "custom") : false;
    }
    const entry = findPalette(prefs.palette);
    return entry?.colors ? applyPaletteVars(entry.colors, resolved === "dark", entry.id) : false;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const prefs = useSyncExternalStore(subscribeThemePrefs, readThemePrefs, getServerThemePrefs);
    const system = useSyncExternalStore(subscribeSystemTheme, readSystemTheme, getServerSystemTheme);
    const hydrated = useHydrated();

    const { mode, transparency, palette, customColor } = prefs;
    const requestedResolved: ResolvedTheme = mode === "system" ? system : mode;
    const [resolved, setResolved] = useState<ResolvedTheme>(requestedResolved);
    const acceptedAppearance = useRef<AcceptedAppearance | null>(null);

    const commitAppearance = useCallback((next: ThemePrefs, nextResolved: ResolvedTheme): boolean => {
        if (!applyAppearance(next, nextResolved)) {
            const accepted = acceptedAppearance.current;
            if (accepted) {
                writeThemePrefs({ ...readThemePrefs(), mode: accepted.mode, palette: accepted.palette, customColor: accepted.customColor });
                document.documentElement.setAttribute("data-theme", accepted.resolved);
                setResolved(accepted.resolved);
            }
            toast.error("Palette could not be applied. Your previous appearance was restored.");
            return false;
        }

        const accepted: AcceptedAppearance = { mode: next.mode, palette: next.palette, customColor: next.customColor, resolved: nextResolved };
        acceptedAppearance.current = accepted;
        document.documentElement.setAttribute("data-theme", nextResolved);
        setResolved(nextResolved);
        writeThemePrefs(next);
        return true;
    }, []);

    // Apply persisted preferences only after hydration. Rejected initial palettes fall back to
    // brand orange while retaining the user's mode and transparency preference.
    useLayoutEffect(() => {
        if (!hydrated) return;
        if (applyAppearance(prefs, requestedResolved)) {
            acceptedAppearance.current = { mode, palette, customColor, resolved: requestedResolved };
            document.documentElement.setAttribute("data-theme", requestedResolved);
            // External-store synchronization keeps context theme aligned with the applied DOM theme.
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setResolved(requestedResolved);
            return;
        }

        const accepted = acceptedAppearance.current;
        if (accepted) {
            if (prefs.mode !== accepted.mode || prefs.palette !== accepted.palette || prefs.customColor !== accepted.customColor) {
                writeThemePrefs({ ...prefs, mode: accepted.mode, palette: accepted.palette, customColor: accepted.customColor });
            }
            document.documentElement.setAttribute("data-theme", accepted.resolved);
            setResolved(accepted.resolved);
        } else {
            const fallback: ThemePrefs = { ...prefs, palette: "aumovio-orange", customColor: null };
            clearPaletteVars();
            acceptedAppearance.current = { mode, palette: fallback.palette, customColor: null, resolved: requestedResolved };
            document.documentElement.setAttribute("data-theme", requestedResolved);
            setResolved(requestedResolved);
            writeThemePrefs(fallback);
        }
        toast.error("Palette could not be applied. Your previous appearance was restored.");
    }, [hydrated, prefs, mode, palette, customColor, requestedResolved]);

    // Transparency — html[data-transparency="off"] disables all backdrop-filter effects in index.css.
    useLayoutEffect(() => {
        if (!hydrated) return;
        document.documentElement.setAttribute("data-transparency", transparency ? "on" : "off");
    }, [hydrated, transparency]);

    const setMode = useCallback<Dispatch<SetStateAction<ThemeMode>>>(
        (action) => {
            const cur = readThemePrefs();
            const nextMode = resolveAction(action, cur.mode);
            const next = { ...cur, mode: nextMode };
            commitAppearance(next, nextMode === "system" ? system : nextMode);
        },
        [commitAppearance, system],
    );
    const setTransparency = useCallback<Dispatch<SetStateAction<boolean>>>((action) => update((cur) => ({ ...cur, transparency: resolveAction(action, cur.transparency) })), []);
    const toggle = useCallback((): void => {
        const cur = readThemePrefs();
        const nextMode: ThemeMode = cur.mode === "system" ? "light" : cur.mode === "light" ? "dark" : "system";
        const next = { ...cur, mode: nextMode };
        commitAppearance(next, nextMode === "system" ? system : nextMode);
    }, [commitAppearance, system]);
    const setPalette = useCallback(
        (id: string) => {
            const cur = readThemePrefs();
            commitAppearance({ ...cur, palette: id }, cur.mode === "system" ? system : cur.mode);
        },
        [commitAppearance, system],
    );
    const setCustomColor = useCallback(
        (hex: string | null) => {
            const cur = readThemePrefs();
            commitAppearance({ ...cur, customColor: hex }, cur.mode === "system" ? system : cur.mode);
        },
        [commitAppearance, system],
    );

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
