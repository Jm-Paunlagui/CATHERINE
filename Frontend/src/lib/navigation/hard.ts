/**
 * Hard (full-document) navigation helpers — locale-aware.
 *
 * For code outside React (HttpClient interceptors, boot gate, recovery timers)
 * that must `window.location.replace` to an error/landing page. Callers keep
 * passing locale-free app paths ("/too-many-requests"); the active locale is read
 * from the current URL so the user stays in their language.
 */
import { DEFAULT_LOCALE, localizePath, splitLocalePath, type Locale } from "@/i18n/config";

/** Locale of the current document, or the default when the URL carries none. */
export function currentLocale(): Locale {
    if (typeof window === "undefined") return DEFAULT_LOCALE;
    return splitLocalePath(window.location.pathname).locale ?? DEFAULT_LOCALE;
}

/** Current locale-free app path: "/de/dashboard/" → "/dashboard". */
export function currentAppPath(): string {
    if (typeof window === "undefined") return "/";
    return splitLocalePath(window.location.pathname).path;
}

/** Locale-free path + query of the current document, for returnTo payloads. */
export function currentAppPathWithSearch(): string {
    if (typeof window === "undefined") return "/";
    return `${currentAppPath()}${window.location.search}`;
}

/**
 * Prefix an app path with the current document's locale. When the document has
 * no locale segment (the bare "/" entry, tests) the path is left unchanged —
 * IIS redirects unprefixed paths to the visitor's locale anyway.
 */
export function localizeHref(appPath: string): string {
    if (typeof window === "undefined") return appPath;
    const { locale } = splitLocalePath(window.location.pathname);
    return locale ? localizePath(appPath, locale) : appPath;
}

/** `window.location.replace` to a locale-free app path. */
export function hardReplace(appPath: string): void {
    window.location.replace(localizeHref(appPath));
}

/** `window.location.assign` to a locale-free app path. */
export function hardAssign(appPath: string): void {
    window.location.assign(localizeHref(appPath));
}
