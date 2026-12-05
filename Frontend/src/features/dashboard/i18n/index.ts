import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enUS, { type DashboardText } from "./en-US";
import es from "./es";
import fr from "./fr";
import it from "./it";

const TEXT: Readonly<Record<Locale, DashboardText>> = { en: enUS, it, es, fr, de };

export type { DashboardText };

/** Dashboard copy registry. Server-only; O(1) lookup. */
export function getDashboardText(locale: Locale): DashboardText {
    return TEXT[locale];
}
