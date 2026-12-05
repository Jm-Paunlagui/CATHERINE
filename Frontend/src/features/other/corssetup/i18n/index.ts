import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enUS, { type CORSSetupText } from "./en-US";
import es from "./es";
import fr from "./fr";
import it from "./it";

const TEXT: Readonly<Record<Locale, CORSSetupText>> = { en: enUS, it, es, fr, de };

export type { CORSSetupText };

/** CORS Setup page copy for a locale. Server-only; O(1) lookup. */
export function getCORSSetupText(locale: Locale): CORSSetupText {
    return TEXT[locale];
}
