import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enPH from "./en-PH";
import enUS, { type GettingStartedText } from "./en-US";

const TEXT: Readonly<Record<Locale, GettingStartedText>> = { "en-US": enUS, "en-PH": enPH, de };

export type { GettingStartedText };

/** Getting Started page copy for a locale. Server-only; O(1) lookup. */
export function getGettingStartedText(locale: Locale): GettingStartedText {
    return TEXT[locale];
}
