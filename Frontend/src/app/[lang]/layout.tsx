/**
 * Root layout for every localised route: /en-US/…, /en-PH/…, /de/…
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

import AppProviders from "@/app/providers/AppProviders";
import { isLocale, LOCALES } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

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
    const dict = getDictionary(lang);
    return {
        title: dict.meta.title,
        description: dict.meta.description,
        manifest: "/site.webmanifest",
        icons: {
            icon: [
                { url: "/favicon.svg", type: "image/svg+xml" },
                { url: "/favicon.ico", sizes: "any" },
                { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
                { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
            ],
            apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
        },
        alternates: {
            languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}/`])),
        },
    };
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
        <html lang={lang} suppressHydrationWarning>
            <body>
                <AppProviders locale={lang}>{children}</AppProviders>
            </body>
        </html>
    );
}
