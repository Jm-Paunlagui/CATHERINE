"use client";

/**
 * GlobalNotFoundApp — minimal client tree for the global 404 page.
 *
 * NextNavigationProvider → ThemeProvider → NotFoundScreen. No Suspense: the provider reads no
 * search params and ThemeProvider reads no browser APIs while rendering, so the 404 prerenders
 * real markup. No CSRF, no layout, no version fetch. All three dictionaries arrive as props
 * (the locale is only known on the client).
 */
import type { ReactElement } from "react";

import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";
import { ThemeProvider } from "@/contexts/theme/ThemeContext";
import { NextNavigationProvider } from "@/lib/navigation";
import { NotFoundScreen } from "./NotFoundScreen";

export default function GlobalNotFoundApp({ dictionaries }: { dictionaries: Readonly<Record<Locale, Dictionary>> }): ReactElement {
    return (
        <NextNavigationProvider>
            <ThemeProvider>
                <NotFoundScreen dictionaries={dictionaries} />
            </ThemeProvider>
        </NextNavigationProvider>
    );
}
