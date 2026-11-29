/**
 * memoryRoutes — minimal test-only <Routes>/<Route> + useNavigationType.
 *
 * The app no longer has a route config (Next's file system is the router), but a
 * few tests compose small ad-hoc trees. Supports exactly what they use:
 *   - <Route path="/x" element={…} />   exact match on the locale-free path
 *   - <Route path="*" element={…} />    fallback
 *   - <Route element={<Guard />}>…</Route>  layout route: the matched child is
 *     passed to the guard as `children` (ProtectedRoute takes children now).
 */
import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";

import { useLocation } from "@/lib/navigation";
import { useNavigationAdapter } from "@/lib/navigation/adapter";

interface RouteProps {
    path?: string;
    element?: ReactElement<{ children?: ReactNode }>;
    children?: ReactNode;
}

export function Route(_props: RouteProps): null {
    return null; // configuration only — <Routes> reads the props
}

function match(children: ReactNode, pathname: string): ReactNode | null {
    let fallback: ReactNode | null = null;
    for (const child of Children.toArray(children)) {
        if (!isValidElement<RouteProps>(child)) continue;
        const { path, element, children: nested } = child.props;
        if (path === undefined && nested) {
            const inner = match(nested, pathname);
            if (inner !== null) return element ? cloneElement(element, undefined, inner) : inner;
            continue;
        }
        if (path === "*") fallback = element ?? null;
        else if (path === pathname) return element ?? null;
    }
    return fallback;
}

export function Routes({ children }: { children: ReactNode }) {
    const { pathname } = useLocation();
    return <>{match(children, pathname)}</>;
}

/** react-router `useNavigationType` over the memory adapter's last action. */
export function useNavigationType(): "POP" | "PUSH" | "REPLACE" {
    return useNavigationAdapter().action ?? "POP";
}
