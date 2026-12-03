/**
 * layoutStore — external store for the shell layout mode (no React, no "use client").
 *
 * `LayoutProvider` reads it with `useSyncExternalStore`, so prerender and the hydration pass use
 * `getServerLayout()` (the build-time env default) and the stored preference applies right after.
 * Persistence happens only in `writeLayout` (called from setters), never from an effect.
 */
export type LayoutMode = "top" | "sidebar";

export const LAYOUT_KEY = "aumovio-layout";

const ENV_DEFAULT: LayoutMode = process.env.NEXT_PUBLIC_LAYOUT_MODE === "top" ? "top" : "sidebar";

// Set only when persisting failed (private mode): keeps the choice alive for this document.
let memoryOverride: LayoutMode | null = null;

const listeners = new Set<() => void>();

/** Build-time constant used for prerender and the hydration pass. */
export function getServerLayout(): LayoutMode {
    return ENV_DEFAULT;
}

export function readLayout(): LayoutMode {
    if (memoryOverride) return memoryOverride;
    try {
        const stored = localStorage.getItem(LAYOUT_KEY);
        if (stored === "top" || stored === "sidebar") return stored;
    } catch {
        /* localStorage unavailable (private mode) — fall through to the default */
    }
    return ENV_DEFAULT;
}

export function writeLayout(mode: LayoutMode): void {
    if (mode !== "top" && mode !== "sidebar") return;
    try {
        localStorage.setItem(LAYOUT_KEY, mode);
        memoryOverride = null;
    } catch {
        memoryOverride = mode;
    }
    for (const cb of [...listeners]) cb();
}

export function subscribeLayout(cb: () => void): () => void {
    listeners.add(cb);
    return () => {
        listeners.delete(cb);
    };
}

/** Test-only: forget the memory override and subscribers. */
export function _resetLayoutStoreForTests(): void {
    memoryOverride = null;
    listeners.clear();
}
