import { useCallback, useEffect, useRef, useState } from "react";
import { extractApiError, toast } from "@/components/ui/toast.utils";
import { useRequest } from "@/hooks/useRequest";
import type { ApiErrorView } from "@/components/feedback/ApiErrorAlert";
import {
    auditLogApi,
    systemLogApi,
    type AuditLogListPayload,
    type AuditLogRow,
    type AuditRangeParams,
    type AuditStats,
    type RequestLogsPayload,
    type SystemLogRow,
    type SystemLogsPayload,
    type TrafficSnapshot,
    type TrafficTotals,
} from "@/features/systemadmin/logsmanagement/logsmanagement.api";
import type { ApiSuccess } from "@/types/api";

/**
 * Format a Date object as a local YYYY-MM-DD string without UTC conversion.
 * Using toISOString() would apply a UTC offset that shifts the date back by one
 * day for users in UTC+ timezones.
 *
 * @param {Date} d
 * @returns {string}
 */
const _localDateStr = (d: Date): string => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
};

const _thirtyDaysAgo = (): string => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return _localDateStr(d);
};

const _today = (): string => _localDateStr(new Date());

/** Max number of live traffic buckets retained in the rolling stacked-bar chart. */
const MAX_TRAFFIC_POINTS = 30;

/**
 * Verbs `applyEndpointFilter` may strip off a route label. A leading token that
 * is not one of these is treated as part of the path, so a path containing a
 * space is never truncated.
 */
const HTTP_VERBS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS", "TRACE", "CONNECT"]);

// ─── System Logs sub-tab — level filter options + parsing ─────────────────────

/**
 * Single-Select options for the System sub-tab's Level filter. Values are
 * either a bare RFC 5424 maxPriority ceiling ("0".."7", "X and above") or an
 * exact single level prefixed "lvl:" (overrides the ceiling server-side).
 * Default is "5" — NOTICE and above.
 */
export const SYSTEM_LOG_LEVEL_OPTIONS = [
    { value: "5", label: "Notice & above" },
    { value: "3", label: "Error & above" },
    { value: "7", label: "All levels" },
    { value: "lvl:emergency", label: "Emergency" },
    { value: "lvl:alert", label: "Alert" },
    { value: "lvl:critical", label: "Critical" },
    { value: "lvl:error", label: "Error" },
    { value: "lvl:warning", label: "Warning" },
    { value: "lvl:notice", label: "Notice" },
    { value: "lvl:info", label: "Info" },
    { value: "lvl:debug", label: "Debug" },
];

/** RFC 5424 numeric priority per level name — mirrors AuditLogService's SYSTEM_LOG_PRIORITY. */
const SYSTEM_LOG_PRIORITY: Record<string, number> = { emergency: 0, alert: 1, critical: 2, error: 3, warning: 4, notice: 5, info: 6, debug: 7 };

/**
 * Parses one `SYSTEM_LOG_LEVEL_OPTIONS` value into `{ level, maxPriority }`
 * request params — exactly one of the two is defined.
 *
 * @param {string} raw
 * @returns {{ level: string|undefined, maxPriority: number|undefined }}
 */
function _parseSystemLevelFilter(raw: string): { level: string | undefined; maxPriority: number | undefined } {
    if (typeof raw === "string" && raw.startsWith("lvl:")) {
        return { level: raw.slice(4), maxPriority: undefined };
    }
    const n = Number(raw);
    return { level: undefined, maxPriority: Number.isFinite(n) ? n : 5 };
}

/** Max live-tail rows retained client-side (oldest dropped once exceeded). */
const MAX_LIVE_SYSTEM_ROWS = 500;

/**
 * Format an ISO timestamp as a short HH:MM:SS axis label for the traffic chart.
 * Falls back to the current local time if the timestamp is missing/invalid.
 *
 * @param {string} [iso]
 * @returns {string}
 */
const _timeLabel = (iso?: string): string => {
    const d = iso ? new Date(iso) : new Date();
    const valid = !Number.isNaN(d.getTime()) ? d : new Date();
    return valid.toLocaleTimeString([], { hour12: false });
};

/** One bucket of the rolling live-traffic series (per-tick request deltas). */
export interface TrafficBucket {
    label: string;
    success: number;
    notModified: number;
    redirect: number;
    client: number;
    server: number;
}

/** Audit-table filter state. */
export interface AuditFilters {
    fromDate: string;
    toDate: string;
    method: string;
    statusCategory: string;
    /** Exact canonical route; set by the alert→logs pivot. */
    endpoint: string;
    search: string;
}

/** Trace-modal row — an audit row, or the synthetic row built from a system-log line. */
export type TraceRow = Pick<AuditLogRow, "CREATED_AT" | "REQUEST_ID" | "METHOD" | "STATUS_CODE" | "RESPONSE_TIME_MS" | "USERNAME" | "ENDPOINT" | "PARAMS"> & Partial<Pick<AuditLogRow, "CLIENT_IP" | "SERVER_IP">>;

/** Trace-modal response (an `ApiSuccess` payload, or the synthetic error stand-in). */
export interface RequestLogsResponse {
    status?: string;
    data: RequestLogsPayload;
}

/** Last SSE heartbeat summary. */
export interface LastHeartbeat {
    timestamp: string;
    pollCount: number;
}

/**
 * The slice of a hook the trace modal (`RequestLogsModal`) reads. Satisfied by
 * both `useLogsManagement` (online, with export) and the Archive Reader's
 * offline `modalHook`.
 */
export interface RequestLogsModalHook {
    logsModalOpen: boolean;
    handleCloseLogsModal: () => void;
    selectedRow: TraceRow | null;
    requestLogsData: RequestLogsResponse | null;
    requestLogsLoading: boolean;
    handleExportTrace: (row: TraceRow | null, date: string) => void | Promise<void>;
    apiError: ApiErrorView | null;
    setApiError: (error: ApiErrorView | null) => void;
}

/** Top-level tab ids of the Logs Management view. */
export type LogsTabId = "overview" | "metrics" | "audit-logs" | "health" | "retention" | "archive-reader";

/** Nested Audit Logs sub-tab ids. */
export type AuditSubTabId = "user-traffic" | "system";

/** Options for {@link useLogsManagement}. */
export interface UseLogsManagementOptions {
    activeTab?: string;
}

/** Return value of {@link useLogsManagement}. */
export interface UseLogsManagementResult extends RequestLogsModalHook {
    // Stats
    statsData: ApiSuccess<AuditStats> | null;
    statsLoading: boolean;
    statsError: Error | null;
    statsErrorMessage: string | null;
    statsDateRange: AuditRangeParams;
    setStatsDateRange: (range: AuditRangeParams) => void;
    // List
    listData: ApiSuccess<AuditLogListPayload> | null;
    listLoading: boolean;
    listError: Error | null;
    listErrorMessage: string | null;
    filters: AuditFilters;
    page: number;
    pageSize: number;
    // Callbacks
    handleFilterChange: (field: keyof AuditFilters, value: string) => void;
    applyEndpointFilter: (route: string) => void;
    handlePageChange: (page: number) => void;
    handlePageSizeChange: (size: number) => void;
    refetchList: () => Promise<void>;
    // Live updates (SSE)
    isLive: boolean;
    lastHeartbeat: LastHeartbeat | null;
    trafficSnapshot: TrafficSnapshot | null;
    trafficSeries: TrafficBucket[];
    isRefreshing: boolean;
    triggerRefresh: () => Promise<void>;
    // Trace modal
    handleViewRow: (row: TraceRow) => Promise<void>;
    // Delete Logging stepper
    deleteStep: number;
    setDeleteStep: (step: number) => void;
    deleteFromDate: string;
    setDeleteFromDate: (date: string) => void;
    deleteToDate: string;
    setDeleteToDate: (date: string) => void;
    deleteConfirmed: boolean;
    setDeleteConfirmed: (confirmed: boolean) => void;
    deleting: boolean;
    handleExportDeleteExcel: () => Promise<void>;
    handleExportDeleteLogs: () => Promise<void>;
    handleConfirmDelete: () => Promise<void>;
    handleResetDeleteStepper: () => void;
    // Audit Logs top-level tab — nested sub-tab
    activeAuditSubTab: string;
    setActiveAuditSubTab: (tab: string) => void;
    // System Logs sub-tab — browse
    sysDate: string;
    sysLevelFilter: string;
    sysSearch: string;
    sysPage: number;
    sysPageSize: number;
    systemLogsData: ApiSuccess<SystemLogsPayload> | null;
    systemLogsLoading: boolean;
    systemLogsError: Error | null;
    systemLogsErrorMessage: string | null;
    refetchSystemLogs: () => Promise<void>;
    handleSystemDateChange: (date: string) => void;
    handleSystemLevelChange: (value: string) => void;
    handleSystemSearchChange: (value: string) => void;
    handleSystemPageChange: (page: number) => void;
    handleSystemPageSizeChange: (size: number) => void;
    // System Logs sub-tab — live tail
    sysLive: boolean;
    sysLiveRows: SystemLogRow[];
    sysDropped: number;
    handleToggleSystemLive: (next: boolean) => void;
    handleViewSystemRow: (row: SystemLogRow) => void;
}

/**
 * Hook for the Logging & Observability feature.
 * Manages stats date range, table filters, pagination, and data fetching.
 *
 * @param [options]
 * @param [options.activeTab] - LogsManagementView's current top-level tab id
 *   ("overview"|"metrics"|"audit-logs"|"health"|"retention"|"archive-reader"). The
 *   audit stats + audit list requests only fire while this is "audit-logs" (and,
 *   nested one level deeper, while the User Traffic sub-tab is showing — mirrors
 *   the existing System sub-tab gate below). Omitted defaults to "always enabled"
 *   so any caller that does not pass it keeps today's behaviour unchanged.
 * @returns All state and callbacks needed by LogsManagementView.
 */
const useLogsManagement = ({ activeTab }: UseLogsManagementOptions = {}): UseLogsManagementResult => {
    // Top-level tab gate — Health / Log Retention / Archive Reader render none
    // of statsData/listData, so there is nothing for those fetches to serve.
    const auditLogsTabActive = activeTab == null || activeTab === "audit-logs";

    const [statsDateRange, setStatsDateRange] = useState({
        fromDate: _thirtyDaysAgo(),
        toDate: _today(),
    });
    const [apiError, setApiError] = useState<ApiErrorView | null>(null);

    const [filters, setFilters] = useState<AuditFilters>({
        fromDate: "",
        toDate: "",
        method: "",
        statusCategory: "",
        // Exact canonical route (e.g. "/api/v1/auth/login"). Set by the
        // alert→logs pivot, cleared by the chip in AuditLogTable. Independent of
        // `search` and AND'd with it server-side.
        endpoint: "",
        search: "",
    });

    const [page, setPage] = useState(1);
    const [pageSize, setPageSizeState] = useState(20);

    // ── Investigation modal state ──
    const [selectedRow, setSelectedRow] = useState<TraceRow | null>(null);
    const [logsModalOpen, setLogsModalOpen] = useState(false);
    const [requestLogsData, setRequestLogsData] = useState<RequestLogsResponse | null>(null);
    const [requestLogsLoading, setRequestLogsLoading] = useState(false);

    // ── Audit Logs top-level tab — nested sub-tab state (User Traffic | System) ──
    // Controlled so the System sub-tab's browse fetch (real file I/O — tail-window
    // reads across up to 8 level files) can be gated behind actual visibility
    // instead of firing on every mount of the page regardless of which sub-tab
    // is showing.
    const [activeAuditSubTab, setActiveAuditSubTab] = useState<string>("user-traffic");

    // ── System Logs sub-tab — browse state ──
    const [sysDate, setSysDate] = useState(_today());
    const [sysLevelFilter, setSysLevelFilter] = useState("5"); // NOTICE and above
    const [sysSearch, setSysSearch] = useState("");
    const [sysPage, setSysPage] = useState(1);
    const [sysPageSize, setSysPageSizeState] = useState(50);

    // ── System Logs sub-tab — live tail state ──
    const [sysLive, setSysLive] = useState(false);
    const [sysLiveRows, setSysLiveRows] = useState<SystemLogRow[]>([]);
    const [sysDropped, setSysDropped] = useState(0);
    const sysEsRef = useRef<EventSource | null>(null);

    // Nested gate — AuditStatsRow + AuditLogTable render only inside the
    // "User Traffic" sub-tab (the "System" sub-tab shows SystemLogsTab
    // instead), so both fetches also require that sub-tab, matching the
    // granularity of the System sub-tab's own gate below.
    const userTrafficSubTabActive = activeAuditSubTab === "user-traffic";
    const auditStatsAndListEnabled = auditLogsTabActive && userTrafficSubTabActive;

    // Keys must be stable primitive strings — arrays compare by reference in
    // useCallback deps and Map lookups, causing a cache miss and new API call
    // every render (infinite loop).
    const statsKey = `audit-logs/stats?from=${statsDateRange.fromDate}&to=${statsDateRange.toDate}`;
    const listKey = `audit-logs/list?page=${page}&pageSize=${pageSize}&from=${filters.fromDate}&to=${filters.toDate}&method=${filters.method}&status=${filters.statusCategory}&endpoint=${filters.endpoint}&search=${filters.search}`;

    const {
        data: statsData,
        loading: statsLoading,
        error: statsError,
        refetch: refetchStats,
    } = useRequest(statsKey, () => auditLogApi.stats(statsDateRange), { staleTime: 60_000, enabled: auditStatsAndListEnabled });

    const {
        data: listData,
        loading: listLoading,
        error: listError,
        refetch: refetchList,
    } = useRequest(listKey, () => auditLogApi.list({ ...filters, page, pageSize }), { staleTime: 30_000, enabled: auditStatsAndListEnabled });

    /**
     * Change the Audit Log table's per-page row count. Resets pagination to
     * page 1 so the page/pageSize combination never points past the new last
     * page. Server clamps at 100 (AuditLogService.getList) — keep FE options
     * at or under that.
     * @param {number} size
     */
    const handlePageSizeChange = (size: number): void => {
        setPageSizeState(size);
        setPage(1);
    };

    // neither useRequest() call above previously destructured
    // `error` — a fetch failure fell through to the audit-log table's generic
    // "No audit log records match the current filters." empty text, and the
    // stats row's cards silently fell back to their zero defaults. Both are
    // now friendly-shaped via extractApiError for the components to render.
    const statsErrorMessage = statsError ? extractApiError(statsError, "Failed to load audit statistics.").message : null;
    const listErrorMessage = listError ? extractApiError(listError, "Failed to load audit log.").message : null;

    // ── System Logs sub-tab — browse fetch ──
    const { level: sysLevel, maxPriority: sysMaxPriority } = _parseSystemLevelFilter(sysLevelFilter);
    const systemLogsKey = `audit-logs/system-logs?date=${sysDate}&level=${sysLevel ?? ""}&maxPriority=${sysMaxPriority ?? ""}&page=${sysPage}&pageSize=${sysPageSize}&search=${sysSearch}`;
    const {
        data: systemLogsData,
        loading: systemLogsLoading,
        error: systemLogsError,
        refetch: refetchSystemLogs,
    } = useRequest(
        systemLogsKey,
        () =>
            systemLogApi.list({
                date: sysDate,
                level: sysLevel,
                maxPriority: sysMaxPriority,
                page: sysPage,
                pageSize: sysPageSize,
                search: sysSearch || undefined,
            }),
        { staleTime: 15_000, enabled: auditLogsTabActive && activeAuditSubTab === "system" },
    );
    const systemLogsErrorMessage = systemLogsError ? extractApiError(systemLogsError, "Failed to load system logs.").message : null;

    /**
     * Change the System Logs sub-tab's per-page row count. Resets pagination
     * to page 1. Server clamps at 200 (AuditLogService.getSystemLogs) — keep
     * FE options at or under that.
     * @param {number} size
     */
    const handleSystemPageSizeChange = useCallback((size: number) => {
        setSysPageSizeState(size);
        setSysPage(1);
    }, []);

    /**
     * Change the System sub-tab's date filter. Resets pagination; turning
     * away from today automatically stops the live tail (server only tails
     * TODAY's directory).
     *
     * @param {string} d - 'YYYY-MM-DD'
     */
    const handleSystemDateChange = useCallback((d: string) => {
        setSysDate(d);
        setSysPage(1);
        if (d !== _today()) setSysLive(false);
    }, []);

    /**
     * Change the System sub-tab's Level filter (one Select drives both an
     * exact level and a maxPriority ceiling — see SYSTEM_LOG_LEVEL_OPTIONS).
     * Resets pagination.
     *
     * @param {string} value - One of SYSTEM_LOG_LEVEL_OPTIONS' values.
     */
    const handleSystemLevelChange = useCallback((value: string) => {
        setSysLevelFilter(value);
        setSysPage(1);
    }, []);

    /**
     * Change the System sub-tab's search text. Resets pagination.
     * @param {string} value
     */
    const handleSystemSearchChange = useCallback((value: string) => {
        setSysSearch(value);
        setSysPage(1);
    }, []);

    /** Change the System sub-tab's page. @param {number} newPage */
    const handleSystemPageChange = useCallback((newPage: number) => {
        setSysPage(newPage);
    }, []);

    // ── System Logs sub-tab — live tail (SSE) ──
    // Opens a dedicated EventSource whenever sysLive is toggled on; closes it
    // on toggle-off, level/date change (deps below), or unmount. Separate
    // connection from the audit-traffic stream above (server tracks the two
    // independently — see SystemLogTailService).
    useEffect(() => {
        if (!sysLive) {
            sysEsRef.current?.close();
            sysEsRef.current = null;
            return undefined;
        }

        setSysLiveRows([]);
        setSysDropped(0);

        const es = systemLogApi.createStream({
            maxPriority: sysMaxPriority ?? (sysLevel ? SYSTEM_LOG_PRIORITY[sysLevel] : 5),
            // Same level/maxPriority translation the browse fetch above uses
            // (_parseSystemLevelFilter) — the server is now the primary
            // filter for an exact-level connection. The client-side refine
            // below stays as cheap defense-in-depth; it becomes a no-op in
            // the common case once the server is compliant.
            level: sysLevel,
            onLines: (data) => {
                const incoming = sysLevel ? (data.lines ?? []).filter((l) => String(l.level).toLowerCase() === sysLevel) : (data.lines ?? []);
                if (incoming.length === 0 && !data.dropped) return;
                setSysLiveRows((prev) => {
                    const next = [...incoming, ...prev];
                    return next.length > MAX_LIVE_SYSTEM_ROWS ? next.slice(0, MAX_LIVE_SYSTEM_ROWS) : next;
                });
                const dropped = data.dropped;
                if (dropped) setSysDropped((d) => d + dropped);
            },
            onError: () => setSysLive(false),
        });
        sysEsRef.current = es;

        return () => {
            es.close();
            sysEsRef.current = null;
        };
    }, [sysLive, sysLevel, sysMaxPriority]);

    /**
     * Toggle the System sub-tab's live-tail mode on/off.
     * @param {boolean} next
     */
    const handleToggleSystemLive = useCallback((next: boolean) => {
        setSysLive(next);
    }, []);

    /**
     * Opens the shared Trace modal for a System-log row. System log rows have
     * no DB audit record — a synthetic row carrying just REQUEST_ID/CREATED_AT
     * (and best-effort METHOD/ENDPOINT) is built so RequestLogsModal's
     * existing (requestId, date) lookup works unmodified.
     *
     * @param {object} row - A parsed system-log row (ts/level/requestId/method/location/…).
     */
    const handleViewSystemRow = useCallback(
        (row: SystemLogRow) => {
            const createdAt = row.ts ? row.ts.replace(" ", "T") : `${sysDate}T00:00:00`;
            void handleViewRow({
                REQUEST_ID: row.requestId ?? null,
                CREATED_AT: createdAt,
                METHOD: row.method ?? null,
                STATUS_CODE: null,
                RESPONSE_TIME_MS: null,
                USERNAME: null,
                ENDPOINT: row.location ?? null,
                PARAMS: null,
            });
        },
        // handleViewRow is defined below with `const`, not memoised — safe to
        // omit from deps (module-stable function identity per render is not
        // required here since this handler is only invoked from a click).
        [sysDate],
    );

    // ── Live updates via SSE (replaces the old 30 s countdown polling) ───────────
    // The server pushes `update` events when new audit rows arrive and `heartbeat`
    // events on idle ticks; both carry a live traffic-metrics snapshot { red, totals }
    // sourced from MetricsStore (OPTIONS already excluded server-side).
    const [isLive, setIsLive] = useState(false);
    const [lastHeartbeat, setLastHeartbeat] = useState<LastHeartbeat | null>(null);
    const [trafficSnapshot, setTrafficSnapshot] = useState<TrafficSnapshot | null>(null); // latest { red, totals, system, rates }
    const [trafficSeries, setTrafficSeries] = useState<TrafficBucket[]>([]); // rolling per-tick deltas for the stacked bar
    const [isRefreshing, setIsRefreshing] = useState(false);

    const esRef = useRef<EventSource | null>(null); // open EventSource, or null when closed
    const isRefreshingRef = useRef(false); // guard against concurrent manual refreshes
    const prevTotalsRef = useRef<TrafficTotals | null>(null); // previous cumulative totals — for delta-based traffic buckets

    /**
     * Manual refresh — fetches fresh stats + list independently of the SSE stream.
     * Wired to the header Refresh button and to tab-visibility restore.
     * Idempotent: concurrent calls collapse into one in-flight request.
     *
     * @returns {Promise<void>}
     */
    const triggerRefresh = useCallback(async (): Promise<void> => {
        if (isRefreshingRef.current) return;
        isRefreshingRef.current = true;
        setIsRefreshing(true);
        try {
            await Promise.all([refetchStats(), refetchList()]);
        } finally {
            isRefreshingRef.current = false;
            setIsRefreshing(false);
        }
    }, [refetchStats, refetchList]);

    // ── SSE lifecycle (Page Visibility API aware, CWE-362 cancelled guard) ───────
    useEffect(() => {
        let cancelled = false;

        /**
         * Apply an incoming metrics payload: store the latest snapshot (tiles +
         * gauges + top-endpoint charts) and append a delta bucket to the rolling
         * traffic series (the live stacked bar). The first payload after a (re)open
         * only sets the baseline — no bucket — so returning to the tab never emits
         * a phantom spike from the cumulative counter gap.
         *
         * @param {object} metrics - { red, totals, system, rates }
         * @param {string} [iso]   - Event timestamp for the axis label
         */
        const applyMetrics = (metrics: TrafficSnapshot | null | undefined, iso?: string): void => {
            if (!metrics) return;
            setTrafficSnapshot(metrics);

            const cur = metrics.totals;
            if (!cur) return;
            const prev = prevTotalsRef.current;
            prevTotalsRef.current = cur;
            if (!prev) return; // baseline only

            const bucket: TrafficBucket = {
                label: _timeLabel(iso),
                success: Math.max(0, (cur.successTotal ?? 0) - (prev.successTotal ?? 0)),
                notModified: Math.max(0, (cur.notModifiedTotal ?? 0) - (prev.notModifiedTotal ?? 0)),
                redirect: Math.max(0, (cur.redirectsTotal ?? 0) - (prev.redirectsTotal ?? 0)),
                client: Math.max(0, (cur.clientErrorsTotal ?? 0) - (prev.clientErrorsTotal ?? 0)),
                server: Math.max(0, (cur.serverErrorsTotal ?? 0) - (prev.serverErrorsTotal ?? 0)),
            };
            setTrafficSeries((arr) => {
                const next = [...arr, bucket];
                return next.length > MAX_TRAFFIC_POINTS ? next.slice(next.length - MAX_TRAFFIC_POINTS) : next;
            });
        };

        const openStream = () => {
            if (esRef.current) return;
            const es = auditLogApi.createStream({
                onUpdate: (data) => {
                    if (cancelled) return;
                    applyMetrics(data.metrics, data.timestamp);
                    // New audit rows detected — silently refetch (no skeleton flash).
                    refetchStats();
                    refetchList();
                },
                onHeartbeat: (data) => {
                    if (cancelled) return;
                    applyMetrics(data.metrics, data.timestamp);
                    setLastHeartbeat({ timestamp: data.timestamp, pollCount: data.pollCount });
                },
                onError: () => {
                    if (!cancelled) setIsLive(false);
                },
            });
            es.onopen = () => {
                if (!cancelled) setIsLive(true);
            };
            esRef.current = es;
        };

        const closeStream = () => {
            esRef.current?.close();
            esRef.current = null;
            prevTotalsRef.current = null; // re-baseline deltas on next open
            if (!cancelled) setIsLive(false);
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                openStream();
                // Catch up on anything missed while the tab was hidden.
                refetchStats();
                refetchList();
            } else {
                // Free the server connection while the tab is backgrounded.
                closeStream();
            }
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        if (document.visibilityState === "visible") openStream();

        return () => {
            cancelled = true;
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            closeStream();
        };
    }, [refetchStats, refetchList]);

    /**
     * Update a single filter field and reset pagination to page 1.
     *
     * @param {string} field - The filter key to update.
     * @param {string} value - The new value.
     */
    const handleFilterChange = (field: keyof AuditFilters, value: string): void => {
        setFilters((prev) => {
            if (prev[field] === value) return prev;
            return { ...prev, [field]: value };
        });
        setPage(1);
    };

    /**
     * Pin the table to one exact canonical route — the alert→logs pivot.
     *
     * Accepts either form of a route label: the RED-metrics / alert form that
     * carries the verb ("GET /api/v1/auth/login") or a bare path. The verb is
     * stripped here because `T_AUDIT_LOGS.ENDPOINT` stores the path alone; the
     * server tolerates the verb too, so this is defence in depth, not the only
     * guard.
     *
     * Clears `search` in the SAME state update. Both filters AND together
     * server-side, so arriving from an alert while a stale substring search is
     * still active would show an empty table and read as "no traffic to this
     * route" — which is exactly the wrong conclusion to hand an operator
     * investigating a latency alert.
     *
     * @param {string} route - "GET /api/v1/x" or "/api/v1/x".
     */
    const applyEndpointFilter = (route: string): void => {
        const raw = typeof route === "string" ? route.trim() : "";
        const spaceIdx = raw.indexOf(" ");
        // A value that is nothing but a verb carries no route — pinning "GET" as
        // the path would match zero rows and read as "no traffic to this route".
        const path = HTTP_VERBS.has(raw.toUpperCase()) ? "" : spaceIdx !== -1 && HTTP_VERBS.has(raw.slice(0, spaceIdx).toUpperCase()) ? raw.slice(spaceIdx + 1).trim() : raw;

        setFilters((prev) => ({ ...prev, endpoint: path, search: "" }));
        setPage(1);
    };

    /**
     * Navigate to a specific table page.
     *
     * @param {number} newPage
     */
    const handlePageChange = (newPage: number): void => {
        setPage(newPage);
    };

    /**
     * Open the investigation modal for a specific audit log row.
     * Fetches correlated log lines by REQUEST_ID from the server.
     *
     * @param {object} row - Audit log row from the table.
     */
    const handleViewRow = async (row: TraceRow): Promise<void> => {
        setApiError(null);
        setSelectedRow(row);
        setLogsModalOpen(true);
        setRequestLogsData(null);
        setRequestLogsLoading(true);
        try {
            const date = _localDateStr(new Date(row.CREATED_AT));
            const data = await auditLogApi.requestLogs(String(row.REQUEST_ID), date);
            setRequestLogsData(data);
        } catch {
            setRequestLogsData({ status: "error", data: { lines: [] } });
            setApiError({ message: "Could not load log trace for this request.", requestId: null });
        } finally {
            setRequestLogsLoading(false);
        }
    };

    /** Close the investigation modal and reset its state. */
    const handleCloseLogsModal = () => {
        setApiError(null);
        setLogsModalOpen(false);
        setSelectedRow(null);
        setRequestLogsData(null);
    };

    /**
     * Export a single request trace as an Excel (.xlsx) file.
     * Downloads the workbook generated by the backend (Request Summary + Log Trace sheets).
     *
     * @param {object} row  - Audit log row (must have REQUEST_ID and CREATED_AT).
     * @param {string} date - ISO date string YYYY-MM-DD for the log file search.
     * @returns {Promise<void>}
     */
    const handleExportTrace = async (row: TraceRow | null, date: string): Promise<void> => {
        if (!row?.REQUEST_ID || !date) return;
        try {
            const buffer = await auditLogApi.traceExcel(row.REQUEST_ID, date);
            const url = URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = `trace-${row.REQUEST_ID}-${date.replace(/-/g, "")}.xlsx`;
            a.click();
            URL.revokeObjectURL(url);
        } catch {
            setApiError({ message: "Failed to export trace. Please try again.", requestId: null });
        }
    };

    // ── Delete Logging stepper state ──────────────────────────────────────────
    const [deleteStep, setDeleteStep] = useState(1);
    const [deleteFromDate, setDeleteFromDate] = useState("");
    const [deleteToDate, setDeleteToDate] = useState("");
    const [deleteConfirmed, setDeleteConfirmed] = useState(false);
    const [deleting, setDeleting] = useState(false);

    /**
     * Download Excel export of DB audit records for the selected delete range.
     * Triggers a browser download of the generated workbook.
     *
     * @returns {Promise<void>}
     */
    const handleExportDeleteExcel = async (): Promise<void> => {
        if (!deleteFromDate || !deleteToDate) return;
        try {
            const res = await auditLogApi.exportExcel({ fromDate: deleteFromDate, toDate: deleteToDate });
            const url = URL.createObjectURL(new Blob([res], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = `audit-logs-${deleteFromDate}-to-${deleteToDate}.xlsx`;
            a.click();
            URL.revokeObjectURL(url);
            triggerRefresh();
        } catch {
            setApiError({ message: "Failed to generate Excel export.", requestId: null });
        }
    };

    /**
     * Download ZIP of server log files for the selected delete range.
     * Triggers a browser download of the generated archive.
     *
     * @returns {Promise<void>}
     */
    const handleExportDeleteLogs = async (): Promise<void> => {
        if (!deleteFromDate || !deleteToDate) return;
        try {
            const res = await auditLogApi.exportLogs({ fromDate: deleteFromDate, toDate: deleteToDate });
            const url = URL.createObjectURL(new Blob([res], { type: "application/zip" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = `server-logs-${deleteFromDate}-to-${deleteToDate}.zip`;
            a.click();
            URL.revokeObjectURL(url);
            triggerRefresh();
        } catch {
            setApiError({ message: "Failed to generate log ZIP.", requestId: null });
        }
    };

    /**
     * Permanently delete all audit DB records and log files in the selected range.
     * Advances the stepper to step 3 on success.
     *
     * @returns {Promise<void>}
     */
    const handleConfirmDelete = async (): Promise<void> => {
        if (!deleteConfirmed || !deleteFromDate || !deleteToDate) return;
        setDeleting(true);
        try {
            const res = await auditLogApi.deleteRange({ fromDate: deleteFromDate, toDate: deleteToDate });
            const failedDays = res?.data?.failedDays;
            if (failedDays?.length) {
                toast.error(
                    `${failedDays.length} day folder(s) could not be deleted — files may be locked: ${failedDays.join(", ")}`,
                );
            } else {
                toast.success("Audit records and log files permanently deleted.");
            }
            setDeleteStep(3);
            triggerRefresh();
        } catch {
            setApiError({ message: "Deletion failed. Please try again.", requestId: null });
        } finally {
            setDeleting(false);
        }
    };

    /**
     * Reset the Delete Logging stepper back to step 1, clearing all state.
     */
    const handleResetDeleteStepper = (): void => {
        setDeleteStep(1);
        setDeleteFromDate("");
        setDeleteToDate("");
        setDeleteConfirmed(false);
    };

    return {
        // Stats
        statsData,
        statsLoading,
        statsError,
        statsErrorMessage,
        statsDateRange,
        setStatsDateRange,
        // List
        listData,
        listLoading,
        listError,
        listErrorMessage,
        filters,
        page,
        pageSize,
        // Callbacks
        handleFilterChange,
        applyEndpointFilter,
        handlePageChange,
        handlePageSizeChange,
        refetchList,
        // Live updates (SSE)
        isLive,
        lastHeartbeat,
        trafficSnapshot,
        trafficSeries,
        isRefreshing,
        triggerRefresh,
        // Trace modal
        logsModalOpen,
        selectedRow,
        requestLogsData,
        requestLogsLoading,
        handleViewRow,
        handleCloseLogsModal,
        handleExportTrace,
        // Delete Logging stepper
        deleteStep,
        setDeleteStep,
        deleteFromDate,
        setDeleteFromDate,
        deleteToDate,
        setDeleteToDate,
        deleteConfirmed,
        setDeleteConfirmed,
        deleting,
        handleExportDeleteExcel,
        handleExportDeleteLogs,
        handleConfirmDelete,
        handleResetDeleteStepper,

        // Audit Logs top-level tab — nested sub-tab (User Traffic | System)
        activeAuditSubTab,
        setActiveAuditSubTab,

        // System Logs sub-tab — browse
        sysDate,
        sysLevelFilter,
        sysSearch,
        sysPage,
        sysPageSize,
        systemLogsData,
        systemLogsLoading,
        systemLogsError,
        systemLogsErrorMessage,
        refetchSystemLogs,
        handleSystemDateChange,
        handleSystemLevelChange,
        handleSystemSearchChange,
        handleSystemPageChange,
        handleSystemPageSizeChange,
        // System Logs sub-tab — live tail
        sysLive,
        sysLiveRows,
        sysDropped,
        handleToggleSystemLive,
        handleViewSystemRow,

        // API error
        apiError,
        setApiError,
    };
};

export default useLogsManagement;
