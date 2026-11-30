"use client";

import { useSyncExternalStore } from "react";

const subscribeNoop = (): (() => void) => () => {};

/**
 * False during prerender and the hydration pass, true afterwards (and on any client-only mount).
 * Gate render output that depends on browser-only values with this so the first client pass
 * matches the server HTML (no hydration mismatch), then React re-renders with the real value.
 */
export function useHydrated(): boolean {
    return useSyncExternalStore(
        subscribeNoop,
        () => true,
        () => false,
    );
}
