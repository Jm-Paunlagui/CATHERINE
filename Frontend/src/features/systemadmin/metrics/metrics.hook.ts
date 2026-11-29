/**
 * @fileoverview Hook for the metrics observability dashboard.
 * Manages all state, data fetching, and formatting for the metrics tabs
 * inside Logs Management (LogsManagement.view.jsx / MetricsPageTab.jsx).
 * Auto-refreshes every 30 s via useRequest staleTime.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { extractApiError, toast } from "@/components/ui/toast.utils";
import { useRequest } from "@/hooks/useRequest";
import AuthMiddleware from "@/lib/auth/AuthMiddleware";
import { exportRowsToFile } from "@/utils/excelUtils";
import type { AuthUser } from "@/types/auth";
import type { ApiSuccess } from "@/types/api";
import type { ExportFormat } from "@/components/shared/ExportButtons";
import {
    metricsApi,
    type AlertHistoryPayload,
    type FrontendError,
    type FrontendVital,
    type LivenessPayload,
    type MetricAlert,
    type MetricsSnapshot,
    type MetricsSummary,
    type NotificationStatus,
    type OraclePoolStats,
    type ReadinessPayload,
} from "@/features/systemadmin/metrics/metrics.api";

/**
 * Column order for the RED metrics export.
 *
 * The first seven columns mirror the on-screen table 1:1 so the file reads like
 * the screen. The trailing raw columns exist because the display strings
 * ("1.23s", "11.17s") do not sort numerically in Excel — and the only reason to
 * pull this file is to rank routes by latency.
 *
 * Module scope, not hook scope: it is a frozen literal, so recreating it per
 * render would only force it into `handleExportRed`'s dependency array.
 *
 * @type {string[]}
 */
// Windowed columns are appended last so the original column order (and any
// spreadsheet built on it) is unchanged.
export const RED_EXPORT_HEADER = ["Route", "Requests", "Error Rate", "p50", "p95", "p99", "Avg", "Error Rate (ratio)", "p50 (ms)", "p95 (ms)", "p99 (ms)", "Avg (ms)", "p99 (5 min)", "p99 (5 min, ms)", "Requests (5 min)"];

// ─── Formatting helpers (exported for testability) ────────────────────────────

/**
 * Format a duration in milliseconds to a human-readable string.
 * Sub-1000 ms: "42ms", above 1000 ms: "1.23s".
 *
 * @param {number} ms
 * @returns {string}
 */
export function formatMs(ms: number | null | undefined): string {
    if (ms == null || isNaN(ms)) return "—";
    if (ms < 1000) return `${Math.round(ms)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
}

/**
 * Format bytes to a human-readable string (KB, MB, GB).
 *
 * @param {number} bytes
 * @returns {string}
 */
export function formatBytes(bytes: number | null | undefined): string {
    if (bytes == null || isNaN(bytes)) return "—";
    if (bytes === 0) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
}

/**
 * Format a ratio (0–1) as a percentage string.
 *
 * @param {number} ratio - 0.0–1.0
 * @param {number} [decimals=1] - Decimal places (use 2 for SLO-grade availability)
 * @returns {string}
 */
export function formatPct(ratio: number | null | undefined, decimals = 1): string {
    if (ratio == null || isNaN(ratio)) return "—";
    return `${(ratio * 100).toFixed(decimals)}%`;
}

/**
 * Derive a Badge variant from a server-error rate ratio (5xx-only).
 * Thresholds match the backend alert tiers (1% warning, 5% critical), which are
 * strict `>` (MetricsService Rule 1): exactly 1% raises no alert and exactly
 * 5% is a warning, so the variant must not step up AT either edge.
 *
 * @param {number} rate - 0.0–1.0
 * @returns {"success"|"warning"|"danger"}
 */
export function errorRateVariant(rate: number): "success" | "warning" | "danger" {
    if (rate > 0.05) return "danger";
    if (rate > 0.01) return "warning";
    return "success";
}

/**
 * Derive a Badge variant from an availability ratio (higher is better).
 *
 * @param {number} ratio - 0.0–1.0
 * @returns {"success"|"warning"|"danger"}
 */
export function availabilityVariant(ratio: number): "success" | "warning" | "danger" {
    if (ratio >= 0.99) return "success";
    if (ratio >= 0.95) return "warning";
    return "danger";
}

/**
 * Derive a Badge variant from event-loop lag in milliseconds.
 *
 * @param {number} lagMs
 * @returns {"success"|"warning"|"danger"}
 */
export function lagVariant(lagMs: number): "success" | "warning" | "danger" {
    if (lagMs >= 100) return "danger";
    if (lagMs >= 10) return "warning";
    return "success";
}

/**
 * Derive a Badge variant from an alert severity string.
 *
 * @param {"warning"|"critical"|"emergency"} severity
 * @returns {"warning"|"danger"}
 */
export function alertSeverityVariant(severity: string): "warning" | "danger" {
    if (severity === "emergency" || severity === "critical") return "danger";
    return "warning";
}

/**
 * Formats a future ISO timestamp as a short "Xh left" / "Xm left" string for
 * the Phase 4 acknowledgement badge ("Acked by {name} · expires in Xh").
 * Returns "expired" for a timestamp already in the past — a stale ack the
 * backend guard hasn't cleared yet on this exact render tick (it clears
 * live on the next poll tick regardless).
 *
 * @param {string|null|undefined} iso
 * @returns {string}
 */
export function formatExpiresIn(iso: string | null | undefined): string {
    if (!iso) return "—";
    const ms = new Date(iso).getTime() - Date.now();
    if (!Number.isFinite(ms)) return "—";
    if (ms <= 0) return "expired";
    const hours = ms / 3_600_000;
    if (hours < 1) return `${Math.max(1, Math.round(ms / 60_000))}m left`;
    return `${Math.round(hours)}h left`;
}

/**
 * Canonical display order for the Core Web Vitals.
 * @constant {Object.<string, number>}
 */
const VITAL_ORDER: Record<string, number> = { LCP: 0, INP: 1, CLS: 2, FID: 3 };

/** Per-metric summary card derived from raw vitals. */
export interface VitalSummary {
    name: string;
    count: number;
    avg: number;
    good: number;
    needsImprovement: number;
    poor: number;
    rating: "good" | "needs-improvement" | "poor";
}

/**
 * Aggregate raw frontend web-vital events into per-metric summary cards.
 * For each metric name returns the sample count, average value, the
 * good/needs-improvement/poor distribution, and the worst rating observed
 * (which drives the summary card colour).
 *
 * @param {Array<{ name: string, value: number, rating: string }>} [vitals=[]]
 * @returns {Array<{ name: string, count: number, avg: number, good: number, needsImprovement: number, poor: number, rating: string }>}
 */
export function buildVitalsSummary(vitals: readonly FrontendVital[] = []): VitalSummary[] {
    const byName = new Map<string, { name: string; count: number; sum: number; good: number; needsImprovement: number; poor: number }>();
    for (const v of vitals) {
        if (!v || !v.name) continue;
        let agg = byName.get(v.name);
        if (!agg) {
            agg = { name: v.name, count: 0, sum: 0, good: 0, needsImprovement: 0, poor: 0 };
            byName.set(v.name, agg);
        }
        agg.count++;
        agg.sum += Number(v.value) || 0;
        if (v.rating === "good") agg.good++;
        else if (v.rating === "needs-improvement") agg.needsImprovement++;
        else if (v.rating === "poor") agg.poor++;
    }
    return [...byName.values()]
        .map((a) => ({
            name: a.name,
            count: a.count,
            avg: a.count ? a.sum / a.count : 0,
            good: a.good,
            needsImprovement: a.needsImprovement,
            poor: a.poor,
            // Worst rating present drives the card colour ("not blind" bias).
            rating: a.poor > 0 ? ("poor" as const) : a.needsImprovement > 0 ? ("needs-improvement" as const) : ("good" as const),
        }))
        .sort((x, y) => (VITAL_ORDER[x.name] ?? 99) - (VITAL_ORDER[y.name] ?? 99));
}

// ─── Dataset capability keys (tab-gated fetching) ──────────────────────────────

/**
 * Named dataset keys `useMetrics({ needs })` understands. A view computes the
 * subset its currently active tab actually renders and passes it in, so a
 * tab nobody has opened yet never fires its GET. LogsManagement.view.jsx
 * (overview|metrics|audit-logs|health|retention|archive-reader) gates on this
 * capability set instead of a raw tab id, so a new consumer with a different
 * tab vocabulary can reuse the hook unchanged.
 *
 * @constant {{SNAPSHOT: string, SUMMARY: string, ALERTS: string, HEALTH: string, NOTIFICATIONS: string}}
 */
export const METRICS_NEEDS = Object.freeze({
    SNAPSHOT: "snapshot",
    SUMMARY: "summary",
    ALERTS: "alerts",
    HEALTH: "health",
    NOTIFICATIONS: "notifications",
});

/** One of the dataset keys in {@link METRICS_NEEDS}. */
export type MetricsNeed = (typeof METRICS_NEEDS)[keyof typeof METRICS_NEEDS];

/** Every dataset key — the default when `useMetrics()` is called with no `needs` (back-compat). */
const ALL_METRICS_NEEDS: readonly MetricsNeed[] = Object.freeze(Object.values(METRICS_NEEDS));

// ─── Hook ─────────────────────────────────────────────────────────────────────

/** One RED metrics row, flattened for the Table component (slowest p95 first). */
export interface RedRow {
    /** Table row identity — the route. */
    id: string;
    route: string;
    count: number;
    // Raw numeric values — drive the style helpers and the export.
    _errorRate: number;
    _p50Raw: number;
    _p95Raw: number;
    _p99Raw: number;
    _avgRaw: number;
    /** Windowed (last 5 min) p99; null when the window is empty or absent. */
    _p99WindowRaw: number | null;
    windowCount: number;
    // Formatted display strings
    errorRateDisplay: string;
    p50: string;
    p95: string;
    p99: string;
    avg: string;
    p99Window: string;
}

/** Alert History filter state. */
export interface HistoryFilters {
    severity: string;
    rule: string;
    from: string;
    to: string;
}

/** Alerts area sub-tab id. */
export type AlertsView = "active" | "history";

/** Return value of {@link useMetrics}. */
export interface UseMetricsResult {
    snapshot: MetricsSnapshot | null;
    summary: MetricsSummary | null;
    alerts: MetricAlert[];
    snapshotLoading: boolean;
    summaryLoading: boolean;
    alertsLoading: boolean;
    snapshotError: Error | null;
    summaryError: Error | null;
    alertsError: Error | null;
    refetchSnapshot: () => Promise<void>;
    refetchSummary: () => Promise<void>;
    refetchAlerts: () => Promise<void>;

    // Health probes
    liveness: LivenessPayload | null;
    readiness: ReadinessPayload | null;
    healthLoading: boolean;
    healthError: Error | null;
    refetchHealth: () => void;

    // Surfaced telemetry
    oracleDeps: Record<string, OraclePoolStats>;
    apdex: number | null;
    vitalsSummary: VitalSummary[];
    frontendErrors: FrontendError[];

    // Derived / formatted
    redRows: RedRow[];
    exportingRed: boolean;
    handleExportRed: (format: ExportFormat) => Promise<void>;

    // Formatters and helpers
    formatMs: typeof formatMs;
    formatBytes: typeof formatBytes;
    formatPct: typeof formatPct;
    errorRateVariant: typeof errorRateVariant;
    availabilityVariant: typeof availabilityVariant;
    lagVariant: typeof lagVariant;
    alertSeverityVariant: typeof alertSeverityVariant;
    formatExpiresIn: typeof formatExpiresIn;

    // Current user (SUPER_ADMIN gate) — `false` when AuthMiddleware reports unauthenticated
    currentUser: AuthUser | false | null;
    isSuperAdmin: boolean;

    // Server Email Notifications — status panel
    notificationStatus: NotificationStatus | null;
    notificationStatusLoading: boolean;
    notificationStatusError: Error | null;
    notificationStatusErrorMessage: string | null;
    refetchNotificationStatus: () => Promise<void>;

    // Server Email Notifications — test send
    testSendChannel: string;
    setTestSendChannel: (channel: string) => void;
    testSendLoading: boolean;
    sendTestNotification: () => Promise<boolean>;

    // Alert History sub-tab
    alertsView: AlertsView;
    setAlertsView: (view: AlertsView) => void;
    historyFilters: HistoryFilters;
    historyPage: number;
    historyLimit: number;
    setHistoryLimit: (size: number) => void;
    alertHistoryData: ApiSuccess<AlertHistoryPayload> | null;
    alertHistoryLoading: boolean;
    alertHistoryError: Error | null;
    alertHistoryErrorMessage: string | null;
    refetchAlertHistory: () => Promise<void>;
    handleHistoryFilterChange: (field: keyof HistoryFilters, value: string) => void;
    setHistoryPage: (page: number) => void;

    // Alert Acknowledgement (Phase 4)
    ackTtlHours: number;
    ackModalOpen: boolean;
    ackTargetKey: string | null;
    ackNote: string;
    setAckNote: (note: string) => void;
    ackLoading: boolean;
    unackLoadingKey: string | null;
    openAckModal: (alertKey: string) => void;
    closeAckModal: () => void;
    confirmAcknowledge: () => Promise<boolean>;
    unacknowledgeAlert: (alertKey: string) => Promise<boolean>;
}

/** Options for {@link useMetrics}. */
export interface UseMetricsOptions {
    /** Subset of datasets to fetch; omitted fetches everything. */
    needs?: Iterable<MetricsNeed>;
}

/**
 * Business logic, state, and formatted data for the Metrics observability dashboard.
 * Uses useRequest with staleTime: 30_000 so each cache entry auto-expires and
 * causes a background refetch on next render cycle after 30 s.
 *
 * @param [options]
 * @param [options.needs] - Subset of `METRICS_NEEDS` datasets
 *   to actually fetch, computed by the caller from its own active tab. Omitted (or the
 *   whole `options` argument omitted) fetches EVERYTHING — the back-compat default every
 *   pre-existing caller (and every pre-existing test calling `useMetrics()` bare) relies on.
 * @returns {UseMetricsResult}
 */
export function useMetrics(options: UseMetricsOptions = {}): UseMetricsResult {
    const { needs } = options;
    const needSet = useMemo(() => new Set<MetricsNeed>(needs ?? ALL_METRICS_NEEDS), [needs]);
    const wantSnapshot = needSet.has(METRICS_NEEDS.SNAPSHOT);
    const wantSummary = needSet.has(METRICS_NEEDS.SUMMARY);
    const wantAlerts = needSet.has(METRICS_NEEDS.ALERTS);
    const wantHealth = needSet.has(METRICS_NEEDS.HEALTH);
    const wantNotifications = needSet.has(METRICS_NEEDS.NOTIFICATIONS);

    // Full snapshot — heavy, only shown to senior admins
    const { data: snapshotData, loading: snapshotLoading, error: snapshotError, refetch: refetchSnapshot } = useRequest("metrics/snapshot", metricsApi.snapshot, { staleTime: 30_000, enabled: wantSnapshot });

    // Summary — lighter, shown to all authenticated users
    const { data: summaryData, loading: summaryLoading, error: summaryError, refetch: refetchSummary } = useRequest("metrics/summary", metricsApi.summary, { staleTime: 30_000, enabled: wantSummary });

    // Alert evaluations
    const { data: alertsData, loading: alertsLoading, error: alertsError, refetch: refetchAlerts } = useRequest("metrics/alerts", metricsApi.alerts, { staleTime: 30_000, enabled: wantAlerts });

    // Health probes — liveness + readiness (own tab). Fetched here so HealthTab
    // stays presentation-only and never touches httpClient (three-layer rule).
    const { data: liveData, loading: liveLoading, error: liveError, refetch: refetchLive } = useRequest("health/live", metricsApi.healthLive, { staleTime: 30_000, enabled: wantHealth });
    const { data: readyData, loading: readyLoading, error: readyError, refetch: refetchReady } = useRequest("health/ready", metricsApi.healthReady, { staleTime: 30_000, enabled: wantHealth });

    // Derive typed data from raw API responses
    const snapshot = snapshotData?.data ?? null;
    const summary = summaryData?.data ?? null;
    const alerts = alertsData?.data?.alerts ?? [];

    // Health derivations
    const liveness = liveData?.data ?? null;
    const readiness = readyData?.data ?? null;
    const healthLoading = liveLoading || readyLoading;
    const healthError = liveError || readyError;
    const refetchHealth = (): void => {
        refetchLive();
        refetchReady();
    };

    // Surfaced-but-previously-invisible telemetry
    const oracleDeps = snapshot?.dependencies?.oracle ?? {};
    const apdex = snapshot?.totals?.apdex ?? null;
    const frontendErrors = snapshot?.frontendErrors ?? [];
    const vitalsSummary = useMemo(
        () => buildVitalsSummary(snapshot?.frontendVitals ?? []),
        [snapshot],
    );

    // ── Current user (SUPER_ADMIN gate on the notification test-send control) ──
    const [currentUser, setCurrentUser] = useState<AuthUser | false | null>(null);
    useEffect(() => {
        let cancelled = false;
        AuthMiddleware.isAuth().then((u) => {
            if (!cancelled) setCurrentUser(u ?? null);
        });
        return () => {
            cancelled = true;
        };
    }, []);
    const isSuperAdmin = currentUser ? currentUser.role === "SUPER_ADMIN" : false;

    // ── Server Email Notifications — status panel ──
    const {
        data: notificationStatusData,
        loading: notificationStatusLoading,
        error: notificationStatusError,
        refetch: refetchNotificationStatus,
    } = useRequest("metrics/notifications/status", metricsApi.notificationStatus, { staleTime: 30_000, enabled: wantNotifications });
    const notificationStatus = notificationStatusData?.data ?? null;
    const notificationStatusErrorMessage = notificationStatusError ? extractApiError(notificationStatusError, "Failed to load notification status.").message : null;

    // ── Server Email Notifications — test send (SUPER_ADMIN only) ──
    const [testSendChannel, setTestSendChannel] = useState("");
    const [testSendLoading, setTestSendLoading] = useState(false);

    /**
     * Sends a one-off test digest email on `testSendChannel`. Toasts success
     * or a friendly error and refreshes the status panel either way (a
     * failed attempt still updates SMTP delivery-health counters).
     *
     * @returns {Promise<boolean>}
     */
    const sendTestNotification = async (): Promise<boolean> => {
        if (!testSendChannel) {
            toast.error("Choose a channel first.");
            return false;
        }
        setTestSendLoading(true);
        try {
            const res = await metricsApi.testSendNotification(testSendChannel);
            toast.success(res.data?.message || res.message || "Test notification sent.");
            return true;
        } catch (err: unknown) {
            toast.error(extractApiError(err, "Failed to send the test notification.").message);
            return false;
        } finally {
            setTestSendLoading(false);
            refetchNotificationStatus();
        }
    };

    // ── Alert History sub-tab (Phase 3 — SERVER_ALERT_LOG) ──
    // Active | History nested-Tabs state inside the Alerts area — controlled
    // here (not locally in AlertsTab.jsx) so the History fetch below can be
    // gated behind actually opening the History toggle rather than firing
    // unconditionally the instant useMetrics() mounts.
    const [alertsView, setAlertsView] = useState<AlertsView>("active");
    const [historyFilters, setHistoryFilters] = useState<HistoryFilters>({ severity: "", rule: "", from: "", to: "" });
    const [historyPage, setHistoryPage] = useState(1);
    const [historyLimit, setHistoryLimitState] = useState(25);

    const historyKey = `metrics/alerts/history?severity=${historyFilters.severity}&rule=${historyFilters.rule}&from=${historyFilters.from}&to=${historyFilters.to}&page=${historyPage}&limit=${historyLimit}`;
    const {
        data: alertHistoryData,
        loading: alertHistoryLoading,
        error: alertHistoryError,
        refetch: refetchAlertHistory,
    } = useRequest(
        historyKey,
        () =>
            metricsApi.alertHistory({
                severity: historyFilters.severity || undefined,
                rule: historyFilters.rule || undefined,
                from: historyFilters.from || undefined,
                to: historyFilters.to || undefined,
                page: historyPage,
                limit: historyLimit,
            }),
        // Tightened beyond the raw alertsView toggle: also require "alerts" to be
        // among the caller's needs, so a stray alertsView==="history" left over
        // from a previous visit does not keep polling in the background once the
        // consumer has navigated to a tab that does not render Alerts at all
        // (e.g. LogsManagement's Audit Logs / Health / Retention / Archive Reader).
        { staleTime: 30_000, enabled: alertsView === "history" && wantAlerts },
    );
    const alertHistoryErrorMessage = alertHistoryError ? extractApiError(alertHistoryError, "Failed to load alert history.").message : null;

    /**
     * Update one Alert History filter field and reset pagination to page 1.
     * @param {string} field - "severity" | "rule" | "from" | "to"
     * @param {string} value
     */
    const handleHistoryFilterChange = (field: keyof HistoryFilters, value: string): void => {
        setHistoryFilters((prev) => (prev[field] === value ? prev : { ...prev, [field]: value }));
        setHistoryPage(1);
    };

    /**
     * Change the Alert History per-page row count. Resets pagination to page 1
     * so the page/limit combination never points past the new last page.
     * @param {number} size
     */
    const setHistoryLimit = (size: number): void => {
        setHistoryLimitState(size);
        setHistoryPage(1);
    };

    // ── Alert Acknowledgement (Phase 4) ──
    const [ackModalOpen, setAckModalOpen] = useState(false);
    const [ackTargetKey, setAckTargetKey] = useState<string | null>(null);
    const [ackNote, setAckNote] = useState("");
    const [ackLoading, setAckLoading] = useState(false);
    const [unackLoadingKey, setUnackLoadingKey] = useState<string | null>(null);

    /**
     * Opens the Acknowledge confirm modal for `alertKey`, resetting the note field.
     * @param {string} alertKey
     */
    const openAckModal = (alertKey: string): void => {
        setAckTargetKey(alertKey);
        setAckNote("");
        setAckModalOpen(true);
    };

    /** Closes the Acknowledge confirm modal and resets its local state. */
    const closeAckModal = (): void => {
        setAckModalOpen(false);
        setAckTargetKey(null);
        setAckNote("");
    };

    /**
     * Confirms acknowledgement of `ackTargetKey` with the current `ackNote`.
     * Toasts success/failure and refetches the active alerts either way so
     * the row's acked badge / button state stays in sync with the server.
     *
     * @returns {Promise<boolean>}
     */
    const confirmAcknowledge = async (): Promise<boolean> => {
        if (!ackTargetKey) return false;
        setAckLoading(true);
        try {
            const res = await metricsApi.acknowledgeAlert(ackTargetKey, ackNote || undefined);
            toast.success(res.data?.message || res.message || "Alert acknowledged.");
            closeAckModal();
            return true;
        } catch (err: unknown) {
            toast.error(extractApiError(err, "Failed to acknowledge the alert.").message);
            return false;
        } finally {
            setAckLoading(false);
            refetchAlerts();
        }
    };

    /**
     * Clears the acknowledgement for `alertKey` (explicit admin "never mind").
     * Toasts success/failure and refetches the active alerts either way.
     *
     * @param {string} alertKey
     * @returns {Promise<boolean>}
     */
    const unacknowledgeAlert = async (alertKey: string): Promise<boolean> => {
        setUnackLoadingKey(alertKey);
        try {
            const res = await metricsApi.unacknowledgeAlert(alertKey);
            toast.success(res.data?.message || res.message || "Acknowledgement cleared.");
            return true;
        } catch (err: unknown) {
            toast.error(extractApiError(err, "Failed to clear the acknowledgement.").message);
            return false;
        } finally {
            setUnackLoadingKey(null);
            refetchAlerts();
        }
    };

    /** RED metrics flattened into rows for the Table component.
     * Sorted by p95 descending so the slowest routes appear first.
     */
    const redRows = useMemo<RedRow[]>(() => {
        if (!snapshot?.red) return [];
        return Object.entries(snapshot.red)
            .map(([route, m]) => ({
                id: route,
                route,
                count: m.count,
                // Raw numeric values — used by getLatencyStyle / getErrorRateStyle in RedMetricsTab
                _errorRate: m.errorRate,
                _p50Raw: m.p50,
                _p95Raw: m.p95,
                _p99Raw: m.p99,
                _avgRaw: m.avgMs,
                // Windowed p99 — what the HIGH_LATENCY alert actually judges
                // (last 5 min, backend `red[route].window`). The lifetime p99
                // above covers the last ~1000 requests with no time bound, so
                // one old slow call can keep it red after the alert cleared.
                // null when the window is empty or absent (older backend).
                _p99WindowRaw: m.window && m.window.count > 0 ? m.window.p99 : null,
                windowCount: m.window?.count ?? 0,
                // Formatted display strings
                errorRateDisplay: formatPct(m.errorRate),
                p50: formatMs(m.p50),
                p95: formatMs(m.p95),
                p99: formatMs(m.p99),
                avg: formatMs(m.avgMs),
                p99Window: m.window && m.window.count > 0 ? formatMs(m.window.p99) : "—",
            }))
            .sort((a, b) => b._p95Raw - a._p95Raw);
    }, [snapshot]);

    // ── RED metrics export ────────────────────────────────────────────────────

    const [exportingRed, setExportingRed] = useState(false);

    /**
     * Exports the RED metrics table as .xlsx or .csv through the same
     * `exportRowsToFile` funnel as every other export surface,
     * so column order and filename stamping cannot drift per feature.
     *
     * Client-side only: `redRows` is already the whole snapshot (no server
     * pagination), so there is nothing to refetch and no truncation caveat.
     *
     * @param {'xlsx'|'csv'} format
     * @returns {Promise<void>}
     */
    const handleExportRed = useCallback(
        async (format: ExportFormat): Promise<void> => {
            if (!redRows.length) {
                toast.warning("No route metrics to export yet. Traffic is needed to populate the table.");
                return;
            }

            setExportingRed(true);
            try {
                const rows = redRows.map((r) => ({
                    Route: r.route,
                    Requests: r.count,
                    "Error Rate": r.errorRateDisplay,
                    p50: r.p50,
                    p95: r.p95,
                    p99: r.p99,
                    Avg: r.avg,
                    "Error Rate (ratio)": r._errorRate ?? "",
                    "p50 (ms)": r._p50Raw ?? "",
                    "p95 (ms)": r._p95Raw ?? "",
                    "p99 (ms)": r._p99Raw ?? "",
                    "Avg (ms)": r._avgRaw ?? "",
                    "p99 (5 min)": r.p99Window,
                    "p99 (5 min, ms)": r._p99WindowRaw ?? "",
                    "Requests (5 min)": r.windowCount,
                }));

                await exportRowsToFile({
                    format,
                    header: RED_EXPORT_HEADER,
                    rows,
                    filenameBase: "red_metrics",
                    sheetName: "RED Metrics",
                    colWidths: [46, 12, 12, 10, 10, 10, 10, 16, 12, 12, 12, 12, 12, 16, 16],
                });

                toast.success(`RED metrics exported as ${format === "csv" ? "CSV" : "Excel"}.`);
            } catch (err: unknown) {
                toast.error(extractApiError(err, "Failed to export the RED metrics.").message);
            } finally {
                setExportingRed(false);
            }
        },
        [redRows],
    );

    return {
        // Raw data
        snapshot,
        summary,
        alerts,

        // Loading states
        snapshotLoading,
        summaryLoading,
        alertsLoading,

        // Error states
        snapshotError,
        summaryError,
        alertsError,

        // Refetch
        refetchSnapshot,
        refetchSummary,
        refetchAlerts,

        // Health probes
        liveness,
        readiness,
        healthLoading,
        healthError,
        refetchHealth,

        // Surfaced telemetry (previously collected but never displayed)
        oracleDeps,
        apdex,
        vitalsSummary,
        frontendErrors,

        // Derived / formatted
        redRows,

        // RED metrics export
        exportingRed,
        handleExportRed,

        // Formatters and helpers (exposed so sub-components don't need to import them)
        formatMs,
        formatBytes,
        formatPct,
        errorRateVariant,
        availabilityVariant,
        lagVariant,
        alertSeverityVariant,
        formatExpiresIn,

        // Current user (SUPER_ADMIN gate)
        currentUser,
        isSuperAdmin,

        // Server Email Notifications — status panel
        notificationStatus,
        notificationStatusLoading,
        notificationStatusError,
        notificationStatusErrorMessage,
        refetchNotificationStatus,

        // Server Email Notifications — test send
        testSendChannel,
        setTestSendChannel,
        testSendLoading,
        sendTestNotification,

        // Alert History sub-tab
        alertsView,
        setAlertsView,
        historyFilters,
        historyPage,
        historyLimit,
        setHistoryLimit,
        alertHistoryData,
        alertHistoryLoading,
        alertHistoryError,
        alertHistoryErrorMessage,
        refetchAlertHistory,
        handleHistoryFilterChange,
        setHistoryPage,

        // Alert Acknowledgement (Phase 4)
        ackTtlHours: notificationStatus?.ackTtlHours ?? 24,
        ackModalOpen,
        ackTargetKey,
        ackNote,
        setAckNote,
        ackLoading,
        unackLoadingKey,
        openAckModal,
        closeAckModal,
        confirmAcknowledge,
        unacknowledgeAlert,
    };
}

export default useMetrics;
