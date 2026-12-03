/**
 * ServerLockGuard — Renders nothing; applies the server lock and the outage redirect.
 *
 * Mounted once in AppShell beside `ServerStatusWatch`, inside the NavigationProvider. While the server store shows a
 * visible restarting/unavailable episode every control is made inert (see `serverLockDom`), except on the
 * outage route itself. When the store escalates to danger it navigates to that route (`useOutageRedirect`).
 * The lock is a layout effect so nothing paints unlocked.
 *
 * WCAG 2.2.1: the forced redirect is an essential time limit (the server is unreachable).
 */

import { useLayoutEffect } from "react";
import { useLocation } from "@/lib/navigation";
import { isOutageRoute } from "@/components/shared/serverStatus/outageRoute";
import { applyServerLock } from "@/components/shared/serverStatus/serverLockDom";
import { useOutageRedirect } from "@/components/shared/serverStatus/useOutageRedirect";
import { useServerLock } from "@/components/shared/serverStatus/useServerLock";

/** @returns {null} */
export function ServerLockGuard() {
    const { locked, shouldRedirect } = useServerLock({ tick: false }); // never renders the countdown: no per-second re-render
    const { pathname, readSearch } = useLocation();
    const onOutage = isOutageRoute(pathname);
    useOutageRedirect({ shouldRedirect, onOutageRoute: onOutage, pathname, readSearch });
    useLayoutEffect(() => (locked && !onOutage ? applyServerLock(document) : undefined), [locked, onOutage]);
    return null;
}

export default ServerLockGuard;
