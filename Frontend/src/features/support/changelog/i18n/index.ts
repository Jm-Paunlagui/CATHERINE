import "server-only";

import type { Locale } from "@/i18n/config";

import de from "./de";
import enPH from "./en-PH";
import enUS, { type ChangelogText } from "./en-US";

const TEXT: Readonly<Record<Locale, ChangelogText>> = { "en-US": enUS, "en-PH": enPH, de };

export type { ChangelogText };

/** Version History text for a locale. Server-only: islands receive slices as props. O(1). */
export function getChangelogText(locale: Locale): ChangelogText {
    return TEXT[locale];
}
