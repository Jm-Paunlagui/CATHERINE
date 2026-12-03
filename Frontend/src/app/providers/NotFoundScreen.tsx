"use client";

/**
 * NotFoundScreen — the branded 404 body for app/global-not-found.tsx.
 *
 * Needs a NavigationProvider ancestor (Next in production, Memory in tests) and
 * renders no app chrome: no AppShell, no CsrfGate, no API traffic. The locale comes
 * from the URL ("/de/nope/" → de); a URL without one (e.g. "/nope/") falls back to
 * the browser's preferred languages. The prerendered HTML is English; the effect
 * below corrects <html lang>; the hoisted <title> carries the localized title.
 */
import { useEffect, useSyncExternalStore, type ReactElement } from "react";

import { useHydrated } from "@/hooks/useHydrated";
import { DEFAULT_LOCALE, matchLocale, type Locale } from "@/i18n/config";
import { LocaleProvider, useOptionalDictionary } from "@/i18n/LocaleProvider";
import { formatPageTitle } from "@/i18n/title";
import type { Dictionary } from "@/i18n/types";
import { useUrlLocale } from "@/lib/navigation";
import type { ErrorArt } from "@/views/errors/art/types";
import { PageNotFound } from "@/views/errors/ClientErrorResponses";

const subscribeNever = (): (() => void) => () => {};

const readPreferredLocale = (): Locale => matchLocale(navigator.languages?.length ? navigator.languages : [navigator.language]);

export interface NotFoundScreenProps {
    /** Dictionaries by locale, supplied by the server (global-not-found). Falls back to an ambient LocaleProvider. */
    dictionaries?: Readonly<Partial<Record<Locale, Dictionary>>>;
    art?: ErrorArt;
}

/** Branded 404 body. Needs a NavigationProvider ancestor (Next in prod, Memory in tests). Renders no app chrome. */
export function NotFoundScreen({ dictionaries, art }: NotFoundScreenProps = {}): ReactElement {
    const urlLocale = useUrlLocale();
    const hydrated = useHydrated();
    // Server/prerender snapshot is the default locale; the URL/browser value applies after hydration
    // (the URL locale is only known on the client, so reading it in the first pass would mismatch).
    const preferred = useSyncExternalStore(subscribeNever, readPreferredLocale, () => DEFAULT_LOCALE);
    const locale = hydrated ? (urlLocale ?? preferred) : DEFAULT_LOCALE;
    const ambient = useOptionalDictionary();
    const dict = dictionaries?.[locale] ?? ambient;
    if (!dict) throw new Error("NotFoundScreen: no dictionary for the locale (pass `dictionaries` or mount a LocaleProvider).");

    useEffect(() => {
        document.documentElement.lang = locale;
    }, [locale]);

    return (
        <LocaleProvider locale={locale} dict={dict}>
            {/* React 19 hoists <title> into <head>; unlike an effect it cannot be overwritten by static metadata. */}
            <title>{formatPageTitle(dict, "/page-not-found")}</title>
            <PageNotFound title={dict.errors[404].title} subtitle={dict.errors[404].subtitle} cta={dict.errors[404].cta} caption={dict.errors.caption} art={art} />
        </LocaleProvider>
    );
}

export default NotFoundScreen;
