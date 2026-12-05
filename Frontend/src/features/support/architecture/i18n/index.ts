import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enUS, { type ArchitectureText } from "./en-US";
import es from "./es";
import fr from "./fr";
import it from "./it";

const TEXT: Readonly<Record<Locale, ArchitectureText>> = { en: enUS, it, es, fr, de };

export type { ArchitectureText };

/** Architecture page copy registry. Server-only; O(1) lookup. */
export function getArchitectureText(locale: Locale): ArchitectureText {
    return TEXT[locale];
}
