import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enUS, { type HomeText } from "./en-US";
import es from "./es";
import fr from "./fr";
import it from "./it";

const TEXT: Readonly<Record<Locale, HomeText>> = { en: enUS, it, es, fr, de };

export type { HomeText };

/** Home-page copy for a locale. Server-only; O(1) lookup. */
export function getHomeText(locale: Locale): HomeText {
    return TEXT[locale];
}
