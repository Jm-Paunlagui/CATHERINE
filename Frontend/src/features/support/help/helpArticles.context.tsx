"use client";

/**
 * helpArticles.context.tsx — gives client consumers ONE locale's assembled Help corpus plus its load state.
 *
 * Two modes:
 *   - SEEDED (`value` given): the Help Center route (`Help.page.tsx`, server) passes
 *     `getHelpArticles(lang)`; the articles prerender into that route's HTML, `status` is `ready`
 *     from the first render, and no request is made. The seed also primes the module cache so a
 *     later Assistant open on another route skips the network.
 *   - LAZY (no `value`): mounted by `AppShell` around the global HelpAssistant. Starts `idle`; the
 *     consumer calls `load()` (first panel open / launcher hover) and the per-locale store fetches
 *     the static `/<lang>/help-articles.json` once.
 *
 * Type-only import of the data shape and no locale-module import — the corpus never reaches a client
 * chunk (test/security/client-feature-text-imports.test.ts).
 *
 * @module helpArticles.context
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";

import { mergeHelpCategories, type HelpCategory } from "@/features/support/help/help.data";
import { getHelpArticlesSnapshot, getServerHelpArticlesSnapshot, loadHelpArticles, primeHelpArticles, subscribeHelpArticles } from "@/features/support/help/helpArticles.store";
import type { HelpArticlesData, HelpArticlesStatus } from "@/features/support/help/help.types";
import { useLocale } from "@/i18n/LocaleProvider";

/** What {@link useHelpArticles} returns. */
export interface HelpArticlesContextValue {
    status: HelpArticlesStatus;
    /** Assembled categories (metadata + localised copy, detail rendered); empty until `ready`. */
    categories: readonly HelpCategory[];
    /** Start (or retry after `error`) the load. Idempotent; no-op when seeded or ready. */
    load: () => void;
}

const HelpArticlesContext = createContext<HelpArticlesContextValue | null>(null);

const noop = (): void => {};

function SeededProvider({ value, children }: { value: HelpArticlesData; children: ReactNode }) {
    const locale = useLocale();
    // O(C + A) once per seed identity (server value is stable per locale).
    const categories = useMemo(() => mergeHelpCategories(value), [value]);
    useEffect(() => primeHelpArticles(locale, categories), [locale, categories]);
    const ctx = useMemo<HelpArticlesContextValue>(() => ({ status: "ready", categories, load: noop }), [categories]);
    return <HelpArticlesContext.Provider value={ctx}>{children}</HelpArticlesContext.Provider>;
}

function LazyProvider({ children }: { children: ReactNode }) {
    const locale = useLocale();
    const snapshot = useSyncExternalStore(
        subscribeHelpArticles,
        () => getHelpArticlesSnapshot(locale),
        getServerHelpArticlesSnapshot,
    );
    const load = useCallback(() => {
        void loadHelpArticles(locale);
    }, [locale]);
    const ctx = useMemo<HelpArticlesContextValue>(() => ({ status: snapshot.status, categories: snapshot.categories, load }), [snapshot, load]);
    return <HelpArticlesContext.Provider value={ctx}>{children}</HelpArticlesContext.Provider>;
}

/**
 * Provide the active locale's Help corpus to the subtree.
 *
 * @param props.value — optional server seed (`getHelpArticles(locale)`); omit for lazy loading
 */
export function HelpArticlesProvider({ value, children }: { value?: HelpArticlesData; children: ReactNode }) {
    return value ? <SeededProvider value={value}>{children}</SeededProvider> : <LazyProvider>{children}</LazyProvider>;
}

/**
 * Read the active locale's Help corpus + load state. Throws outside `HelpArticlesProvider` — a missing
 * provider is a wiring bug.
 *
 * @returns `{ status, categories, load }`
 */
export function useHelpArticles(): HelpArticlesContextValue {
    const value = useContext(HelpArticlesContext);
    if (!value) throw new Error("useHelpArticles must be used inside <HelpArticlesProvider>");
    return value;
}
