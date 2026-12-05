import "server-only";

/**
 * Dictionary registry — SERVER ONLY (build-time in a static export).
 *
 * `import "server-only"` makes any client-bundle import a build error, so the five
 * dictionaries can never be bundled into client chunks by accident. The [lang] layout
 * calls `getDictionary(lang)` and passes ONLY that locale's dictionary to the client
 * `LocaleProvider` as a prop; global-not-found passes all five (the locale is known
 * only on the client). Client code reads strings via `useDictionary()`.
 */
import type { Locale } from "../config";
import de from "./de";
import es from "./es";
import fr from "./fr";
import enUS, { type Dictionary } from "./en-US";
import it from "./it";

const DICTIONARIES: Readonly<Record<Locale, Dictionary>> = {
    en: enUS,
    it,
    es,
    fr,
    de,
};

export type { Dictionary };

export function getDictionary(locale: Locale): Dictionary {
    return DICTIONARIES[locale];
}

/** Every dictionary — only for the global 404, whose locale is resolved on the client. */
export function getAllDictionaries(): Readonly<Record<Locale, Dictionary>> {
    return DICTIONARIES;
}
