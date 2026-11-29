"use client";

/**
 * NotFoundScreen — the branded 404 body for app/global-not-found.tsx.
 *
 * Needs a NavigationProvider ancestor (Next in production, Memory in tests) and
 * renders no app chrome: no AppShell, no CsrfGate, no API traffic. The locale comes
 * from the URL ("/de/nope/" → de); a URL without one (e.g. "/nope/") falls back to
 * the browser's preferred languages. The prerendered HTML is en-US; the effect
 * below corrects <html lang>; the hoisted <title> carries the localized title.
 */
import { useEffect, useSyncExternalStore, type ReactElement } from "react";

import { DEFAULT_LOCALE, matchLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { formatPageTitle } from "@/i18n/metadata";
import { useUrlLocale } from "@/lib/navigation";
import { PageNotFound } from "@/views/errors/ClientErrorResponses";

const subscribeNever = (): (() => void) => () => {};

const readPreferredLocale = (): Locale => matchLocale(navigator.languages?.length ? navigator.languages : [navigator.language]);

/** Branded 404 body. Needs a NavigationProvider ancestor (Next in prod, Memory in tests). Renders no app chrome. */
export function NotFoundScreen(): ReactElement {
    const urlLocale = useUrlLocale();
    // Server/prerender snapshot is the default locale; the browser value applies after hydration.
    const preferred = useSyncExternalStore(subscribeNever, readPreferredLocale, () => DEFAULT_LOCALE);
    const locale = urlLocale ?? preferred;
    const dict = getDictionary(locale);

    useEffect(() => {
        document.documentElement.lang = locale;
    }, [locale]);

    return (
        <LocaleProvider locale={locale}>
            {/* React 19 hoists <title> into <head>; unlike an effect it cannot be overwritten by static metadata. */}
            <title>{formatPageTitle(dict, "/page-not-found")}</title>
            <PageNotFound title={dict.errors[404].title} subtitle={dict.errors[404].subtitle} />
        </LocaleProvider>
    );
}

export default NotFoundScreen;
