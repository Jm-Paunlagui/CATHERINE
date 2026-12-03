import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
let requested = false;

/**
 * Marks the global toast host for lazy mounting.
 *
 * @returns {void} No-op after the first request.
 * @example requestToastContainer()
 */
export function requestToastContainer(): void {
    if (requested) return;
    requested = true;
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

function getSnapshot(): boolean {
    return requested;
}

/**
 * Reads whether the app should mount its lazy notification container.
 *
 * @returns {boolean} Whether a toast has requested the global host.
 * @example const requested = useToastContainerRequested()
 */
export function useToastContainerRequested(): boolean {
    return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
