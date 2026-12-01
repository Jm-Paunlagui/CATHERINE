import "server-only";

import type { Locale } from "@/i18n/config";
import de from "./de";
import enPH from "./en-PH";
import enUS from "./en-US";

type WidenStrings<T> = T extends string ? string : { readonly [K in keyof T]: WidenStrings<T[K]> };

export type ErrorServiceText = WidenStrings<typeof enUS>;

const ERROR_SERVICE_TEXT: Readonly<Record<Locale, ErrorServiceText>> = {
    "en-US": enUS,
    "en-PH": enPH,
    de,
};

/** Returns the static, serializable extended copy for the 429 and 523 error screens. */
export function getErrorServiceText(locale: Locale): ErrorServiceText {
    return ERROR_SERVICE_TEXT[locale];
}
