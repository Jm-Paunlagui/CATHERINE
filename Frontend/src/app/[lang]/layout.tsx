/**
 * Root layout for every localised route: /en/…, /it/…, /es/…, /fr/…, /de/…
 *
 * Server component. Pre-renders once per locale (generateStaticParams) and
 * rejects any other segment (dynamicParams = false → 404 in dev, absent from
 * the static export). Sets <html lang> per locale at build time.
 */
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import "react-toastify/dist/ReactToastify.css";
import "@/assets/styles/index.css";

import { aumovio } from "@/app/fonts";
import AppProviders from "@/app/providers/AppProviders";
import { THEME_BOOT_SCRIPT } from "@/app/themeBootScript";
import { isLocale, LOCALES } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { buildLocaleLayoutMetadata } from "@/i18n/metadata";

export const dynamicParams = false;

export function generateStaticParams(): { lang: string }[] {
    return LOCALES.map((lang) => ({ lang }));
}

interface LangParams {
    params: Promise<{ lang: string }>;
}

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
    const { lang } = await params;
    if (!isLocale(lang)) return {};
    return buildLocaleLayoutMetadata(lang);
}

export const viewport: Viewport = {
    themeColor: "#FF4208",
    width: "device-width",
    initialScale: 1,
};

export default async function LocaleLayout({ children, params }: LangParams & { children: ReactNode }) {
    const { lang } = await params;
    if (!isLocale(lang)) notFound();

    return (
        <html lang={lang} className={aumovio.variable} suppressHydrationWarning>
            <head>
                {/* Static, CSP-hashed pre-paint theme script (see themeBootScript.ts). */}
                <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
            </head>
            <body>
                <LocaleProvider locale={lang} dict={getDictionary(lang)}>
                    <AppProviders>{children}</AppProviders>
                </LocaleProvider>
            </body>
        </html>
    );
}
