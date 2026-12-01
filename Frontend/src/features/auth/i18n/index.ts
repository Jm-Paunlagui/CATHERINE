import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enPH from "./en-PH";
import enUS, { type AuthText } from "./en-US";

const TEXT: Readonly<Record<Locale, AuthText>> = { "en-US": enUS, "en-PH": enPH, de };

export type { AuthText };

/** Sign-in and sign-out text for a locale. Server-only: islands receive slices as props. O(1). */
export function getAuthText(locale: Locale): AuthText {
    return TEXT[locale];
}
