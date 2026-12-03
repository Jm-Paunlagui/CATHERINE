import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enUS, { type DevDocsText } from "./en-US";
import es from "./es";
import fr from "./fr";
import it from "./it";

const TEXT: Readonly<Record<Locale, DevDocsText>> = { en: enUS, it, es, fr, de };

export type { DevDocsText };

/** Developer-documentation UI copy registry. Server-only; O(1) lookup. */
export function getDevDocsText(locale: Locale): DevDocsText {
    return TEXT[locale];
}
