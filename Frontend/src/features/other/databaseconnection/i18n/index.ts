import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enPH from "./en-PH";
import enUS, { type DatabaseConnectionText } from "./en-US";

const TEXT: Readonly<Record<Locale, DatabaseConnectionText>> = { "en-US": enUS, "en-PH": enPH, de };

export type { DatabaseConnectionText };

/** Database Connection page copy for a locale. Server-only; O(1) lookup. */
export function getDatabaseConnectionText(locale: Locale): DatabaseConnectionText {
    return TEXT[locale];
}
