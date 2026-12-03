/**
 * i18n/config.ts — supported locales and pure locale helpers.
 *
 * URL shape: /<locale>/<path>/  e.g. /en/home/, /it/dashboard/, /de/auth/
 * Segments are exact, lowercase locale identifiers used by routes and hreflang.
 * Pure module (no React, no browser globals) — safe in server components,
 * the build, and tests.
 */

export const LOCALES = ["en", "it", "es", "fr", "de"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** Human label for each locale, written in that locale (switcher UI). */
export const LOCALE_LABELS: Readonly<Record<Locale, string>> = {
    en: "English",
    it: "Italiano",
    es: "Español",
    fr: "Français",
    de: "Deutsch",
};

/** Exact, case-sensitive check — `/en-us/` is not canonical and must redirect. */
export function isLocale(value: unknown): value is Locale {
    return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Case-insensitive lookup with legacy English aliases for browser preferences. */
export function canonicalLocale(value: string): Locale | null {
    const lower = value.toLowerCase();
    if (lower === "en-us" || lower === "en-ph") return "en";
    return LOCALES.find((l) => l.toLowerCase() === lower) ?? null;
}

/**
 * Best supported locale for an ordered preference list (navigator.languages or a
 * parsed Accept-Language). Exact tag first, then language-only fallback:
 * "de-AT" → "de", "es-MX" → "es", "en-GB" → "en", "fil-PH"/"tl" → "en".
 */
export function matchLocale(preferences: readonly string[]): Locale {
    for (const pref of preferences) {
        const exact = canonicalLocale(pref);
        if (exact) return exact;
        const [lang = ""] = pref.toLowerCase().split("-");
        if (lang === "en" || lang === "fil" || lang === "tl") return "en";
        if (lang === "it" || lang === "es" || lang === "fr" || lang === "de") return lang;
    }
    return DEFAULT_LOCALE;
}

/**
 * Split a browser pathname into its locale and the locale-free app path.
 * "/de/system/data-purge/" → { locale: "de", path: "/system/data-purge" }
 * "/home" (no locale)      → { locale: null, path: "/home" }
 */
export function splitLocalePath(pathname: string): { locale: Locale | null; path: string } {
    const [, first = "", ...rest] = pathname.split("/");
    if (isLocale(first)) {
        // Collapse leading slashes/backslashes: "/de//evil.com/" must not yield a protocol-relative "//evil.com" (CWE-601).
        const path = "/" + rest.join("/").replace(/^[\\/]+/, "");
        return { locale: first, path: stripTrailingSlash(path) };
    }
    return { locale: null, path: stripTrailingSlash(pathname.replace(/^[\\/]{2,}/, "/") || "/") };
}

/**
 * Prefix an app path with a locale. Leaves absolute URLs, protocol-relative
 * URLs, hash-only and already-localised paths alone.
 * localizePath("/dashboard?x=1", "de") → "/de/dashboard/?x=1"
 */
export function localizePath(href: string, locale: Locale): string {
    if (!href.startsWith("/") || href.startsWith("//")) return href;
    const match = /^([^?#]*)(.*)$/.exec(href);
    const pathPart = match?.[1] ?? href;
    const tail = match?.[2] ?? "";
    const split = splitLocalePath(pathPart);
    // Rebuilt from the normalised remainder so "/de//evil.com/" stays "/de/evil.com/", never "//evil.com".
    if (split.locale) return `/${split.locale}${split.path === "/" ? "" : split.path}/${tail}`;
    const joined = pathPart === "/" ? `/${locale}/` : `/${locale}${withTrailingSlash(pathPart)}`;
    return joined + tail;
}

function stripTrailingSlash(p: string): string {
    return p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p;
}

function withTrailingSlash(p: string): string {
    return p.endsWith("/") ? p : `${p}/`;
}
