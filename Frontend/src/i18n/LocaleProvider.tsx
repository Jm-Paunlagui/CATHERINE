"use client";

/**
 * LocaleProvider — exposes the active locale + its dictionary to client components.
 *
 * The default context value is en-US, so components (and unit tests) rendered
 * without a provider still resolve strings instead of crashing.
 */
import { createContext, useContext, useMemo, type ReactNode } from "react";

import { DEFAULT_LOCALE, type Locale } from "./config";
import { getDictionary, type Dictionary } from "./dictionaries";

interface LocaleContextValue {
    locale: Locale;
    dict: Dictionary;
}

const LocaleContext = createContext<LocaleContextValue>({
    locale: DEFAULT_LOCALE,
    dict: getDictionary(DEFAULT_LOCALE),
});

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
    const value = useMemo<LocaleContextValue>(() => ({ locale, dict: getDictionary(locale) }), [locale]);
    return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/** Active locale, e.g. "de". */
export function useLocale(): Locale {
    return useContext(LocaleContext).locale;
}

/** Active dictionary (typed by the en-US source dictionary). */
export function useDictionary(): Dictionary {
    return useContext(LocaleContext).dict;
}
