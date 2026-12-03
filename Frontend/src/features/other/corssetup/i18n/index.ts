import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enPH from "./en-PH";
import enUS, { type CORSSetupText } from "./en-US";

const TEXT: Readonly<Record<Locale, CORSSetupText>> = { "en-US": enUS, "en-PH": enPH, de };

export type { CORSSetupText };

/** CORS Setup page copy for a locale. Server-only; O(1) lookup. */
export function getCORSSetupText(locale: Locale): CORSSetupText {
    return TEXT[locale];
}
