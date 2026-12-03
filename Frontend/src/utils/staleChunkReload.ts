/**
 * Stale-chunk recovery (deployment-only failure mode). A redeploy replaces every hashed chunk under
 * /_next/static; a tab left open on the old HTML then fails to load a chunk. Reload once to pick up the
 * new HTML; the timestamp guard stops a loop if the reload does not fix it (the error UI renders instead).
 *
 * Used by the window error listeners (AppProviders) and by the error boundaries: React does not
 * re-dispatch errors it catches in a boundary (e.g. a failed `next/dynamic` chunk) to `window`.
 */

const CHUNK_RELOAD_KEY = "app:chunk-reload-at";
const CHUNK_RELOAD_COOLDOWN_MS = 60_000;

/** Webpack/Turbopack `ChunkLoadError`, or a failed native dynamic import. */
export function isChunkLoadError(reason: unknown): boolean {
    const name = (reason as { name?: unknown } | null)?.name;
    const message = (reason as { message?: unknown } | null)?.message;
    return name === "ChunkLoadError" || (typeof message === "string" && /Loading chunk .* failed|Failed to fetch dynamically imported module/.test(message));
}

/** Reloads only when the cooldown can be persisted, avoiding loops if storage is blocked. */
export function reloadOnceForStaleChunk(reload: () => void = () => window.location.reload()): boolean {
    try {
        const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) ?? 0);
        if (Date.now() - last < CHUNK_RELOAD_COOLDOWN_MS) return false;
        sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
    } catch {
        return false;
    }
    reload();
    return true;
}
