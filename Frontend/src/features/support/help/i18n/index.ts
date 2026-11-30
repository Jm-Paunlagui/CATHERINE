import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enPH from "./en-PH";
import enUS, { type HelpText } from "./en-US";

const TEXT: Readonly<Record<Locale, HelpText>> = { "en-US": enUS, "en-PH": enPH, de };

export type { HelpText };

/** Help Center text for a locale. Server-only: islands receive slices as props. O(1). */
export function getHelpText(locale: Locale): HelpText {
    return TEXT[locale];
}
