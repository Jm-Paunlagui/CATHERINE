import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enPH from "./en-PH";
import enUS, { type MoneyText } from "./en-US";

const TEXT: Readonly<Record<Locale, MoneyText>> = { "en-US": enUS, "en-PH": enPH, de };

export type { MoneyText };

/** Money reference-page copy for a locale. Server-only; O(1) lookup. */
export function getMoneyText(locale: Locale): MoneyText {
    return TEXT[locale];
}
