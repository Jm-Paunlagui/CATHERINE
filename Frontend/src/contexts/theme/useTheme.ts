/**
 * useTheme.js — Theme context object + consumer hook.
 *
 * Split out of ThemeContext.jsx: react-refresh/only-export-components
 * requires a file to export EITHER components OR non-components, never both.
 * ThemeContext.jsx exports the `ThemeProvider` component, so the context
 * object and the `useTheme` hook (both non-components) live here instead —
 * mirrors the pre-set-styles.js / pre-set-styles.components.jsx split.
 * `.js` (no JSX) is deliberate, same reasoning as that precedent.
 */
import { createContext, useContext, type Dispatch, type SetStateAction } from "react";

/** User-selected theme mode. */
export type ThemeMode = "light" | "dark" | "system";

/** Resolved (applied) theme. */
export type ResolvedTheme = "light" | "dark";

/** Value exposed by ThemeContext / `useTheme()`. */
export interface ThemeContextValue {
    mode: ThemeMode;
    /** Resolved theme after applying the OS preference when mode is "system". */
    theme: ResolvedTheme;
    isDark: boolean;
    setMode: Dispatch<SetStateAction<ThemeMode>>;
    toggle: () => void;
    transparency: boolean;
    setTransparency: Dispatch<SetStateAction<boolean>>;
    /** Palette id ("aumovio-orange", "custom", or a named palette). */
    palette: string;
    setPalette: (id: string) => void;
    customColor: string | null;
    setCustomColor: (hex: string | null) => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * @returns the theme context value; throws when used outside ThemeProvider.
 */
export function useTheme(): ThemeContextValue {
    const ctx = useContext(ThemeContext);
    if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
    return ctx;
}

export default useTheme;
