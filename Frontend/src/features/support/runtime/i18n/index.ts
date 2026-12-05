import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enUS, { type RuntimeText } from "./en-US";
import es from "./es";
import fr from "./fr";
import it from "./it";

const TEXT: Readonly<Record<Locale, RuntimeText>> = { en: enUS, it, es, fr, de };

export type { RuntimeText };

/** Runtime page copy registry. Server-only; O(1) lookup. */
export function getRuntimeText(locale: Locale): RuntimeText {
    return TEXT[locale];
}
