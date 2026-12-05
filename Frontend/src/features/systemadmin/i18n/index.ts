import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enUS, { type SystemAdminText } from "./en-US";
import es from "./es";
import fr from "./fr";
import it from "./it";

const TEXT: Readonly<Record<Locale, SystemAdminText>> = { en: enUS, it, es, fr, de };

export type { SystemAdminText };

/** System-administration UI copy registry. Server-only; O(1) lookup. */
export function getSystemAdminText(locale: Locale): SystemAdminText {
    return TEXT[locale];
}
