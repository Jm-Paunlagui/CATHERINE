import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enUS, { type AuthText } from "./en-US";
import es from "./es";
import fr from "./fr";
import it from "./it";

const TEXT: Readonly<Record<Locale, AuthText>> = { en: enUS, it, es, fr, de };

export type { AuthText };

/** Sign-in and sign-out text for a locale. Server-only: islands receive slices as props. O(1). */
export function getAuthText(locale: Locale): AuthText {
    return TEXT[locale];
}
