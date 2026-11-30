"use client";

/**
 * @/lib/navigation — locale-aware routing API for app code.
 *
 * Same surface the React Router era used (Link, NavLink, Navigate, useNavigate,
 * useLocation, useSearchParams), so migrating a file is an import swap. The
 * locale is invisible to app code:
 *   - reads  return the LOCALE-FREE path:  /de/dashboard/ → "/dashboard"
 *   - writes take a locale-free path and prefix the active locale.
 * BARE_ROUTES, breadcrumbs, returnTo and role redirects therefore keep working
 * on plain "/dashboard"-style paths.
 *
 * Search params: `useSearchParams()` is the ONLY hook that reads the query reactively, and it is the
 * only one that needs a local <Suspense> (Next bails the nearest boundary to client rendering during
 * static prerender). `useLocation()` never reads it in render; use `readSearch()` in effects/handlers.
 *
 * Prefetch: Link prefetches its route on INTENT only (pointer enter, focus, touch
 * start) via the adapter's optional `prefetch`. No viewport prefetch: IIS serves
 * static files with caching disabled, so every prefetch costs several requests.
 * Best effort, internal links only; opt out with `prefetch={false}`.
 */
import { useCallback, useEffect, useMemo, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from "react";

import { localizePath, splitLocalePath, type Locale } from "@/i18n/config";
import { useLocale } from "@/i18n/LocaleProvider";
import { useAdapterQuery, useNavigationAdapter } from "./adapter";
import { beginNavigation, readNavigationState, setNavigationState } from "./state";

export { MemoryNavigationProvider, NextNavigationProvider, useInRouterContext, type MemoryEntry } from "./adapter";

/**
 * Locale segment of the CURRENT URL ("/de/x/" → "de"), or null when the URL has none.
 * Unlike useLocale(), reads the URL, not the provider.
 */
export function useUrlLocale(): Locale | null {
    return splitLocalePath(useNavigationAdapter().pathname).locale;
}

export interface AppLocation {
    /** Locale-free path, no trailing slash: "/dashboard". */
    pathname: string;
    /** "?a=1" or "" — read at CALL time (effects/handlers only). Reactive reads: `useSearchParams()`. */
    readSearch(): string;
    hash: string;
    state: unknown;
    /** Active locale segment. */
    locale: string;
}

export function useLocation(): AppLocation {
    const nav = useNavigationAdapter();
    const locale = useLocale();
    const { path } = splitLocalePath(nav.pathname);
    const state = readNavigationState(path);
    const readSearch = useCallback((): string => {
        const query = nav.readQuery();
        return query ? `?${query}` : "";
    }, [nav]);
    return { pathname: path, readSearch, hash: "", state, locale };
}

export interface NavigateOptions {
    replace?: boolean;
    state?: unknown;
}

export type NavigateFunction = (to: string | number, options?: NavigateOptions) => void;

export function useNavigate(): NavigateFunction {
    const nav = useNavigationAdapter();
    const locale = useLocale();
    return useCallback(
        (to, options = {}) => {
            if (typeof to === "number") {
                if (to < 0) nav.back();
                return;
            }
            beginNavigation();
            setNavigationState(to, options.state);
            const href = localizePath(to, locale);
            if (options.replace) nav.replace(href);
            else nav.push(href);
        },
        [nav, locale],
    );
}

type SearchParamsInit = URLSearchParams | Record<string, string> | string;
export type SetSearchParams = (next: SearchParamsInit | ((prev: URLSearchParams) => SearchParamsInit), options?: { replace?: boolean }) => void;

/** Reactive query params. Under Next this CSR-bails the nearest <Suspense> at prerender: wrap callers in a local <Suspense>. */
export function useSearchParams(): [URLSearchParams, SetSearchParams] {
    const nav = useNavigationAdapter();
    const query = useAdapterQuery();
    const params = useMemo(() => new URLSearchParams(query), [query]);
    const setParams = useCallback<SetSearchParams>(
        (next, options = {}) => {
            const resolved = typeof next === "function" ? next(new URLSearchParams(query)) : next;
            const qs = new URLSearchParams(resolved).toString();
            const href = `${nav.pathname}${qs ? `?${qs}` : ""}`;
            if (options.replace) nav.replace(href);
            else nav.push(href);
        },
        [nav, query],
    );
    return [params, setParams];
}

/** Declarative redirect. Renders nothing; navigates after commit. */
export function Navigate({ to, replace = false, state }: { to: string; replace?: boolean; state?: unknown }) {
    const navigate = useNavigate();
    useEffect(() => {
        navigate(to, { replace, state });
    }, [navigate, to, replace, state]);
    return null;
}

type AnchorProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "className" | "children">;

export interface LinkProps extends AnchorProps {
    to: string;
    replace?: boolean;
    state?: unknown;
    className?: string;
    children?: ReactNode;
    /** Prefetch the route's RSC payload on hover/focus/touch (production adapter only). Default true. */
    prefetch?: boolean;
}

function isPlainLeftClick(e: MouseEvent<HTMLAnchorElement>): boolean {
    return e.button === 0 && !e.metaKey && !e.altKey && !e.ctrlKey && !e.shiftKey;
}

function useLinkHandlers(to: string, replace: boolean, state: unknown, target: string | undefined, onClick: AnchorProps["onClick"], prefetch: boolean) {
    const locale = useLocale();
    const navigate = useNavigate();
    const nav = useNavigationAdapter();
    const href = localizePath(to, locale);
    const internal = to.startsWith("/") && !to.startsWith("//");
    const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e);
        if (e.defaultPrevented || !internal || (target && target !== "_self") || !isPlainLeftClick(e)) return;
        e.preventDefault();
        navigate(to, { replace, state });
    };
    const handlePrefetch = () => {
        if (!prefetch || !internal || (target && target !== "_self") || !nav.prefetch) return;
        try {
            nav.prefetch(href);
        } catch {
            /* best-effort */
        }
    };
    return { href, handleClick, handlePrefetch };
}

/** Locale-aware anchor. Modifier / middle clicks keep native new-tab behaviour. */
export function Link({ to, replace = false, state, target, onClick, prefetch = true, onPointerEnter, onFocus, onTouchStart, children, ...rest }: LinkProps) {
    const { href, handleClick, handlePrefetch } = useLinkHandlers(to, replace, state, target, onClick, prefetch);
    return (
        <a
            {...rest}
            href={href}
            target={target}
            onClick={handleClick}
            onPointerEnter={(e) => {
                onPointerEnter?.(e);
                handlePrefetch();
            }}
            onFocus={(e) => {
                onFocus?.(e);
                handlePrefetch();
            }}
            onTouchStart={(e) => {
                onTouchStart?.(e);
                handlePrefetch();
            }}
        >
            {children}
        </a>
    );
}

export interface NavLinkRenderProps {
    isActive: boolean;
}

export interface NavLinkProps extends Omit<LinkProps, "className" | "children"> {
    end?: boolean;
    className?: string | ((p: NavLinkRenderProps) => string | undefined);
    children?: ReactNode | ((p: NavLinkRenderProps) => ReactNode);
}

/** Link that knows whether it matches the current route (aria-current + render props). */
export function NavLink({ to, end = false, className, children, ...rest }: NavLinkProps) {
    const { pathname } = useLocation();
    const target = splitLocalePath(to.split(/[?#]/)[0] ?? to).path;
    const isActive = end || target === "/" ? pathname === target : pathname === target || pathname.startsWith(`${target}/`);
    const cls = typeof className === "function" ? className({ isActive }) : className;
    const content = typeof children === "function" ? children({ isActive }) : children;
    return (
        <Link {...rest} to={to} className={cls} aria-current={isActive ? "page" : undefined}>
            {content}
        </Link>
    );
}
