/**
 * One-shot navigation state (react-router `location.state` equivalent).
 *
 * Next.js has no history state. ProtectedRoute hands `_serverError` to the error
 * page via `<Navigate state>`; this module-scoped slot carries it, keyed by the
 * locale-free destination path. Overwritten (or cleared) by the next navigation.
 */
import { splitLocalePath } from "@/i18n/config";

let pending: { path: string; state: unknown } | null = null;

function pathOf(href: string): string {
    return splitLocalePath(href.split(/[?#]/)[0] ?? href).path;
}

export function setNavigationState(href: string, state: unknown): void {
    pending = state === undefined || state === null ? null : { path: pathOf(href), state };
}

export function readNavigationState(appPath: string): unknown {
    return pending && pending.path === appPath ? pending.state : null;
}
