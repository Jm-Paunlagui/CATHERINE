import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enUS, { type DatabaseConnectionText } from "./en-US";
import es from "./es";
import fr from "./fr";
import it from "./it";

const TEXT: Readonly<Record<Locale, DatabaseConnectionText>> = { en: enUS, it, es, fr, de };

export type { DatabaseConnectionText };

/** Database Connection page copy for a locale. Server-only; O(1) lookup. */
export function getDatabaseConnectionText(locale: Locale): DatabaseConnectionText {
    return TEXT[locale];
}
