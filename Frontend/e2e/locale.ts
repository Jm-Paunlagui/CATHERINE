/**
 * e2e/locale.ts — URL helpers for specs. The app lives under /<locale>/<path>/
 * (Next static export, trailingSlash). Specs keep writing locale-free app paths
 * and wrap them with L() for navigation and URL/href assertions.
 */
import { localizePath, type Locale } from "../src/i18n/config";

export const E2E_LOCALE: Locale = "en-US";

/** "/support/dev-docs?doc=x" → "/en-US/support/dev-docs/?doc=x" */
export const L = (appPath: string, locale: Locale = E2E_LOCALE): string => localizePath(appPath, locale);

/** Regex for a page URL ending, tolerant of the export's trailing slash: urlEnds("/page-not-found"). */
export const urlEnds = (appPath: string, query = ""): RegExp => new RegExp(`${appPath.replace(/[/?.]/g, (c) => `\\${c}`)}\\/${query ? `\\?${query.replace(/[?.=&]/g, (c) => `\\${c}`)}` : ""}$`);
