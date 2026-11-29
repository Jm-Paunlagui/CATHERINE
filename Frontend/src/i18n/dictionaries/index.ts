/**
 * Dictionary registry. Static imports (not dynamic) on purpose: a static export
 * pre-renders every locale, and the dictionaries are small shell strings. Move
 * to `() => import(...)` per locale once feature text is extracted and size matters.
 */
import type { Locale } from "../config";
import de from "./de";
import enPH from "./en-PH";
import enUS, { type Dictionary } from "./en-US";

const DICTIONARIES: Readonly<Record<Locale, Dictionary>> = {
    "en-US": enUS,
    "en-PH": enPH,
    de,
};

export type { Dictionary };

export function getDictionary(locale: Locale): Dictionary {
    return DICTIONARIES[locale];
}
