/**
 * What the prerendered loading screen shows, per locale, for the built-output gates.
 *
 * Every page also carries the whole dictionary inside its inline flight data, so these helpers
 * compare the VISIBLE text only (scripts removed); a raw `includes` would pass on any page.
 */
import { getDictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";

/** First rotating title: the one the prerender shows before any effect runs. */
export function loadingTitle(locale: Locale): string {
    const first = getDictionary(locale).sharedControls.loadingScreen.titles[0];
    if (!first) throw new Error(`No loading-screen title for ${locale}`);
    return `${first.prefix} ${first.highlight} ${first.suffix}`.replace(/\s+/g, " ").trim();
}

/** Visible text of a built page: no scripts, comments or tags; whitespace collapsed. */
export function visibleText(html: string): string {
    return html
        .replace(/<script\b[\s\S]*?<\/script>/g, " ")
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/<[^>]+>/g, " ")
        .replaceAll("&#x27;", "'")
        .replaceAll("&quot;", '"')
        .replaceAll("&amp;", "&")
        .replace(/\s+/g, " ")
        .trim();
}
