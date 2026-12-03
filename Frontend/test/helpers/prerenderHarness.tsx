/**
 * prerenderHarness — server-render a tree, then hydrate that HTML in JSDOM and report what React says.
 *
 * Used by test/integration/hydration/*.test.tsx, which run in the NODE environment so the server pass
 * really has no `window` (every `typeof window` guard takes its server branch, like `next build`).
 *
 *   appTree(ui, { locale, url })            → LocaleProvider → MemoryNavigationProvider → ClientProviderChain → ui
 *   renderServerHtml(element)               → renderToString with no browser globals
 *   hydrateInJsdom(html, element, { url, seed }) → builds a JSDOM at `url`, seeds storage, runs the REAL
 *                                              THEME_BOOT_SCRIPT, installs the browser globals, then
 *                                              hydrateRoot(...) inside act() and collects the errors
 *
 * Known limit: module-level singletons (Version cache, error-page payload memo, …) are evaluated ONCE,
 * server-side, so seeds that feed them are reset explicitly by the test.
 */
import { JSDOM } from "jsdom";
import { act, type ReactElement } from "react";
import { renderToString } from "react-dom/server";

import { ClientProviderChain } from "@/app/providers/AppProviders";
import { THEME_BOOT_SCRIPT } from "@/app/themeBootScript";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { MemoryNavigationProvider } from "@/lib/navigation";

export interface ServerRenderOptions {
    locale: Locale;
    /** Full URL path the page is rendered at, e.g. "/de/about/help/". */
    url: string;
}

function tree(ui: ReactElement, { locale, url }: ServerRenderOptions): ReactElement {
    return (
        <LocaleProvider locale={locale} dict={getDictionary(locale)}>
            <MemoryNavigationProvider initialEntries={[url]}>
                <ClientProviderChain>{ui}</ClientProviderChain>
            </MemoryNavigationProvider>
        </LocaleProvider>
    );
}

/** The real provider chain around `ui`. Pass the SAME element to renderServerHtml and hydrateInJsdom so the two passes cannot drift. */
export function appTree(ui: ReactElement, options: ServerRenderOptions): ReactElement {
    return tree(ui, options);
}

/** Server-render with NO browser globals (the test file must run in the node environment). */
export function renderServerHtml(element: ReactElement): string {
    if (typeof window !== "undefined") throw new Error("renderServerHtml must run without `window` (use `// @vitest-environment node`).");
    return renderToString(element);
}

export interface HydrateOptions {
    url: string;
    /** Storage seeded BEFORE the theme script and the hydration pass. */
    seed?: { local?: Record<string, string>; session?: Record<string, string> };
}

export interface HydrateResult {
    window: JSDOM["window"];
    document: Document;
    container: HTMLElement;
    /** Errors React reported through `onRecoverableError` (hydration mismatches land here). */
    recoverable: unknown[];
    /** Every console.error argument list during hydration. */
    consoleErrors: string[];
    unmount: () => Promise<void>;
}

const GLOBAL_KEYS = ["window", "document", "navigator", "localStorage", "sessionStorage", "HTMLElement", "Element", "Node", "MutationObserver", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "getComputedStyle", "Event", "CustomEvent", "StorageEvent", "DOMException"] as const;

function installGlobals(win: JSDOM["window"]): () => void {
    const g = globalThis as Record<string, unknown>;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    const set = (key: string, value: unknown): void => {
        saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
        Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    };
    const w = win as unknown as Record<string, unknown>;
    for (const key of GLOBAL_KEYS) {
        if (key === "window") set(key, win);
        else if (key === "matchMedia") set(key, () => ({ matches: false, media: "", onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false }));
        else if (key === "requestAnimationFrame") set(key, (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 0));
        else if (key === "cancelAnimationFrame") set(key, (id: number) => clearTimeout(id));
        else if (w[key] !== undefined) set(key, typeof w[key] === "function" && !/^[A-Z]/.test(key) ? (w[key] as (...a: unknown[]) => unknown).bind(win) : w[key]);
    }
    // `window.matchMedia` / rAF must exist on the window object too (code calls window.matchMedia).
    (win as unknown as Record<string, unknown>).matchMedia = g.matchMedia;
    (win as unknown as Record<string, unknown>).requestAnimationFrame = g.requestAnimationFrame;
    return () => {
        for (const [key, descriptor] of saved) {
            if (descriptor) Object.defineProperty(globalThis, key, descriptor);
            else delete g[key];
        }
    };
}

/** Hydrate `element` (the SAME element that was server-rendered) over `html` in a fresh JSDOM. */
export async function hydrateInJsdom(html: string, element: ReactElement, { url, seed }: HydrateOptions): Promise<HydrateResult> {
    const dom = new JSDOM(`<!doctype html><html><head></head><body><div id="root">${html}</div></body></html>`, { url: `http://localhost${url}`, runScripts: "outside-only", pretendToBeVisual: true });
    const win = dom.window;
    for (const [k, v] of Object.entries(seed?.local ?? {})) win.localStorage.setItem(k, v);
    for (const [k, v] of Object.entries(seed?.session ?? {})) win.sessionStorage.setItem(k, v);

    // JSDOM implements neither; AppShell's ScrollToTop calls both after mount.
    win.Element.prototype.scrollTo = () => {};
    win.scrollTo = () => {};

    // The REAL pre-paint script, before any React code runs.
    win.eval(THEME_BOOT_SCRIPT);

    const restore = installGlobals(win);
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

    const recoverable: unknown[] = [];
    const consoleErrors: string[] = [];
    const realError = console.error;
    console.error = (...args: unknown[]) => {
        consoleErrors.push(args.map((a) => (typeof a === "string" ? a : a instanceof Error ? a.message : String(a))).join(" "));
    };

    // Imported AFTER the globals exist so react-dom/client sees a DOM (canUseDOM).
    const { hydrateRoot } = await import("react-dom/client");
    const container = win.document.getElementById("root") as HTMLElement;
    let root: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
        root = hydrateRoot(container, element, { onRecoverableError: (e) => recoverable.push(e) });
    });
    // Let post-hydration state (useHydrated flip, store re-renders, effects) settle.
    await act(async () => {
        await new Promise((r) => setTimeout(r, 50));
    });

    return {
        window: win,
        document: win.document,
        container,
        recoverable,
        consoleErrors,
        unmount: async () => {
            await act(async () => root?.unmount());
            console.error = realError;
            restore();
            win.close();
        },
    };
}
