/**
 * renderWithProviders — the canonical render helper.
 *
 * Mirrors `ClientProviderChain` (src/app/providers/AppProviders.tsx) minus
 * AppShell / ErrorBoundary / CsrfBootRedirect:
 *
 *   LocaleProvider → Router → ThemeProvider → CsrfProvider → LayoutProvider → VersionProvider
 *
 * Substitutions:
 *   • `MemoryNavigationProvider` for the Next adapter — jsdom has no navigable history, and
 *     `initialEntries` is how a test lands a component on the route it is rendered at.
 *   • `LocaleProvider` is fed `getDictionary(locale)` here (tests may import the server-only
 *     registry through the vitest `server-only` alias); in the app the [lang] layout does it.
 *   • `<ToastContainer>` mounted as AppShell mounts it, so a toast assertion has somewhere to land.
 *   • `HelpArticlesProvider` SEEDED with `getHelpArticles(locale)` (as the Help Center route seeds it), so a
 *     component rendered standalone (HelpView, HelpAssistant) has the corpus without a network stub. A real
 *     AppShell mounted inside still wraps its HelpAssistant in its own LAZY provider.
 *
 * The boot redirect (CsrfBootRedirect) is NOT reproduced: its branching (429 → throttled
 * screen, anything else → outage screen) belongs to the reliability suite. localStorage
 * seeding (layout) still precedes the render because the stores read it on every snapshot.
 *
 * All user interaction goes through `@testing-library/user-event`, never
 * `fireEvent`.
 */

import { render, type RenderOptions, type RenderResult } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { MemoryNavigationProvider, type MemoryEntry } from "@/lib/navigation";
import { ToastContainer } from "react-toastify";

import { LayoutProvider } from "@/contexts/layout/LayoutContext";
import { CsrfProvider } from "@/contexts/security/CsrfContext";
import { ThemeProvider } from "@/contexts/theme/ThemeContext";
import { VersionProvider } from "@/contexts/version/VersionContext";
import { getHelpArticles } from "@/features/support/help/i18n";
import { HelpArticlesProvider } from "@/features/support/help/helpArticles.context";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";

/**
 * jsdom implements no `window.matchMedia` at all — not a stub, not a throwing
 * stub, nothing. `ThemeProvider` calls it in a `useState` initialiser
 * (`getSystemTheme()`) and subscribes to its "change" event, so WITHOUT this
 * shim every render through this helper dies with
 * `TypeError: window.matchMedia is not a function` before the component under
 * test ever mounts.
 *
 * It lives here rather than in `test/helpers/setup.ts` because this is the only
 * module that mounts `ThemeProvider`: the gap belongs to whoever opens it. If a
 * future suite needs OS-theme switching it should install its own richer
 * double — this one is deliberately inert.
 *
 * `matches: false` = "the OS is in light mode", which makes the resolved theme
 * deterministic across machines. A test asserting dark-mode CLASSES does not
 * need dark mode to be active; the classes are in the markup either way.
 */
if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
    window.matchMedia = (query: string): MediaQueryList =>
        ({
            matches: false,
            media: query,
            onchange: null,
            addEventListener: () => {},
            removeEventListener: () => {},
            // Deprecated MediaQueryList API — present because a library in the tree
            // may still call it, and a missing method here is a crash, not a warning.
            addListener: () => {},
            removeListener: () => {},
            dispatchEvent: () => false,
        }) as MediaQueryList;
}

/**
 * localStorage key `LayoutContext` persists the shell mode under. Set BEFORE
 * render — `LayoutProvider` reads it in a `useState` lazy initialiser, so a
 * write after mount is invisible for the life of that tree.
 */
const LAYOUT_KEY = "aumovio-layout";

/**
 * Render `ui` inside the full app provider chain.
 *
 * @param {import('react').ReactElement} ui Element under test.
 * @param {object} [options]
 * @param {string} [options.route="/"] Path the tree is rendered at. Shorthand
 *        for a single-entry history; `initialEntries` wins when both are given.
 * @param {string[]} [options.initialEntries] Full MemoryNavigationProvider history stack,
 *        for tests that assert on back-navigation.
 * @param {"top"|"sidebar"} [options.layout] Shell mode. Written to
 *        `localStorage["aumovio-layout"]` before mount; omit to let
 *        `LayoutContext` fall back to `NEXT_PUBLIC_LAYOUT_MODE` (then `"sidebar"`).
 * @param {boolean} [options.withVersion=true] Mount `VersionProvider`. Set
 *        false for tests that must assert ZERO changelog traffic — the
 *        provider fetches `changelog` once per mount to resolve the version
 *        badge.
 * @param {boolean} [options.withToasts=true] Mount `<ToastContainer>`.
 * @returns {import('@testing-library/react').RenderResult}
 *
 * @example
 * renderWithProviders(<TooManyRequests />, { route: "/too-many-requests" });
 * @example
 * renderWithProviders(<Shell />, { layout: "top", withVersion: false });
 */
export interface RenderWithProvidersOptions extends Omit<RenderOptions, "wrapper"> {
    /** Single starting URL (default "/"). */
    route?: string;
    /** Full memory history; the last entry is current. Overrides `route`. */
    initialEntries?: MemoryEntry[];
    /** Seeds the persisted layout before LayoutProvider reads it. */
    layout?: "top" | "sidebar";
    withVersion?: boolean;
    withToasts?: boolean;
    /** Active locale for LocaleProvider (default "en-US"). */
    locale?: Locale;
}

export function renderWithProviders(ui: ReactElement, { route = "/", initialEntries, layout, withVersion = true, withToasts = true, locale = "en-US", ...renderOptions }: RenderWithProvidersOptions = {}): RenderResult {
    if (layout === "top" || layout === "sidebar") {
        try {
            localStorage.setItem(LAYOUT_KEY, layout);
        } catch {
            /* private-mode jsdom shim — LayoutContext falls back to the env default */
        }
    }

    const entries = initialEntries ?? [route];

    function Wrapper({ children }: { children: ReactNode }) {
        const versioned = withVersion ? <VersionProvider>{children}</VersionProvider> : children;
        return (
            <LocaleProvider locale={locale} dict={getDictionary(locale)}>
                <MemoryNavigationProvider initialEntries={entries}>
                    <ThemeProvider>
                        <CsrfProvider>
                            <LayoutProvider>
                                <HelpArticlesProvider value={getHelpArticles(locale)}>
                                    {versioned}
                                    {withToasts && <ToastContainer position="bottom-right" autoClose={5000} hideProgressBar={false} closeOnClick pauseOnHover draggable theme="colored" className="z-50" />}
                                </HelpArticlesProvider>
                            </LayoutProvider>
                        </CsrfProvider>
                    </ThemeProvider>
                </MemoryNavigationProvider>
            </LocaleProvider>
        );
    }

    return render(ui, { wrapper: Wrapper, ...renderOptions });
}

export default renderWithProviders;
