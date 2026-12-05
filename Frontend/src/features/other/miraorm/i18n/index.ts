import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enUS, { type MiraOrmText } from "./en-US";
import es from "./es";
import fr from "./fr";
import it from "./it";

const TEXT: Readonly<Record<Locale, MiraOrmText>> = { en: enUS, it, es, fr, de };

export type { MiraOrmText };

/** Mira ORM page copy for a locale. Server-only; O(1) lookup. */
export function getMiraOrmText(locale: Locale): MiraOrmText {
    return TEXT[locale];
}
