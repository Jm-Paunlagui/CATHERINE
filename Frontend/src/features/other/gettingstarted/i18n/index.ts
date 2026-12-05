import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enUS, { type GettingStartedText } from "./en-US";
import es from "./es";
import fr from "./fr";
import it from "./it";

const TEXT: Readonly<Record<Locale, GettingStartedText>> = { en: enUS, it, es, fr, de };

export type { GettingStartedText };

/** Getting Started page copy for a locale. Server-only; O(1) lookup. */
export function getGettingStartedText(locale: Locale): GettingStartedText {
    return TEXT[locale];
}
