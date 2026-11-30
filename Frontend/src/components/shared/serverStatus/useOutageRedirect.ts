/**
 * useOutageRedirect.js — Sends the user to the 523 page, in-app, once per outage episode.
 *
 * WHAT THIS FILE DOES
 *   When the server-status store's own danger timer fires (`shouldRedirect`), stashes the
 *   `{code:523, returnTo}` hand-off (same shape HttpClient writes, so the 523 page's "Continue"
 *   returns the user to where they were) and calls `navigate(OUTAGE_ROUTE, { replace: true })`.
 *
 *   Once per episode: `handledEpisodeId` is module-level (survives StrictMode replays and remounts).
 *   The episode is marked handled even when the user is already on the outage route, so leaving it
 *   by SPA navigation in the same episode does not bounce them back.
 *
 * WCAG 2.2.1: this forced redirect is an ESSENTIAL time limit (the server is unreachable).
 *
 * SECURITY: CWE-601 — the hint is only a path; consumers re-validate with `sanitizeReturnTo`.
 * Big-O: O(1).
 */

import { useEffect } from "react";
import { useNavigate } from "@/lib/navigation";
import { getServerEpisode } from "@/utils/serverStatus";
import { returnToFor } from "@/utils/returnTo";
import { handOffErrorPagePayload } from "@/utils/storage";
import { OUTAGE_ROUTE } from "@/components/shared/serverStatus/outageRoute";

let handledEpisodeId = 0;

/**
 * @param {{ shouldRedirect: boolean, onOutageRoute: boolean, pathname: string, readSearch: () => string }} args
 * @returns {void}
 */
export interface UseOutageRedirectArgs {
    shouldRedirect: boolean;
    onOutageRoute: boolean;
    pathname: string;
    /** Query reader, called inside the effect (never in render). */
    readSearch: () => string;
}

export function useOutageRedirect({ shouldRedirect, onOutageRoute, pathname, readSearch }: UseOutageRedirectArgs): void {
    const navigate = useNavigate();
    useEffect(() => {
        if (!shouldRedirect) return;
        const episode = getServerEpisode();
        if (episode.id === 0 || episode.id === handledEpisodeId) return;
        handledEpisodeId = episode.id;
        if (onOutageRoute) return;
        handOffErrorPagePayload({ code: 523, title: null, message: null, requestId: null, retryAfter: null, returnTo: returnToFor(pathname, readSearch()) });
        navigate(OUTAGE_ROUTE, { replace: true });
    }, [shouldRedirect, onOutageRoute, pathname, readSearch, navigate]);
}

/** Test-only: forgets which episode was handled. */
export function _resetOutageRedirectForTests(): void {
    handledEpisodeId = 0;
}
