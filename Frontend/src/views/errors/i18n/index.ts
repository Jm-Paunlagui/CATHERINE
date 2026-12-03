import "server-only";

import type { Locale } from "@/i18n/config";
import de from "./de";
import es from "./es";
import fr from "./fr";
import enUS from "./en-US";
import it from "./it";

type WidenStrings<T> = T extends string ? string : { readonly [K in keyof T]: WidenStrings<T[K]> };

export type ErrorServiceText = WidenStrings<typeof enUS>;

const ERROR_SERVICE_TEXT: Readonly<Record<Locale, ErrorServiceText>> = {
    en: enUS,
    it,
    es,
    fr,
    de,
};

/** Returns the static, serializable extended copy for the 429 and 523 error screens. */
export function getErrorServiceText(locale: Locale): ErrorServiceText {
    return ERROR_SERVICE_TEXT[locale];
}
