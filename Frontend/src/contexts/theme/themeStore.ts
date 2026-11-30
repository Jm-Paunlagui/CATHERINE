/**
 * themeStore — external store for theme preferences (no React, no "use client").
 *
 * Browser access (localStorage, matchMedia) happens ONLY inside functions, never at module
 * evaluation, so the module is safe to import during prerender. ThemeProvider reads it through
 * `useSyncExternalStore(subscribe, readClient, readServer)`: the server/hydration pass sees
 * `getServerThemePrefs()` (a build-time constant), then React re-renders with the stored value.
 *
 * Persistence happens ONLY in `writeThemePrefs` (called from setters), never from an effect, so
 * the first commit can never overwrite stored prefs with defaults.
 */
import type { ResolvedTheme, ThemeMode } from "@/contexts/theme/useTheme";

export const PERSONALIZE_KEY = "aumovio-personalize";
export const LEGACY_KEY = "aumovio-theme";

const THEME_MODES: readonly ThemeMode[] = ["light", "dark", "system"];

function isThemeMode(value: unknown): value is ThemeMode {
    return typeof value === "string" && (THEME_MODES as readonly string[]).includes(value);
}

export interface ThemePrefs {
    readonly mode: ThemeMode;
    readonly transparency: boolean;
    readonly palette: string;
    readonly customColor: string | null;
}

/** Pure: stored strings → prefs. Same rules the old render-time `loadPrefs` applied. */
export function parseThemePrefs(personalizeRaw: string | null, legacyRaw: string | null): ThemePrefs {
    if (personalizeRaw) {
        try {
            const p = JSON.parse(personalizeRaw) as { mode?: unknown; transparency?: unknown; palette?: unknown; customColor?: unknown };
            return {
                mode: isThemeMode(p.mode) ? p.mode : "system",
                transparency: p.transparency !== false,
                palette: typeof p.palette === "string" ? p.palette : "aumovio-orange",
                customColor: typeof p.customColor === "string" ? p.customColor : null,
            };
        } catch {
            // Malformed JSON (or "null") — fall through to the legacy key / defaults.
        }
    }
    return {
        mode: isThemeMode(legacyRaw) ? legacyRaw : isThemeMode(process.env.NEXT_PUBLIC_THEME) ? process.env.NEXT_PUBLIC_THEME : "system",
        transparency: true,
        palette: "aumovio-orange",
        customColor: null,
    };
}

const SERVER_PREFS: ThemePrefs = Object.freeze(parseThemePrefs(null, null));

/** Build-time constant used for prerender and the hydration pass. */
export function getServerThemePrefs(): ThemePrefs {
    return SERVER_PREFS;
}

// Cache: same raw pair → same object (useSyncExternalStore requires a stable snapshot) and no re-parse.
let cacheKey: { personalize: string | null; legacy: string | null } | null = null;
let cachePrefs: ThemePrefs = SERVER_PREFS;
// Set only when persisting failed (private mode / quota): keeps the choice alive for this document.
let memoryOverride: ThemePrefs | null = null;

const listeners = new Set<() => void>();

function readRaw(key: string): string | null {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

/** Current prefs from storage (or the in-memory override). Stable object while storage is unchanged. */
export function readThemePrefs(): ThemePrefs {
    if (memoryOverride) return memoryOverride;
    const personalize = readRaw(PERSONALIZE_KEY);
    const legacy = readRaw(LEGACY_KEY);
    if (cacheKey && cacheKey.personalize === personalize && cacheKey.legacy === legacy) return cachePrefs;
    cacheKey = { personalize, legacy };
    cachePrefs = parseThemePrefs(personalize, legacy);
    return cachePrefs;
}

/** Persist both keys (new JSON + legacy mode string) and notify subscribers. */
export function writeThemePrefs(next: ThemePrefs): void {
    try {
        localStorage.setItem(PERSONALIZE_KEY, JSON.stringify({ mode: next.mode, transparency: next.transparency, palette: next.palette, customColor: next.customColor }));
        localStorage.setItem(LEGACY_KEY, next.mode);
        memoryOverride = null;
    } catch {
        // Quota exceeded or blocked (private mode): this session still themes from memory.
        memoryOverride = next;
    }
    for (const cb of [...listeners]) cb();
}

export function subscribeThemePrefs(cb: () => void): () => void {
    listeners.add(cb);
    return () => {
        listeners.delete(cb);
    };
}

/** OS colour scheme. Browser only (call from a snapshot getter, never at module scope). */
export function readSystemTheme(): ResolvedTheme {
    try {
        return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    } catch {
        return "light";
    }
}

export function subscribeSystemTheme(cb: () => void): () => void {
    let mql: MediaQueryList;
    try {
        mql = window.matchMedia("(prefers-color-scheme: dark)");
    } catch {
        return () => {};
    }
    mql.addEventListener("change", cb);
    return () => mql.removeEventListener("change", cb);
}

export function getServerSystemTheme(): ResolvedTheme {
    return "light";
}

/** Test-only: forget the cache and any memory override. */
export function _resetThemeStoreForTests(): void {
    cacheKey = null;
    cachePrefs = SERVER_PREFS;
    memoryOverride = null;
    listeners.clear();
}
