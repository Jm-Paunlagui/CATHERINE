"use client";

/**
 * GlobalNotFoundApp — minimal client tree for the global 404 page.
 *
 * Suspense → NextNavigationProvider → ThemeProvider → NotFoundScreen.
 * The Suspense is required (NextNavigationProvider reads useSearchParams); same
 * client-render bailout as AppProviders. ThemeProvider reads localStorage and
 * matchMedia during render, so it must sit BELOW that bailout or the prerender
 * of /_not-found throws. No CSRF, no layout, no version fetch.
 */
import { Suspense, type ReactElement } from "react";

import { ThemeProvider } from "@/contexts/theme/ThemeContext";
import { NextNavigationProvider } from "@/lib/navigation";
import { NotFoundScreen } from "./NotFoundScreen";

export default function GlobalNotFoundApp(): ReactElement {
    return (
        <Suspense fallback={null}>
            <NextNavigationProvider>
                <ThemeProvider>
                    <NotFoundScreen />
                </ThemeProvider>
            </NextNavigationProvider>
        </Suspense>
    );
}
