"use client";

/**
 * AppProviders — the client provider chain + boot logic (ex-main.jsx).
 *
 * Provider chain (outermost → innermost):
 *   LocaleProvider → Suspense → NextNavigationProvider → ThemeProvider → CsrfProvider
 *   → CsrfGate → LayoutProvider → VersionProvider → ErrorBoundary → AppShell
 *
 * The Suspense sits above NextNavigationProvider because it reads useSearchParams();
 * in a static export that marks the subtree client-rendered, which matches the old
 * SPA (CsrfGate shows LoadingScreen until CSRF init resolves anyway).
 */
import { Suspense, useEffect, useState, type ReactNode } from "react";

import { ErrorBoundary } from "@/components/feedback/ErrorBoundary";
import AppShell from "@/components/layout/AppShell";
import LoadingScreen from "@/components/layout/LoadingScreen";
import { API_BASE_URL } from "@/config/apiBase";
import { ERROR_PAGE_ROUTES } from "@/constants/httpStatus";
import { LayoutProvider } from "@/contexts/layout/LayoutContext";
import { CsrfProvider, useCsrf } from "@/contexts/security/CsrfContext";
import { ThemeProvider } from "@/contexts/theme/ThemeContext";
import { VersionProvider } from "@/contexts/version/VersionContext";
import type { Locale } from "@/i18n/config";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { startCrossTabSignoutListener } from "@/lib/auth/crossTabSignout";
import { NextNavigationProvider } from "@/lib/navigation";
import { currentAppPath, currentAppPathWithSearch, hardReplace } from "@/lib/navigation/hard";
import { frontendMetrics } from "@/utils/frontendMetrics";
import { buildThrottlePayload, type ThrottleErrorDetail } from "@/utils/retryAfter";
import { stashErrorPagePayload } from "@/utils/storage";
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

// Minimum time (ms) the LoadingScreen stays visible regardless of CSRF speed.
const MIN_LOADING_MS = 0;

interface CsrfState {
    error: unknown;
    errorDetail: (ThrottleErrorDetail & { status?: number }) | null;
    isInitialized: boolean;
}

/** Gates rendering on CSRF init; routes boot-time failures to the right error page. */
function CsrfGate({ children }: { children: ReactNode }) {
    const { error, errorDetail, isInitialized } = useCsrf() as CsrfState;
    const [minElapsed, setMinElapsed] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setMinElapsed(true), MIN_LOADING_MS);
        return () => clearTimeout(timer);
    }, []);

    // Same status map as HttpClient's interceptor, so boot and runtime never disagree.
    const OUTAGE_ROUTE: string = ERROR_PAGE_ROUTES[523];
    const THROTTLED_ROUTE: string = ERROR_PAGE_ROUTES[429];
    const appPath = typeof window === "undefined" ? "" : currentAppPath();

    const onErrorPage = appPath.startsWith(OUTAGE_ROUTE) || appPath.startsWith(THROTTLED_ROUTE);
    const failed = !onErrorPage && Boolean(error) && !isInitialized;

    useEffect(() => {
        if (!failed) return;
        // A 429 is a healthy server refusing a burst — count down, never auto-retry.
        if (errorDetail?.status === 429) {
            stashErrorPagePayload(buildThrottlePayload(errorDetail, currentAppPathWithSearch()));
            hardReplace(THROTTLED_ROUTE);
            return;
        }
        // Anything else at boot IS an outage: CSRF init is the first call the app makes.
        hardReplace(OUTAGE_ROUTE);
    }, [failed, errorDetail, OUTAGE_ROUTE, THROTTLED_ROUTE]);

    if (onErrorPage) return <>{children}</>;
    if (failed) return null;
    if (!isInitialized || !minElapsed) return <LoadingScreen />;
    return <>{children}</>;
}

export default function AppProviders({ locale, children }: { locale: Locale; children: ReactNode }) {
    useEffect(() => {
        startTelemetry();
    }, []);

    useEffect(() => startCrossTabSignoutListener(), []);

    return (
        <LocaleProvider locale={locale}>
            <Suspense fallback={<LoadingScreen />}>
                <NextNavigationProvider>
                    <ThemeProvider>
                        <CsrfProvider>
                            <CsrfGate>
                                <LayoutProvider>
                                    <VersionProvider>
                                        {/* Root boundary — LAST line of defence for the shell itself. */}
                                        <ErrorBoundary>
                                            <AppShell>{children}</AppShell>
                                        </ErrorBoundary>
                                    </VersionProvider>
                                </LayoutProvider>
                            </CsrfGate>
                        </CsrfProvider>
                    </ThemeProvider>
                </NextNavigationProvider>
            </Suspense>
        </LocaleProvider>
    );
}
