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
 * Link delegates client navigation and native prefetch to next/link. Its default
 * prefetch policy follows Next.js; pass `prefetch={false}` to opt out.
 */
import NextLink from "next/link";
import type { Route } from "next";
import { useCallback, useEffect, useMemo, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from "react";

import { localizePath, splitLocalePath, type Locale } from "@/i18n/config";
import { useLocale } from "@/i18n/LocaleProvider";
import type { AppPath, LinkTarget, NavigationPath } from "./types";
import { useAdapterQuery, useNavigationAdapter } from "./adapter";
import { beginNavigation, readNavigationState, setNavigationState } from "./state";

export { MemoryNavigationProvider, NextNavigationProvider, useInRouterContext, type MemoryEntry } from "./adapter";
export type { AppPath, LinkTarget, NavigationPath } from "./types";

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

export type NavigateFunction = (to: NavigationPath | number, options?: NavigateOptions) => void;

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
export function Navigate({ to, replace = false, state }: { to: NavigationPath; replace?: boolean; state?: unknown }) {
    const navigate = useNavigate();
    useEffect(() => {
        navigate(to, { replace, state });
    }, [navigate, to, replace, state]);
    return null;
}

type AnchorProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "className" | "children">;

export interface LinkProps extends AnchorProps {
    to: LinkTarget;
    replace?: boolean;
    scroll?: boolean;
    state?: unknown;
    className?: string;
    children?: ReactNode;
    /** Next.js prefetch policy; unset uses Next's native default. */
    prefetch?: boolean | null;
}

function isPlainLeftClick(e: MouseEvent<HTMLAnchorElement>): boolean {
    return e.button === 0 && !e.metaKey && !e.altKey && !e.ctrlKey && !e.shiftKey;
}

function isInternalTarget(to: LinkTarget): to is NavigationPath {
    return to.startsWith("/") && !to.startsWith("//");
}

function useLinkHandlers(to: LinkTarget, state: unknown, target: string | undefined, onClick: AnchorProps["onClick"]) {
    const locale = useLocale();
    const navigate = useNavigate();
    const nav = useNavigationAdapter();
    const href = localizePath(to, locale);
    const internal = isInternalTarget(to);
    const handleClick = (e: MouseEvent<HTMLAnchorElement>, replace: boolean) => {
        onClick?.(e);
        if (e.defaultPrevented || !internal || (target && target !== "_self") || !isPlainLeftClick(e)) return;
        if (nav.kind === "memory") {
            e.preventDefault();
            navigate(to, { replace, state });
            return;
        }
        beginNavigation();
        setNavigationState(to, state);
    };
    return { href, handleClick, kind: nav.kind };
}

/** Locale-aware anchor. Modifier / middle clicks keep native new-tab behaviour. */
export function Link({ to, replace = false, scroll, state, target, onClick, prefetch, children, ...rest }: LinkProps) {
    const { href, handleClick, kind } = useLinkHandlers(to, state, target, onClick);
    const clickHandler = (event: MouseEvent<HTMLAnchorElement>) => handleClick(event, replace);
    if (kind === "memory") {
        return (
            <a {...rest} href={href} target={target} onClick={clickHandler}>
                {children}
            </a>
        );
    }
    return (
        <NextLink
            {...rest}
            href={href as Route}
            target={target}
            replace={replace}
            scroll={scroll}
            prefetch={prefetch}
            onClick={clickHandler}
        >
            {children}
        </NextLink>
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
