/**
 * @fileoverview HTTP API layer for the metrics feature.
 * All calls go through httpClient — never direct Axios imports (CWE-352).
 * No state, no React, no side effects — pure HTTP calls only.
 */

import httpClient from "@/lib/http/HttpClient";
import type { ApiSuccess } from "@/types/api";

/** Per-route RED entry inside `snapshot.red`. */
export interface RedRouteMetric {
    count: number;
    errorRate: number;
    p50: number;
    p95: number;
    p99: number;
    avgMs: number;
    /** Last-5-minute window — absent on older backends. */
    window?: { count: number; p99: number };
}

/** One Oracle pool entry in `snapshot.dependencies.oracle`. */
export interface OraclePoolStats {
    /** 0–1, null until the first 30 s poll. In-use ÷ poolMax when `countsApproximate`, else in-use ÷ open. */
    poolUtilization?: number | null;
    connectionsInUse?: number;
    /** Estimate when `countsApproximate` (Thick reports open = max(inUse, poolMin)). */
    connectionsOpen?: number;
    poolMax?: number;
    /** Estimate when `countsApproximate`. */
    capacity?: number;
    /**
     * `true` in Oracle Thick mode: `connectionsOpen` and `capacity` are estimates, while
     * `poolUtilization` (in-use ÷ poolMax) stays exact. Absent in Thin mode, where every count is exact.
     */
    countsApproximate?: boolean;
    queueLength?: number;
    errorCount?: number;
    queryCount?: number;
    avgMs?: number;
    p95Ms?: number;
}

/** SMTP dependency status carried in the snapshot. */
export interface SmtpDependency {
    status?: string;
}

/** GC statistics (perf_hooks). */
export interface GcStats {
    collections?: number;
    pauseMs?: number;
    overheadPct?: number;
    major?: { count?: number };
    minor?: { count?: number };
    recent?: { avgPauseMs?: number; maxPauseMs?: number };
}

/** Post-major-GC live-set trend (leak detector). */
export interface MemoryTrend {
    growthBytesPerMin?: number;
    windowMs?: number;
    sampleCount?: number;
    suspected?: boolean;
}

/** `snapshot.system` block. */
export interface SystemMetrics {
    memory: { heapUsed: number; heapTotal: number; heapSizeLimit?: number; rss: number; external: number };
    eventLoopLag: number;
    handles: number;
    requests: number;
    cpu: { user: number; system: number };
    gc?: GcStats;
    memoryTrend?: MemoryTrend;
}

/** Client-reported context attached to vitals / errors. */
export interface FrontendEventContext {
    page?: string;
}

/** Web-vital rating bucket. */
export type VitalRating = "good" | "needs-improvement" | "poor";

/** One raw Core Web Vital event. */
export interface FrontendVital {
    name: string;
    value: number;
    rating: VitalRating | string;
    context?: FrontendEventContext;
    ts?: string | number;
}

/** One client-side JS error event. */
export interface FrontendError {
    message?: string;
    stack?: string;
    context?: FrontendEventContext;
    ts?: string | number;
}

/** Full in-process metrics snapshot — `GET metrics`. */
export interface MetricsSnapshot {
    system: SystemMetrics;
    totals?: { apdex?: number | null };
    dependencies?: { oracle?: Record<string, OraclePoolStats>; smtp?: SmtpDependency };
    frontendErrors?: FrontendError[];
    frontendVitals?: FrontendVital[];
    red?: Record<string, RedRouteMetric>;
}

/** One slow-route row in the summary. */
export interface TopSlowRoute {
    route: string;
    count: number;
    errorRate: number;
    p95: number;
}

/** Abbreviated metrics summary — `GET metrics/summary`. */
export interface MetricsSummary {
    totals?: {
        errorRate?: number;
        clientErrorRate?: number;
        availability?: number;
        serverErrorsTotal?: number;
        requestsTotal?: number;
        apdex?: number | null;
    };
    system?: { eventLoopLag?: number; heapUsedMb?: number; heapLimitMb?: number };
    topSlowRoutes?: TopSlowRoute[];
    alertCount?: number;
}

/** Alert severity as emitted by MetricsService. */
export type AlertSeverity = "warning" | "critical" | "emergency" | "alert";

/** One active alert evaluation (+ Phase 4 acknowledgement fields). */
export interface MetricAlert {
    alertKey: string;
    severity: AlertSeverity | string;
    rule: string;
    description?: string;
    route?: string;
    pool?: string;
    value?: number | null;
    acknowledged?: boolean;
    ackedBy?: number | string | null;
    ackedByName?: string | null;
    ackNote?: string | null;
    ackExpiresAt?: string | null;
}

/** `GET metrics/alerts` data. */
export interface AlertsPayload {
    alerts: MetricAlert[];
    count: number;
}

/** `GET health/live` data. */
export interface LivenessPayload {
    alive: boolean;
    pid?: number;
    uptime?: number;
    timestamp?: string;
}

/** One dependency probe in readiness `checks`. */
export interface ReadinessCheck {
    status: string;
    latencyMs?: number | null;
}

/** `GET health/ready` data. */
export interface ReadinessPayload {
    ready: boolean;
    checks?: Record<string, ReadinessCheck>;
}

/** The four server notification channel keys. */
export type NotificationChannel = "server-critical-notification" | "server-dependencies-notification" | "server-red-metrics-notification" | "server-system-notification";

/** One recent notification send. */
export interface NotificationSend {
    notificationId?: string;
    sent: boolean;
    channel: string;
    headline?: string;
    at?: string;
}

/** `GET metrics/notifications/status` data. */
export interface NotificationStatus {
    enabled: boolean;
    recipients?: Record<string, string[]>;
    recentSends?: NotificationSend[];
    ackTtlHours?: number;
}

/** `POST metrics/notifications/test` data. */
export interface TestSendResult {
    message?: string;
    sent: boolean;
    notificationId?: string;
}

/** Alert-history filter / paging params. */
export interface AlertHistoryParams {
    rule?: string;
    /** "WARNING" | "CRITICAL" | "RESOLVED" */
    severity?: string;
    /** ISO date */
    from?: string;
    /** ISO date */
    to?: string;
    page?: number;
    limit?: number;
}

/** One SERVER_ALERT_LOG row. */
export interface AlertHistoryRow {
    ID: number | string;
    CREATED_AT?: string | null;
    SEVERITY: string;
    RULE: string;
    TRANSITION: string;
    CHANNEL: string;
    EMAIL_STATUS: string;
    VALUE_NUM?: number | null;
    DESCRIPTION?: string | null;
    DETAILS?: unknown;
    EMAIL_ERROR?: string | null;
}

/** `GET metrics/alerts/history` data. */
export interface AlertHistoryPayload {
    rows: AlertHistoryRow[];
    total: number;
    page: number;
    limit: number;
}

/** `POST metrics/alerts/ack` data. */
export interface AckResult {
    message?: string;
    alertKey: string;
    acknowledged: boolean;
    ackedBy?: number | string;
    ackedAt?: string;
    ackExpiresAt?: string;
    severityAtAck?: string;
    note?: string;
}

/** `DELETE metrics/alerts/ack` data. */
export interface UnackResult {
    message?: string;
    alertKey: string;
    acknowledged: false;
}

/** Every method resolves the response envelope (`r.data`), not the AxiosResponse. */
type Env<T> = Promise<ApiSuccess<T>>;

/**
 * @namespace metricsApi
 */
export const metricsApi = {
    /**
     * Fetch the full in-process metrics snapshot.
     * Requires userLevel >= 2.
     *
     * @returns {Promise<object>} Full metrics snapshot payload
     */
    snapshot: (): Env<MetricsSnapshot> => httpClient.get<ApiSuccess<MetricsSnapshot>>("metrics").then((r) => r.data),

    /**
     * Fetch the abbreviated metrics summary (totals, top-5 slow routes, alert count).
     * Requires userLevel >= 1.
     *
     * @returns {Promise<object>} Summary payload
     */
    summary: (): Env<MetricsSummary> => httpClient.get<ApiSuccess<MetricsSummary>>("metrics/summary").then((r) => r.data),

    /**
     * Fetch current alert evaluations.
     * Requires userLevel >= 2.
     *
     * @returns {Promise<{ alerts: Array, count: number }>} Alert evaluation payload
     */
    alerts: (): Env<AlertsPayload> => httpClient.get<ApiSuccess<AlertsPayload>>("metrics/alerts").then((r) => r.data),

    /**
     * Liveness probe — always 200 while the process is up. No auth required.
     *
     * @returns {Promise<object>} Response envelope; `data`: { alive, pid, uptime, timestamp }
     */
    healthLive: (): Env<LivenessPayload> => httpClient.get<ApiSuccess<LivenessPayload>>("health/live").then((r) => r.data),

    /**
     * Readiness probe — 200 when every dependency is up, 503 otherwise. No auth.
     * 503 is treated as a valid response (not thrown) so the dashboard can render
     * the per-dependency check breakdown carried in the body instead of erroring.
     *
     * @returns {Promise<object>} Response envelope; `data`: { ready, checks }
     */
    healthReady: (): Env<ReadinessPayload> => httpClient.get<ApiSuccess<ReadinessPayload>>("health/ready", { validateStatus: (s) => s === 200 || s === 503 }).then((r) => r.data),

    /**
     * Server email notifications — status snapshot (enabled flag, masked
     * per-channel recipients, active alert states, recent sends). Requires
     * userLevel >= 2.
     *
     * @returns {Promise<object>} Notification status payload
     */
    notificationStatus: (): Env<NotificationStatus> => httpClient.get<ApiSuccess<NotificationStatus>>("metrics/notifications/status").then((r) => r.data),

    /**
     * Sends a one-off test digest email on the given channel. SUPER_ADMIN
     * only; strictly rate-limited server-side (3/min).
     *
     * @param {string} channel - One of the four server notification channel keys
     * @returns {Promise<object>} `{ sent: boolean, notificationId?: string }` envelope
     */
    testSendNotification: (channel: NotificationChannel | string): Env<TestSendResult> => httpClient.post<ApiSuccess<TestSendResult>>("metrics/notifications/test", { channel }).then((r) => r.data),

    /**
     * Offset-paginated alert/notification history (Phase 3 — SERVER_ALERT_LOG).
     * Requires userLevel >= 2.
     *
     * @param {object} [params]
     * @param {string} [params.rule]
     * @param {string} [params.severity] - "WARNING" | "CRITICAL" | "RESOLVED"
     * @param {string} [params.from]     - ISO date
     * @param {string} [params.to]       - ISO date
     * @param {number} [params.page]
     * @param {number} [params.limit]
     * @returns {Promise<{ data: { rows: object[], total: number, page: number, limit: number } }>}
     */
    alertHistory: (params?: AlertHistoryParams): Env<AlertHistoryPayload> => httpClient.get<ApiSuccess<AlertHistoryPayload>>("metrics/alerts/history", { params }).then((r) => r.data),

    /**
     * Acknowledges an active alert (Phase 4 — Alert Acknowledgement).
     * Silences the routine cooldown re-notify email while the ack is active;
     * two server-side safety nets remain in force regardless: the ack
     * auto-clears (and the email still sends) the moment severity escalates
     * past what it was at ack time, and it lapses on its own after
     * `ALERT_ACK_TTL_HOURS` (default 24) even if nobody unacknowledges it.
     * Requires userLevel >= 2 (same tier as `alerts`).
     *
     * @param {string} alertKey - Identity key, e.g. "HIGH_LATENCY::GET /api/v1/integrity/:table/export"
     * @param {string} [note] - Optional free-text note
     * @returns {Promise<object>} `{ alertKey, acknowledged, ackedBy, ackedAt, ackExpiresAt, severityAtAck, note }` envelope
     */
    acknowledgeAlert: (alertKey: string, note?: string): Env<AckResult> => httpClient.post<ApiSuccess<AckResult>>("metrics/alerts/ack", { alertKey, note }).then((r) => r.data),

    /**
     * Clears an alert's acknowledgement (explicit admin "never mind").
     * Requires userLevel >= 2.
     *
     * @param {string} alertKey
     * @returns {Promise<object>} `{ alertKey, acknowledged: false }` envelope
     */
    unacknowledgeAlert: (alertKey: string): Env<UnackResult> => httpClient.delete<ApiSuccess<UnackResult>>("metrics/alerts/ack", { data: { alertKey } }).then((r) => r.data),
};
