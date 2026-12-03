/**
 * i18n/server.ts — locale resolution for server-rendered route pages.
 *
 * Server-only: a `"use client"` module must never import this (enforced by
 * test/security/client-feature-text-imports.test.ts). Pages call
 * `routeLocale(params)` and hand the resulting `Locale` to a sync `.page.tsx`.
 */
import "server-only";

// server-only file: the CLAUDE.md "no next/navigation" rule is for client app code ([lang]/layout.tsx precedent).
import { notFound } from "next/navigation";

import { isLocale, type Locale } from "./config";

export interface LangPageProps {
    params: Promise<{ lang: string }>;
}

/** Validated locale of a `[lang]` route; unknown segments become a 404 (CWE-20). */
export async function routeLocale(params: LangPageProps["params"]): Promise<Locale> {
    const { lang } = await params;
    if (!isLocale(lang)) notFound();
    return lang;
}
