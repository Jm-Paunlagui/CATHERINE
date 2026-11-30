"use client";

/**
 * Navigation adapter — the one seam between app code and the router.
 *
 * App code never imports next/navigation directly; it goes through
 * `@/lib/navigation`, which reads this adapter. Production mounts
 * NextNavigationProvider; tests mount MemoryNavigationProvider. Same API both ways,
 * so components are testable without mocking Next internals.
 */
import { usePathname, useRouter, useSearchParams as useNextSearchParams } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { clearNavigationState, setNavigationState } from "./state";

export interface NavigationAdapter {
    /** Full browser pathname, locale included: "/de/dashboard/". */
    pathname: string;
    /**
     * Current query string WITHOUT "?", read at CALL time. For effects and event handlers only,
     * never during render: render-time reads must go through `useAdapterQuery()` (reactive).
     */
    readQuery(): string;
    push(href: string): void;
    replace(href: string): void;
    back(): void;
    /** Best-effort route prefetch of a LOCALIZED href ("/de/dashboard/"). Next only; tests may pass onPrefetch. */
    prefetch?(href: string): void;
    /** Last history action. Set by the memory adapter only (tests); Next does not expose it. */
    action?: "POP" | "PUSH" | "REPLACE";
}

const NavigationContext = createContext<NavigationAdapter | null>(null);

/** Memory adapter only: carries the reactive query to `useAdapterQuery` (not exported from the package index). */
const MemoryQueryContext = createContext<string | null>(null);

/**
 * Reactive query string (no "?"). Under Next this reads next/navigation `useSearchParams`, which
 * CSR-bails the nearest <Suspense> during static prerender: every caller needs a LOCAL <Suspense>
 * around the reader. The memory adapter (tests) answers from `MemoryQueryContext` instead.
 */
export function useAdapterQuery(): string {
    const memory = useContext(MemoryQueryContext);
    const next = useNextSearchParams();
    return memory ?? next?.toString() ?? "";
}

export function useNavigationAdapter(): NavigationAdapter {
    const ctx = useContext(NavigationContext);
    if (!ctx) throw new Error("useNavigationAdapter: no NavigationProvider mounted (NextNavigationProvider in app, MemoryNavigationProvider in tests).");
    return ctx;
}

/**
 * Production adapter backed by the Next.js App Router. No Suspense needed: it never calls
 * `useSearchParams` (only `useAdapterQuery` does), so it does not bail the tree out of prerender.
 */
export function NextNavigationProvider({ children }: { children: ReactNode }) {
    const router = useRouter();
    const pathname = usePathname() ?? "/";

    // Browser back/forward buttons bypass back(); drop one-shot state on any history traversal.
    useEffect(() => {
        window.addEventListener("popstate", clearNavigationState);
        return () => window.removeEventListener("popstate", clearNavigationState);
    }, []);

    const value = useMemo<NavigationAdapter>(
        () => ({
            pathname,
            readQuery: () => window.location.search.replace(/^\?/, ""),
            push: (href) => router.push(href),
            replace: (href) => router.replace(href),
            back: () => {
                clearNavigationState();
                router.back();
            },
            prefetch: (href) => router.prefetch(href),
        }),
        [router, pathname],
    );
    return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

/** In-memory adapter for tests (replaces react-router's MemoryRouter). */
/** A history entry: "/path?x=1" or react-router style { pathname, search, state }. */
export type MemoryEntry = string | { pathname: string; search?: string; state?: unknown };

function entryHref(entry: MemoryEntry): string {
    if (typeof entry === "string") return entry;
    const search = entry.search ? (entry.search.startsWith("?") ? entry.search : `?${entry.search}`) : "";
    return `${entry.pathname}${search}`;
}

export function MemoryNavigationProvider({
    initialEntries = ["/"],
    onPrefetch,
    children,
}: {
    initialEntries?: MemoryEntry[];
    /** Test hook: called with the localized href when a Link requests a prefetch. */
    onPrefetch?: (href: string) => void;
    children: ReactNode;
}) {
    const [action, setAction] = useState<"POP" | "PUSH" | "REPLACE">("POP");
    const [stack, setStack] = useState<string[]>(() => {
        const hrefs = initialEntries.length ? initialEntries.map(entryHref) : ["/"];
        // State belongs to the entry: set it from the last entry, or clear any left by a previous render.
        const last = initialEntries[initialEntries.length - 1];
        setNavigationState(last === undefined ? "/" : entryHref(last), last !== undefined && typeof last !== "string" ? last.state : undefined);
        return hrefs;
    });
    const current = stack[stack.length - 1] ?? "/";
    const [pathname = "/", search = ""] = current.split("?");

    const push = useCallback((href: string) => {
        setAction("PUSH");
        setStack((s) => [...s, href]);
    }, []);
    const replace = useCallback((href: string) => {
        setAction("REPLACE");
        setStack((s) => [...s.slice(0, -1), href]);
    }, []);
    const back = useCallback(() => {
        clearNavigationState();
        setAction("POP");
        setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
    }, []);

    const value = useMemo<NavigationAdapter>(() => ({ pathname, readQuery: () => search, push, replace, back, action, prefetch: onPrefetch }), [pathname, search, push, replace, back, action, onPrefetch]);
    return (
        <NavigationContext.Provider value={value}>
            <MemoryQueryContext.Provider value={search}>{children}</MemoryQueryContext.Provider>
        </NavigationContext.Provider>
    );
}

/** True when a NavigationProvider is mounted (react-router `useInRouterContext` equivalent). */
export function useInRouterContext(): boolean {
    return useContext(NavigationContext) !== null;
}
