import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enUS, { type MoneyText } from "./en-US";
import es from "./es";
import fr from "./fr";
import it from "./it";

const TEXT: Readonly<Record<Locale, MoneyText>> = { en: enUS, it, es, fr, de };

export type { MoneyText };

/** Money reference-page copy for a locale. Server-only; O(1) lookup. */
export function getMoneyText(locale: Locale): MoneyText {
    return TEXT[locale];
}
