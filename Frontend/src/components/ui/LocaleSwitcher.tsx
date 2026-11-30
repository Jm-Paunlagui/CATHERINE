"use client";

/**
 * LocaleSwitcher — compact language picker for the Navbar / SidebarHeader rail.
 *
 * A native <select> (keyboard + screen-reader behaviour for free) over a globe
 * icon, styled to sit beside ThemeToggle. Switching does a HARD navigation to the
 * same page under the new locale: every locale is a separate pre-rendered HTML
 * document with its own <html lang> and dictionary, so a full load is the honest
 * transition and drops nothing the user typed into a URL.
 *
 * `data-lock-exempt`: a local-only action, usable during an outage (see ServerLockGuard).
 */
import { LanguageIcon } from "@heroicons/react/24/outline";
import type { ChangeEvent } from "react";

import { TRANSITION_COLORS } from "@/assets/styles/pre-set-styles";
import { isLocale, LOCALE_LABELS, LOCALES, localizePath } from "@/i18n/config";
import { useDictionary, useLocale } from "@/i18n/LocaleProvider";
import { useLocation } from "@/lib/navigation";

export type LocaleSwitcherTone = "default" | "nav" | "chrome";

// Mirrors ThemeToggle's CYCLE_TONES so the two controls read as one rail.
const TONES: Readonly<Record<LocaleSwitcherTone, string>> = {
    default: "text-grey-500 dark:text-grey-400 hover:text-(--accent-foreground) hover:bg-orange-400/10",
    nav: "text-grey-500 dark:text-grey-400 hover:text-(--nav-active-text) hover:bg-(--nav-hover-bg)",
    chrome: "max-lg:text-grey-500 dark:max-lg:text-grey-400 max-lg:hover:text-(--text-accent) max-lg:hover:bg-(--nav-hover-bg) lg:text-(--chrome-to-text) lg:bg-(--chrome-to-glass-bg) lg:hover:bg-(--chrome-to-hover-bg) lg:hover:text-(--chrome-to-hover-text)",
};

const SAFE_BASE = "https://app.local";

/**
 * Same page under another locale: "/de/about/help/?category=x".
 * Always a same-origin, root-relative href (CWE-601): leading slashes/backslashes of the
 * app path are collapsed, and anything that still resolves off-origin falls back to "/<locale>/".
 */
export function hrefForLocale(appPath: string, search: string, locale: (typeof LOCALES)[number]): string {
    const fallback = `/${locale}/`;
    const safePath = `/${appPath.replace(/^[\\/]+/, "")}`;
    const href = localizePath(`${safePath}${search}`, locale);
    try {
        return href.startsWith("/") && !href.startsWith("//") && new URL(href, SAFE_BASE).origin === SAFE_BASE ? href : fallback;
    } catch {
        return fallback;
    }
}

export interface LocaleSwitcherProps {
    tone?: LocaleSwitcherTone;
    /** Injected for tests; defaults to a hard navigation. */
    onNavigate?: (href: string) => void;
}

export function LocaleSwitcher({ tone = "default", onNavigate = (href) => window.location.assign(href) }: LocaleSwitcherProps) {
    const locale = useLocale();
    const dict = useDictionary();
    const { pathname, readSearch } = useLocation();

    const handleChange = (e: ChangeEvent<HTMLSelectElement>) => {
        const next = e.target.value;
        if (!isLocale(next) || next === locale) return;
        onNavigate(hrefForLocale(pathname, readSearch(), next));
    };

    return (
        <label data-lock-exempt className={`relative inline-flex items-center gap-1 pl-2 pr-1 py-1.5 rounded-lg cursor-pointer ${TONES[tone]} ${TRANSITION_COLORS}`} title={dict.localeSwitcher.label}>
            <LanguageIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="sr-only">{dict.localeSwitcher.label}</span>
            <select data-lock-exempt data-testid="locale-switcher" value={locale} onChange={handleChange} className="bg-transparent text-xs font-aumovio-bold uppercase tracking-wide outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-(--accent) rounded">
                {LOCALES.map((l) => (
                    <option key={l} value={l} lang={l} className="text-black normal-case">
                        {LOCALE_LABELS[l]}
                    </option>
                ))}
            </select>
        </label>
    );
}

export default LocaleSwitcher;
