/**
 * One-shot navigation state (react-router `location.state` equivalent).
 *
 * Next.js has no history state. ProtectedRoute hands `_serverError` to the error
 * page via `<Navigate state>`; this module-scoped slot carries it, keyed by the
 * locale-free destination path.
 *
 * One-shot per navigation: the slot is stamped with a navigation counter that every
 * `useNavigate` call (`beginNavigation`) and every `back()` / popstate
 * (`clearNavigationState`) advances. State is only returned while the stamp still
 * matches, so history back/forward can never re-serve a stale `_serverError` (CWE-200).
 * Reads do NOT mutate, so React StrictMode double-render sees the same value twice.
 */
import { splitLocalePath } from "@/i18n/config";

let navigationId = 0;
let pending: { path: string; state: unknown; stamp: number } | null = null;

function pathOf(href: string): string {
    return splitLocalePath(href.split(/[?#]/)[0] ?? href).path;
}

/** Mark the start of a new navigation; state set before this point becomes unreadable. */
export function beginNavigation(): void {
    navigationId += 1;
}

/** History traversal / explicit clear: advance the counter and drop the slot. */
export function clearNavigationState(): void {
    navigationId += 1;
    pending = null;
}

export function setNavigationState(href: string, state: unknown): void {
    pending = state === undefined || state === null ? null : { path: pathOf(href), state, stamp: navigationId };
}

export function readNavigationState(appPath: string): unknown {
    return pending && pending.stamp === navigationId && pending.path === appPath ? pending.state : null;
}
