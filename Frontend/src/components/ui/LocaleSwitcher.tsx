"use client";

/**
 * LocaleSwitcher — compact language picker for the Navbar / SidebarHeader rail.
 *
 * Uses the design-system `Select` so the menu matches every other picker. Switching
 * does a HARD navigation to the same page under the new locale: every locale is a
 * separate pre-rendered HTML document with its own <html lang> and dictionary, so a
 * full load is the honest transition and drops nothing the user typed into a URL.
 *
 * `data-lock-exempt` on the wrapper covers the trigger and the (non-portaled) option
 * list: a local-only action, usable during an outage (see ServerLockGuard).
 */
import { LanguageIcon } from "@heroicons/react/24/outline";

import { TRANSITION_COLORS } from "@/assets/styles/pre-set-styles";
import Select, { type SelectValue } from "@/components/forms/Select";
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

const LOCALE_OPTIONS = LOCALES.map((l) => ({ value: l, label: <span lang={l}>{LOCALE_LABELS[l]}</span> }));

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

    const handleChange = (next: SelectValue) => {
        const value = String(next);
        if (!isLocale(value) || value === locale) return;
        onNavigate(hrefForLocale(pathname, readSearch(), value));
    };

    return (
        <div data-lock-exempt data-testid="locale-switcher" className={`inline-flex items-center gap-1.5 rounded-lg ${TONES[tone]} ${TRANSITION_COLORS}`} title={dict.localeSwitcher.label}>
            <LanguageIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <Select size="sm" options={LOCALE_OPTIONS} value={locale} onChange={handleChange} placeholder="" aria-label={dict.localeSwitcher.label} className="w-40" />
        </div>
    );
}

export default LocaleSwitcher;
