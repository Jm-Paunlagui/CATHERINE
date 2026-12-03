import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enUS, { type ChangelogText } from "./en-US";
import es from "./es";
import fr from "./fr";
import it from "./it";

const TEXT: Readonly<Record<Locale, ChangelogText>> = { en: enUS, it, es, fr, de };

export type { ChangelogText };

/** Version History text for a locale. Server-only: islands receive slices as props. O(1). */
export function getChangelogText(locale: Locale): ChangelogText {
    return TEXT[locale];
}
