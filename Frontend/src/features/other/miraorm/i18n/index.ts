import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enPH from "./en-PH";
import enUS, { type MiraOrmText } from "./en-US";

const TEXT: Readonly<Record<Locale, MiraOrmText>> = { "en-US": enUS, "en-PH": enPH, de };

export type { MiraOrmText };

/** Mira ORM page copy for a locale. Server-only; O(1) lookup. */
export function getMiraOrmText(locale: Locale): MiraOrmText {
    return TEXT[locale];
}
