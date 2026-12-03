/**
 * helpArticles.store.ts — lazy, per-locale client cache of the Help article corpus.
 *
 * The corpus is NOT in any page's HTML/RSC payload except the Help Center route (which seeds
 * `HelpArticlesProvider` on the server). Everywhere else the global Help Assistant pulls the static,
 * build-emitted `/<lang>/help-articles.json` (see `app/[lang]/help-articles.json/route.ts`) the first
 * time the panel is opened (or the launcher is hovered/focused).
 *
 * WHY RAW `fetch`, NOT `httpClient`
 * ─────────────────────────────────
 * `httpClient` targets the API base URL (`NEXT_PUBLIC_API_BASE_URL`) and carries CSRF/auth/retry
 * semantics for the Express backend. This is a same-origin STATIC asset from the export (`out/`),
 * like `QRCode`'s logo fetch — no credentials, no API, no mutation.
 *
 * STORE CONTRACT
 * ──────────────
 * - One entry per locale in module scope; survives route changes and panel close/open.
 * - In-flight dedupe: concurrent `loadHelpArticles(locale)` calls share one request.
 * - A failed load resets to `error`; the next `loadHelpArticles` retries (no automatic retry loop).
 * - `subscribe` / `getHelpArticlesSnapshot` are shaped for `useSyncExternalStore`; snapshots are
 *   immutable and identity-stable until the state changes.
 *
 * SECURITY
 * ────────
 * - CWE-79: the payload is plain text rendered through React text nodes (`AnswerBody`,
 *   `renderHelpDetail`); nothing is parsed as HTML.
 * - CWE-20: minimal shape check (`categories` array) plus `mergeHelpCategories`, which throws on any
 *   missing category/article ID — a malformed or stale file becomes `error`, never a crash.
 * - CWE-918/601: the URL is built from the validated `Locale` union only; same-origin, no user input.
 *
 * Complexity: O(C + A) merge once per locale per page load; O(1) snapshot reads.
 *
 * @module helpArticles.store
 */

import type { Locale } from "@/i18n/config";
import { mergeHelpCategories, type HelpCategory } from "@/features/support/help/help.data";
import type { HelpArticlesData, HelpArticlesStatus } from "@/features/support/help/help.types";

/** Immutable store snapshot for one locale. */
export interface HelpArticlesSnapshot {
    status: HelpArticlesStatus;
    /** Assembled categories; empty until `status === "ready"`. */
    categories: readonly HelpCategory[];
}

const EMPTY: readonly HelpCategory[] = Object.freeze([]);
const IDLE: HelpArticlesSnapshot = Object.freeze({ status: "idle", categories: EMPTY });
const LOADING: HelpArticlesSnapshot = Object.freeze({ status: "loading", categories: EMPTY });
const ERROR: HelpArticlesSnapshot = Object.freeze({ status: "error", categories: EMPTY });

const snapshots = new Map<Locale, HelpArticlesSnapshot>();
const inFlight = new Map<Locale, Promise<void>>();
const listeners = new Set<() => void>();

function publish(locale: Locale, snapshot: HelpArticlesSnapshot): void {
    snapshots.set(locale, snapshot);
    listeners.forEach((listener) => listener());
}

/**
 * Same-origin URL of one locale's static corpus. No basePath/assetPrefix is configured
 * (next.config.ts); if one is ever added, prefix it here.
 *
 * @param locale — validated route locale
 * @returns e.g. `/de/help-articles.json`
 */
export function helpArticlesUrl(locale: Locale): string {
    return `/${locale}/help-articles.json`;
}

/** Minimal runtime shape check for the fetched JSON (CWE-20). */
function isHelpArticlesData(value: unknown): value is HelpArticlesData {
    return typeof value === "object" && value !== null && Array.isArray((value as { categories?: unknown }).categories);
}

/**
 * Subscribe to store changes (any locale). `useSyncExternalStore`-compatible.
 *
 * @param listener — called after every state change
 * @returns unsubscribe
 */
export function subscribeHelpArticles(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

/**
 * Current snapshot for a locale (`idle` when never requested). Identity-stable between changes.
 *
 * @param locale — validated route locale
 */
export function getHelpArticlesSnapshot(locale: Locale): HelpArticlesSnapshot {
    return snapshots.get(locale) ?? IDLE;
}

/** Server/prerender snapshot: always `idle` — the corpus is never part of the shell's HTML. */
export function getServerHelpArticlesSnapshot(): HelpArticlesSnapshot {
    return IDLE;
}

/**
 * Prime the cache with already-assembled categories (the Help Center's server seed), so a later
 * Assistant open on another route skips the network. No-op when the locale is already ready.
 *
 * @param locale — validated route locale
 * @param categories — output of `mergeHelpCategories` for that locale
 */
export function primeHelpArticles(locale: Locale, categories: readonly HelpCategory[]): void {
    if (getHelpArticlesSnapshot(locale).status === "ready") return;
    publish(locale, Object.freeze({ status: "ready", categories }));
}

/**
 * Load one locale's corpus once. Ready → resolves immediately; in flight → shares the pending
 * request; idle/error → fetches. Never rejects (failure is reported through the snapshot).
 *
 * @param locale — validated route locale
 * @returns settles when the load attempt finishes
 */
export function loadHelpArticles(locale: Locale): Promise<void> {
    if (getHelpArticlesSnapshot(locale).status === "ready") return Promise.resolve();
    const pending = inFlight.get(locale);
    if (pending) return pending;

    publish(locale, LOADING);
    const request = (async () => {
        try {
            // Resolved against the page origin: same-origin by construction (CWE-918), absolute for non-browser fetch impls.
            const url = new URL(helpArticlesUrl(locale), window.location.origin);
            const res = await fetch(url, { credentials: "same-origin", headers: { Accept: "application/json" } });
            if (!res.ok) throw new Error(`Help articles request failed (${res.status})`);
            const json: unknown = await res.json();
            if (!isHelpArticlesData(json)) throw new Error("Help articles payload has no categories array");
            publish(locale, Object.freeze({ status: "ready", categories: mergeHelpCategories(json) }));
        } catch {
            // Detail deliberately not logged/surfaced (CWE-209); the panel shows a localised retry state.
            publish(locale, ERROR);
        } finally {
            inFlight.delete(locale);
        }
    })();
    inFlight.set(locale, request);
    return request;
}

/** Test-only: forget every cached locale and in-flight request. */
export function resetHelpArticlesStore(): void {
    snapshots.clear();
    inFlight.clear();
    listeners.forEach((listener) => listener());
}
