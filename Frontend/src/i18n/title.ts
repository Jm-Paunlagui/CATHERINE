/**
 * i18n/title.ts — pure, client-safe page-title helpers.
 *
 * Split out of metadata.ts (server-only) so client components such as NotFoundScreen can
 * format a localized title from a dictionary received via props, without importing server modules.
 */
import type { Dictionary } from "./types";

/** Locale-free route with a registered page title. */
export type PageRoute = keyof Dictionary["meta"]["pages"];

export const TITLE_SEPARATOR = " · ";

/** Full document title for a route, for places the Next title template does not apply. */
export function formatPageTitle(dict: Dictionary, route: PageRoute): string {
    return `${dict.meta.pages[route]}${TITLE_SEPARATOR}${dict.meta.title}`;
}
