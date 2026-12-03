import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enPH from "./en-PH";
import enUS, { type HomeText } from "./en-US";

const TEXT: Readonly<Record<Locale, HomeText>> = { "en-US": enUS, "en-PH": enPH, de };

export type { HomeText };

/** Home-page copy for a locale. Server-only; O(1) lookup. */
export function getHomeText(locale: Locale): HomeText {
    return TEXT[locale];
}
