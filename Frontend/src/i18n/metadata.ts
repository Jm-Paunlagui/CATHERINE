import "server-only";

/**
 * i18n/metadata.ts — pure, server-safe builders for per-locale and per-page
 * <head> metadata. No React, no browser globals: used by the [lang] layout, every
 * page's generateMetadata, global-not-found, and tests.
 *
 * Titles come from `dict.meta.pages` (keyed by locale-free route). The layout sets
 * a `%s · CATHERINE` title template; pages supply only the page part.
 */
import type { Metadata } from "next";

import { DEFAULT_LOCALE, isLocale, LOCALES, localizePath, type Locale } from "./config";
import { getDictionary } from "./dictionaries";
import { TITLE_SEPARATOR, type PageRoute } from "./title";
import type { Dictionary } from "./types";

export { formatPageTitle, TITLE_SEPARATOR, type PageRoute } from "./title";

/** Next `title.template` for a locale: "%s · CATHERINE". */
export function titleTemplate(dict: Dictionary): string {
    return `%s${TITLE_SEPARATOR}${dict.meta.title}`;
}

/**
 * hreflang alternates for a locale-free route (+ x-default). Page metadata replaces
 * layout alternates entirely, so pages must return the full set themselves.
 */
export function localeAlternates(route: string, lang: Locale, { canonical }: { canonical: boolean }): NonNullable<Metadata["alternates"]> {
    const languages: Record<string, string> = Object.fromEntries(LOCALES.map((l) => [l, localizePath(route, l)]));
    languages["x-default"] = localizePath(route, DEFAULT_LOCALE);
    return canonical ? { canonical: localizePath(route, lang), languages } : { languages };
}

export const SITE_ICONS: NonNullable<Metadata["icons"]> = {
    icon: [
        { url: "/favicon.svg", type: "image/svg+xml" },
        { url: "/favicon.ico", sizes: "any" },
        { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
        { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
};

/** Metadata for the [lang] layout (applies to every page under it). */
export function buildLocaleLayoutMetadata(lang: Locale): Metadata {
    const dict = getDictionary(lang);
    return {
        title: { default: dict.meta.title, template: titleTemplate(dict) },
        description: dict.meta.description,
        manifest: "/site.webmanifest",
        icons: SITE_ICONS,
        alternates: localeAlternates("/", lang, { canonical: false }),
    };
}

/** Error and session-exit routes. */
const ERROR_AND_EXIT_ROUTES = ["/bad-request", "/unauthorized", "/page-not-found", "/login-timeout", "/invalid-token", "/too-many-requests", "/service-is-currently-unavailable", "/signature-mismatch", "/user/logout"];

/** Pages under the (authenticated|admin|super-admin) route groups: the exported HTML is only a sign-in-gated client shell. */
export const PROTECTED_ROUTES: ReadonlySet<string> = new Set(["/dashboard", "/auth/change-password", "/support/dev-docs", "/support/architecture", "/support/runtime", "/system/admin-management", "/system/data-integrity", "/system/data-purge", "/system/logging-and-observability"]);

/** Routes that must never be indexed or followed: error/session-exit pages and protected shells. */
export const NOINDEX_ROUTES: ReadonlySet<string> = new Set([...ERROR_AND_EXIT_ROUTES, ...PROTECTED_ROUTES]);

/** Metadata for one page: localized title + canonical + hreflang set (+ noindex/nofollow for NOINDEX_ROUTES). */
export function buildPageMetadata(lang: Locale, route: PageRoute): Metadata {
    const dict = getDictionary(lang);
    return {
        title: dict.meta.pages[route],
        alternates: localeAlternates(route, lang, { canonical: true }),
        ...(NOINDEX_ROUTES.has(route) ? { robots: { index: false, follow: false } } : {}),
    };
}

/** `export const generateMetadata = pageMetadata("/dashboard");` */
export function pageMetadata(route: PageRoute): (props: { params: Promise<{ lang: string }> }) => Promise<Metadata> {
    return async ({ params }) => {
        const { lang } = await params;
        return isLocale(lang) ? buildPageMetadata(lang, route) : {};
    };
}
