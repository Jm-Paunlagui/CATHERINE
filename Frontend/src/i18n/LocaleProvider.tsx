"use client";

/**
 * LocaleProvider — exposes the active locale + its dictionary to client components.
 *
 * The dictionary arrives as a PROP from a server component ([lang]/layout.tsx), so each
 * page ships only its own locale's strings. This module must never import
 * `./dictionaries` (server-only): it would drag every locale into the client bundle.
 * There is no bundled fallback — a missing provider is a developer error.
 */
import { createContext, useContext, useMemo, type ReactElement, type ReactNode } from "react";

import { DEFAULT_LOCALE, type Locale } from "./config";
import type { Dictionary } from "./types";

interface LocaleContextValue {
    locale: Locale;
    dict: Dictionary;
}

export interface LocaleProviderProps {
    locale: Locale;
    dict: Dictionary;
    children: ReactNode;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ locale, dict, children }: LocaleProviderProps): ReactElement {
    const value = useMemo<LocaleContextValue>(() => ({ locale, dict }), [locale, dict]);
    return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/** Active locale, e.g. "de". Defaults to English without a provider. */
export function useLocale(): Locale {
    return useContext(LocaleContext)?.locale ?? DEFAULT_LOCALE;
}

/** Active dictionary (typed by the English source dictionary). Throws without a provider. */
export function useDictionary(): Dictionary {
    const ctx = useContext(LocaleContext);
    if (!ctx) throw new Error("useDictionary: no LocaleProvider mounted ([lang]/layout.tsx in the app, renderWithProviders in tests).");
    return ctx.dict;
}

/** Active dictionary, or null when no provider is mounted. */
export function useOptionalDictionary(): Dictionary | null {
    return useContext(LocaleContext)?.dict ?? null;
}
