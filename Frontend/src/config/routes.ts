/**
 * Route classification shared by the shell, the cross-tab sign-out listener and the
 * auth boot guard. Pure module: no React, no browser access.
 *
 * All paths are LOCALE-FREE (the output of `currentAppPath()` / `useLocation().pathname`).
 */
import { ERROR_PAGE_ROUTES } from "@/constants/httpStatus";

/** Routes rendered without navbar/sidebar/breadcrumb/footer. Locale-free. */
export const BARE_ROUTES: readonly string[] = ["/auth", "/", "/user/logout", "/unauthorized", "/login-timeout", "/invalid-token", "/bad-request", "/page-not-found", "/too-many-requests", "/service-is-currently-unavailable", "/signature-mismatch", "/auth/change-password"];

/** Routes that get the navbar even in sidebar layout. Empty in the template. */
export const NAVBAR_ONLY_ROUTES: readonly string[] = [];

function matches(routes: readonly string[], pathname: string): boolean {
    return routes.some((r) => pathname === r || pathname.startsWith(`${r}/`));
}

export function isBareRoute(pathname: string): boolean {
    return matches(BARE_ROUTES, pathname);
}

export function isNavbarOnlyRoute(pathname: string): boolean {
    return matches(NAVBAR_ONLY_ROUTES, pathname);
}

/** True on the outage (523) and throttled (429) pages: a boot-time CSRF failure must not redirect from them. */
export function isBootErrorRoute(appPath: string): boolean {
    return appPath.startsWith(ERROR_PAGE_ROUTES[523]) || appPath.startsWith(ERROR_PAGE_ROUTES[429]);
}
