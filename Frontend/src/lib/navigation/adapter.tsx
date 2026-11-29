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
    /** Current query string without "?". */
    search: string;
    push(href: string): void;
    replace(href: string): void;
    back(): void;
    /** Best-effort route prefetch of a LOCALIZED href ("/de/dashboard/"). Next only; tests may pass onPrefetch. */
    prefetch?(href: string): void;
    /** Last history action. Set by the memory adapter only (tests); Next does not expose it. */
    action?: "POP" | "PUSH" | "REPLACE";
}

const NavigationContext = createContext<NavigationAdapter | null>(null);

export function useNavigationAdapter(): NavigationAdapter {
    const ctx = useContext(NavigationContext);
    if (!ctx) throw new Error("useNavigationAdapter: no NavigationProvider mounted (NextNavigationProvider in app, MemoryNavigationProvider in tests).");
    return ctx;
}

/** Production adapter backed by the Next.js App Router. Needs a <Suspense> ancestor (useSearchParams). */
export function NextNavigationProvider({ children }: { children: ReactNode }) {
    const router = useRouter();
    const pathname = usePathname() ?? "/";
    const params = useNextSearchParams();
    const search = params?.toString() ?? "";

    // Browser back/forward buttons bypass back(); drop one-shot state on any history traversal.
    useEffect(() => {
        window.addEventListener("popstate", clearNavigationState);
        return () => window.removeEventListener("popstate", clearNavigationState);
    }, []);

    const value = useMemo<NavigationAdapter>(
        () => ({
            pathname,
            search,
            push: (href) => router.push(href),
            replace: (href) => router.replace(href),
            back: () => {
                clearNavigationState();
                router.back();
            },
            prefetch: (href) => router.prefetch(href),
        }),
        [router, pathname, search],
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

    const value = useMemo<NavigationAdapter>(() => ({ pathname, search, push, replace, back, action, prefetch: onPrefetch }), [pathname, search, push, replace, back, action, onPrefetch]);
    return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

/** True when a NavigationProvider is mounted (react-router `useInRouterContext` equivalent). */
export function useInRouterContext(): boolean {
    return useContext(NavigationContext) !== null;
}
