import httpClient from "@/lib/http/HttpClient";
import { API_BASE_URL_TRIMMED } from "@/config/apiBase";
import { SERVER_STATUS_KIND, reportServerStatus } from "@/utils/serverStatus";
import type { ApiSuccess } from "@/types/api";

// ─── Audit logs (DB-backed, T_AUDIT_LOGS) ─────────────────────────────────────

/** One audit-log row as returned by `GET audit-logs`. */
export interface AuditLogRow {
    CREATED_AT: string;
    REQUEST_ID: string | null;
    USERNAME: string | null;
    METHOD: string | null;
    ENDPOINT: string | null;
    STATUS_CODE: number | string | null;
    RESPONSE_TIME_MS: number | null;
    CLIENT_IP?: string | null;
    SERVER_IP?: string | null;
    /** Serialised `req.query` (JSON string) or null. */
    PARAMS: string | null;
}

/** Query params for `GET audit-logs` (filters + paging). */
export interface AuditLogListParams {
    fromDate?: string;
    toDate?: string;
    method?: string;
    statusCategory?: string;
    endpoint?: string;
    search?: string;
    page?: number;
    pageSize?: number;
}

/** `GET audit-logs` data. */
export interface AuditLogListPayload {
    rows: AuditLogRow[];
    total: number;
    page?: number;
    pageSize?: number;
    totalPages: number;
}

/** Date-range params shared by stats / export / delete. */
export interface AuditRangeParams {
    fromDate: string;
    toDate: string;
}

/** `GET audit-logs/stats` data. Rates arrive as fixed-1dp strings ("99.5"). */
export interface AuditStats {
    total?: number;
    success?: number;
    redirect?: number;
    clientError?: number;
    serverError?: number;
    uniqueUsers?: number;
    avgResponseTime?: number | string;
    successRate?: number | string;
    clientErrorRate?: number | string;
    serverErrorRate?: number | string;
}

/** `GET audit-logs/:requestId/logs` data — raw correlated log lines. */
export interface RequestLogsPayload {
    lines: string[];
}

/** `DELETE audit-logs` data. */
export interface DeleteRangePayload {
    failedDays?: string[];
}

// ─── System logs (file-backed, RFC 5424) ──────────────────────────────────────

/** One parsed system-log line. */
export interface SystemLogRow {
    ts?: string;
    level?: string;
    location?: string;
    message?: string;
    requestId?: string;
    method?: string;
    meta?: string;
}

/** Query params for `GET audit-logs/system-logs`. */
export interface SystemLogListParams {
    /** 'YYYY-MM-DD', defaults server-side to today. */
    date?: string;
    /** 0-7 ceiling; ignored when `level` is set. */
    maxPriority?: number;
    /** Exact single level name; overrides maxPriority. */
    level?: string;
    page?: number;
    pageSize?: number;
    search?: string;
}

/** `GET audit-logs/system-logs` data. */
export interface SystemLogsPayload {
    rows: SystemLogRow[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    truncatedFiles: string[];
}

// ─── SSE payloads ─────────────────────────────────────────────────────────────

/** Cumulative request counters carried in the SSE metrics snapshot. */
export interface TrafficTotals {
    requestsTotal?: number;
    successTotal?: number;
    notModifiedTotal?: number;
    redirectsTotal?: number;
    clientErrorsTotal?: number;
    serverErrorsTotal?: number;
    [counter: string]: number | undefined;
}

/** Per-route RED entry inside the SSE metrics snapshot. */
export interface TrafficRoute {
    count: number;
    p95: number;
}

/** Live traffic metrics pushed over the audit SSE stream (`MetricsStore` snapshot). */
export interface TrafficSnapshot {
    red?: Record<string, TrafficRoute>;
    totals?: TrafficTotals;
    system?: Record<string, unknown>;
    rates?: { reqPerSec?: number };
}

/** `update` event payload of the audit stream. */
export interface AuditStreamUpdate {
    timestamp: string;
    metrics?: TrafficSnapshot | null;
}

/** `heartbeat` event payload of the audit stream. */
export interface AuditStreamHeartbeat {
    timestamp: string;
    pollCount: number;
    metrics?: TrafficSnapshot | null;
}

/** `lines` event payload of the system-log stream. */
export interface SystemLogStreamLines {
    timestamp: string;
    lines?: SystemLogRow[];
    dropped?: number;
}

/** `heartbeat` event payload of the system-log stream. */
export interface SystemLogStreamHeartbeat {
    timestamp: string;
    pollCount: number;
}

/** Callbacks for {@link auditLogApi.createStream}. */
export interface AuditStreamOptions {
    onUpdate?: (data: AuditStreamUpdate) => void;
    onHeartbeat?: (data: AuditStreamHeartbeat) => void;
    onError?: (event: Event) => void;
}

/** Options for {@link systemLogApi.createStream}. */
export interface SystemLogStreamOptions {
    maxPriority?: number;
    /** Exact single level name (case-insensitive); overrides `maxPriority` server-side. */
    level?: string;
    onLines?: (data: SystemLogStreamLines) => void;
    onHeartbeat?: (data: SystemLogStreamHeartbeat) => void;
    onError?: (event: Event) => void;
}

/** Every JSON method resolves the response envelope (`r.data`), not the AxiosResponse. */
type Env<T> = Promise<ApiSuccess<T>>;

export const auditLogApi = {
    list: (params: AuditLogListParams): Env<AuditLogListPayload> => httpClient.get<ApiSuccess<AuditLogListPayload>>("audit-logs", { params }).then((r) => r.data),
    stats: (params: AuditRangeParams): Env<AuditStats> => httpClient.get<ApiSuccess<AuditStats>>("audit-logs/stats", { params }).then((r) => r.data),
    requestLogs: (requestId: string, date: string): Env<RequestLogsPayload> => httpClient.get<ApiSuccess<RequestLogsPayload>>(`audit-logs/${requestId}/logs`, { params: { date } }).then((r) => r.data),
    // Explicit 120s timeout on each: generating a binary Excel export
    // server-side is a genuinely long-running operation, longer than the
    // default request budget (HttpClient's global 30s).
    traceExcel: (requestId: string, date: string): Promise<ArrayBuffer> => httpClient.get<ArrayBuffer>(`audit-logs/${requestId}/export/trace`, { params: { date }, responseType: "arraybuffer", timeout: 120_000 }).then((r) => r.data),
    exportExcel: (params: AuditRangeParams): Promise<ArrayBuffer> => httpClient.get<ArrayBuffer>("audit-logs/export/excel", { params, responseType: "arraybuffer", timeout: 120_000 }).then((r) => r.data),
    exportLogs: (params: AuditRangeParams): Promise<ArrayBuffer> => httpClient.get<ArrayBuffer>("audit-logs/export/logs", { params, responseType: "arraybuffer", timeout: 120_000 }).then((r) => r.data),
    deleteRange: (params: AuditRangeParams): Env<DeleteRangePayload> => httpClient.delete<ApiSuccess<DeleteRangePayload>>("audit-logs", { params }).then((r) => r.data),

    /**
     * Opens an SSE stream for real-time audit log updates and live traffic metrics.
     *
     * Uses native EventSource (not httpClient — Axios cannot consume an SSE stream).
     * `withCredentials: true` makes the browser send the HTTP-only JWT cookie
     * automatically, so cookie-based auth works without manual header handling.
     * The stream route is a GET, so no CSRF token is required.
     *
     * Events from the server:
     *   connected  — on stream open;        { timestamp, pollIntervalMs }
     *   heartbeat  — every idle tick;       { timestamp, pollCount, metrics: { red, totals } }
     *   update     — new audit rows;        { timestamp, metrics: { red, totals } }
     *   error      — max poll errors hit;   stream closing
     *
     * @param options - `onUpdate` / `onHeartbeat` / `onError` callbacks
     * @returns The open EventSource — caller is responsible for .close().
     */
    createStream: ({ onUpdate, onHeartbeat, onError }: AuditStreamOptions = {}): EventSource => {
        const url = `${API_BASE_URL_TRIMMED}/audit-logs/stream`;
        const es = new EventSource(url, { withCredentials: true });

        es.addEventListener("update", (e) => {
            try {
                onUpdate?.(JSON.parse((e as MessageEvent<string>).data) as AuditStreamUpdate);
            } catch {
                /* malformed frame — ignore */
            }
        });
        es.addEventListener("heartbeat", (e) => {
            try {
                onHeartbeat?.(JSON.parse((e as MessageEvent<string>).data));
            } catch {
                /* malformed frame — ignore */
            }
        });
        if (onError) es.onerror = onError;
        // Emit only (no auto-reopen): drain notice -> banner; open -> reachable.
        es.addEventListener("shutdown", () => reportServerStatus(SERVER_STATUS_KIND.SHUTDOWN));
        es.addEventListener("open", () => reportServerStatus(SERVER_STATUS_KIND.OK, { sentAt: Date.now() }));

        return es;
    },
};

/**
 * HTTP + SSE calls for the "System" sub-tab (RFC 5424 server log files by
 * level) — GET audit-logs/system-logs (browse) and the
 * audit-logs/system-logs/stream live tail.
 *
 * @namespace systemLogApi
 */
export const systemLogApi = {
    /**
     * Browse RFC 5424 server log entries for one calendar day.
     *
     * @param params - see {@link SystemLogListParams}
     * @returns The response envelope; `data` is a {@link SystemLogsPayload}
     */
    list: (params: SystemLogListParams): Env<SystemLogsPayload> => httpClient.get<ApiSuccess<SystemLogsPayload>>("audit-logs/system-logs", { params }).then((r) => r.data),

    /**
     * Opens an SSE stream for the System sub-tab's live tail.
     *
     * Uses native EventSource (not httpClient — Axios cannot consume an SSE
     * stream). `withCredentials: true` sends the HTTP-only JWT cookie
     * automatically. Separate connection from `createStream` above (the audit
     * traffic stream) — a user may hold both open at once.
     *
     * Events from the server:
     *   connected  — on stream open;   { timestamp, maxPriority, level? }
     *   heartbeat  — every idle tick;  { timestamp, pollCount }
     *   lines      — new parsed rows;  { timestamp, lines: object[], dropped: number }
     *   error      — max poll errors hit; stream closing
     *
     * @param options - `maxPriority` (default 5), optional exact `level`
     *   (overrides `maxPriority` server-side, omitted from the URL when unset),
     *   and `onLines` / `onHeartbeat` / `onError` callbacks.
     * @returns The open EventSource — caller is responsible for .close().
     */
    createStream: ({ maxPriority = 5, level, onLines, onHeartbeat, onError }: SystemLogStreamOptions = {}): EventSource => {
        const url = `${API_BASE_URL_TRIMMED}/audit-logs/system-logs/stream?maxPriority=${encodeURIComponent(maxPriority)}${level ? `&level=${encodeURIComponent(level)}` : ""}`;
        const es = new EventSource(url, { withCredentials: true });

        es.addEventListener("lines", (e) => {
            try {
                onLines?.(JSON.parse((e as MessageEvent<string>).data) as SystemLogStreamLines);
            } catch {
                /* malformed frame — ignore */
            }
        });
        es.addEventListener("heartbeat", (e) => {
            try {
                onHeartbeat?.(JSON.parse((e as MessageEvent<string>).data));
            } catch {
                /* malformed frame — ignore */
            }
        });
        if (onError) es.onerror = onError;
        // Emit only (no auto-reopen): drain notice -> banner; open -> reachable.
        es.addEventListener("shutdown", () => reportServerStatus(SERVER_STATUS_KIND.SHUTDOWN));
        es.addEventListener("open", () => reportServerStatus(SERVER_STATUS_KIND.OK, { sentAt: Date.now() }));

        return es;
    },
};
