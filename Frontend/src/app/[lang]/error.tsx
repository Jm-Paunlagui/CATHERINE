"use client";

/**
 * Segment error boundary for every localised route (Next `error.tsx`).
 *
 * Wraps the page and the nested route-group layouts, but NOT [lang]/layout.tsx, so the shell chrome
 * (Navbar/Sidebar/banners in AppShell) stays mounted while a page crashes. Next resets the boundary
 * on navigation, so moving to another route clears the error (same semantics as the old
 * `key={pathname}` boundary).
 *
 * Reporting mirrors ErrorBoundary.componentDidCatch: clientLogger.error() once per error, keeping
 * the server-assigned Request ID for the support tag. Rendering is the shared ErrorFallback, which
 * hides the message outside development (CWE-209). A stale-chunk failure reloads once (staleChunkReload).
 *
 * "Try again" calls `reset()` (clear the boundary, re-render the children). Next 16.3+ also passes
 * `retry()`, which additionally re-fetches the segment from the server; a static export has no
 * server data to re-fetch, so `reset()` is the right primitive here.
 */
import { useEffect, useRef, useState } from "react";

import { ErrorFallback } from "@/components/feedback/ErrorFallback";
import clientLogger from "@/utils/clientLogger";
import { isChunkLoadError, reloadOnceForStaleChunk } from "@/utils/staleChunkReload";

export interface SegmentErrorProps {
    /** The thrown value. Client-component throws arrive as-is (may not be an Error). */
    error: unknown;
    reset: () => void;
}

type ErrorWithRequestId = Error & { requestId?: string | null };

function toError(value: unknown): ErrorWithRequestId {
    return value instanceof Error ? value : new Error(typeof value === "string" ? value : "Unknown error");
}

export default function LocaleError({ error, reset }: SegmentErrorProps) {
    const err = toError(error);
    const [loggedId, setLoggedId] = useState<{ error: unknown; id: string | null } | null>(null);
    const reportedFor = useRef<unknown>(null);

    useEffect(() => {
        // Once per error (StrictMode re-runs effects; the ref survives the re-run).
        if (reportedFor.current === error) return;
        reportedFor.current = error;
        void clientLogger.error(err, undefined).then((serverRequestId) => {
            if (serverRequestId) setLoggedId({ error, id: serverRequestId });
        });
        // A redeploy removed this tab's chunks: reload once for the new HTML instead of showing the fallback.
        if (isChunkLoadError(error)) reloadOnceForStaleChunk();
    }, [error, err]);

    const requestId = err.requestId ?? (loggedId && loggedId.error === error ? loggedId.id : null);
    return <ErrorFallback requestId={requestId} error={err} onRetry={reset} />;
}
