"use client";

/**
 * AppProviders — the client provider chain + boot logic (ex-main.jsx).
 *
 * Mounted by src/app/[lang]/layout.tsx INSIDE the server-fed LocaleProvider:
 *
 *   LocaleProvider (server props) → AppProviders (telemetry + cross-tab sign-out effects)
 *     → NextNavigationProvider → ClientProviderChain =
 *       ThemeProvider → CsrfProvider → <CsrfBootRedirect/> + LayoutProvider → VersionProvider
 *       → ErrorBoundary → AppShell
 *
 * No Suspense and no render gate: NextNavigationProvider never reads search params, so public pages
 * prerender their real markup; readers of `useSearchParams()` bring their own local <Suspense>.
 * The CSRF token initialises in the background (CsrfProvider); every mutation still awaits it
 * (HttpClient → ensureTokenReady) and boot failures redirect from CsrfBootRedirect.
 */
import { useEffect, type ReactNode, type ReactElement } from "react";

import { ErrorBoundary } from "@/components/feedback/ErrorBoundary";
import AppShell from "@/components/layout/AppShell";
import { API_BASE_URL } from "@/config/apiBase";
import { LayoutProvider } from "@/contexts/layout/LayoutContext";
import { CsrfProvider } from "@/contexts/security/CsrfContext";
import { ThemeProvider } from "@/contexts/theme/ThemeContext";
import { VersionProvider } from "@/contexts/version/VersionContext";
import { startCrossTabSignoutListener } from "@/lib/auth/crossTabSignout";
import { NextNavigationProvider } from "@/lib/navigation";
import { currentAppPath } from "@/lib/navigation/hard";
import { CsrfBootRedirect } from "./CsrfBootRedirect";
import { frontendMetrics } from "@/utils/frontendMetrics";
import { initWebVitals } from "@/utils/webVitals";

// ─── Frontend observability bootstrap ─────────────────────────────────────────
// Once per document, as early as possible — before auth/CSRF, even on /auth.
// Web Vitals + uncaught errors → POST /api/v1/metrics/frontend (no auth).
let telemetryStarted = false;

const CHUNK_RELOAD_KEY = "app:chunk-reload-at";
const CHUNK_RELOAD_COOLDOWN_MS = 60_000;

function isChunkLoadError(reason: unknown): boolean {
    const name = (reason as { name?: unknown } | null)?.name;
    const message = (reason as { message?: unknown } | null)?.message;
    return name === "ChunkLoadError" || (typeof message === "string" && /Loading chunk .* failed|Failed to fetch dynamically imported module/.test(message));
}

/**
 * Stale-chunk recovery (deployment-only failure mode). A redeploy replaces every
 * hashed chunk under /_next/static; a tab left open on the old HTML then 404s a
 * chunk. Reload once to pick up the new HTML; the timestamp guard stops a loop if
 * the reload does not fix it (the root ErrorBoundary renders instead).
 */
function reloadOnceForStaleChunk(): boolean {
    let last = 0;
    try {
        last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) ?? 0);
    } catch {
        /* storage blocked — fall through to one reload */
    }
    if (Date.now() - last < CHUNK_RELOAD_COOLDOWN_MS) return false;
    try {
        sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
    } catch {
        /* ignore */
    }
    window.location.reload();
    return true;
}

function startTelemetry(): void {
    if (telemetryStarted) return;
    telemetryStarted = true;
    frontendMetrics.init(API_BASE_URL);
    initWebVitals(({ name, value, rating }: { name: string; value: number; rating: string }) => frontendMetrics.recordVital(name, value, rating));
    window.addEventListener("error", (e) => {
        frontendMetrics.recordError(e.error || e.message, { page: currentAppPath(), source: "window.error" });
        if (isChunkLoadError(e.error)) reloadOnceForStaleChunk();
    });
    window.addEventListener("unhandledrejection", (e) => {
        frontendMetrics.recordError(e.reason || "Unhandled promise rejection", { page: currentAppPath(), source: "unhandledrejection" });
        if (isChunkLoadError(e.reason)) reloadOnceForStaleChunk();
    });
}

/** The client provider chain below the navigation provider. Exported so tests and the hydration harness mount the real chain. */
export function ClientProviderChain({ children }: { children: ReactNode }): ReactElement {
    return (
        <ThemeProvider>
            <CsrfProvider>
                <CsrfBootRedirect />
                <LayoutProvider>
                    <VersionProvider>
                        {/* Root boundary — LAST line of defence for the shell itself. */}
                        <ErrorBoundary>
                            <AppShell>{children}</AppShell>
                        </ErrorBoundary>
                    </VersionProvider>
                </LayoutProvider>
            </CsrfProvider>
        </ThemeProvider>
    );
}

export default function AppProviders({ children }: { children: ReactNode }): ReactElement {
    useEffect(() => {
        startTelemetry();
    }, []);

    // Mounted exactly once per document (AppProviders sits under the root layout).
    useEffect(() => startCrossTabSignoutListener(), []);

    return (
        <NextNavigationProvider>
            <ClientProviderChain>{children}</ClientProviderChain>
        </NextNavigationProvider>
    );
}
