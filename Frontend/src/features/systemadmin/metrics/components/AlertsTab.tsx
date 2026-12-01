/**
 * @fileoverview Alerts tab — triggered alert rule evaluations.
 */

import type { MetricAlert } from "@/features/systemadmin/metrics/metrics.api";
import type { UseMetricsResult } from "@/features/systemadmin/metrics/metrics.hook";
import { faCheck } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useMemo } from "react";
import { ANIMATE_ENTER_UP, ANIM_DELAY_0 } from "@/assets/styles/pre-set-styles";
import Button from "@/components/ui/Button";
import Pagination from "@/components/ui/Pagination";
import Table, { type TableColumn } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { usePagination } from "@/hooks/usePagination";
import { buildPageSizeOptions, DEFAULT_PAGE_SIZE } from "@/utils/pagination";
import { PILL_BASE, getAlertSeverityStyle } from "@/features/systemadmin/metrics/metricsStyles";
import AckAlertModal from "@/features/systemadmin/metrics/components/AckAlertModal";
import AlertHistoryTab from "@/features/systemadmin/metrics/components/AlertHistoryTab";
import NotificationStatusPanel from "@/features/systemadmin/metrics/components/NotificationStatusPanel";

/**
 * Active alerts — the original (pre-History-split) AlertsTab content, moved
 * verbatim into its own sub-component so it can sit alongside AlertHistoryTab
 * inside the nested Active | History Tabs below.
 *
 * @param {{ hook: UseMetricsResult, onViewLogs?: (route: string) => void }} props
 */
function ActiveAlertsTab({ hook, onViewLogs }: { hook: UseMetricsResult; onViewLogs?: (route: string) => void }) {
    const { alerts, alertsLoading, alertsError, refetchAlerts, formatPct, formatMs } = hook;

    // Client-side pagination — traffic-driven and unbounded (one row per
    // currently-triggered alert rule/route combination).
    const pagination = usePagination({ items: alerts, defaultPageSize: DEFAULT_PAGE_SIZE });
    const pageSizeOptions = useMemo(() => buildPageSizeOptions(alerts.length), [alerts.length]);

    if (alertsLoading) {
        return (
            <div className="mt-6 space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-12 rounded-lg skeleton" />
                ))}
            </div>
        );
    }

    if (alertsError) {
        return <div className="mt-6 p-4 rounded-xl bg-danger-400/10 border border-danger-400/30 text-(--danger-foreground) text-sm">Failed to load alert evaluations.</div>;
    }

    const columns: TableColumn<MetricAlert & { id: number }>[] = [
        {
            key: "severity",
            label: "Severity",
            render: (row) => <span className={`${PILL_BASE} ${getAlertSeverityStyle(row.severity)}`}>{row.severity.toUpperCase()}</span>,
        },
        {
            key: "rule",
            label: "Rule",
            render: (row) => <span className="font-mono text-xs text-grey-700 dark:text-grey-200">{row.rule}</span>,
        },
        {
            key: "description",
            label: "Description",
            render: (row) => <span className="text-sm text-grey-600 dark:text-grey-300">{row.description ?? RULE_DESCRIPTIONS[row.rule] ?? row.rule}</span>,
        },
        {
            key: "scope",
            label: "Route / Pool",
            render: (row) => {
                const scope = row.route ?? row.pool;
                return scope ? <span className="font-mono text-xs text-grey-500 dark:text-grey-400">{scope}</span> : <span className="text-grey-300 dark:text-grey-600">—</span>;
            },
        },
        {
            key: "value",
            label: "Value",
            render: (row) => {
                if (row.value == null) return <span className="text-grey-300 dark:text-grey-600">—</span>;
                // Format the raw value by rule context
                let display = String(row.value);
                if (row.rule === "HIGH_ERROR_RATE") display = formatPct(row.value);
                if (row.rule === "HIGH_LATENCY") display = formatMs(row.value);
                if (row.rule === "HIGH_HEAP") display = formatPct(row.value);
                if (row.rule === "EVENT_LOOP_LAG") display = `${Math.round(row.value)}ms`;
                if (row.rule === "HIGH_GC_OVERHEAD") display = `${row.value}%`;
                if (row.rule === "ORACLE_POOL_SATURATION") display = formatPct(row.value);
                // Queue backlog is a COUNT of blocked callers, not a ratio — the
                // default String() would render a bare "3" next to a column of
                // percentages and millisecond figures.
                if (row.rule === "ORACLE_POOL_QUEUE_BACKLOG") display = `${row.value} waiting`;
                return <span className="text-sm font-medium text-grey-700 dark:text-grey-200">{display}</span>;
            },
        },
        {
            key: "actions",
            label: "",
            render: (row) => (
                <div className="flex items-center justify-end gap-2 flex-wrap">
                    {row.acknowledged && (
                        <span
                            className="text-xs text-grey-500 dark:text-white/50 whitespace-nowrap"
                            title={row.ackNote || ""}
                        >
                            Acked by {row.ackedByName || `EMP_ID ${row.ackedBy}`} · {hook.formatExpiresIn(row.ackExpiresAt)}
                        </span>
                    )}
                    {row.acknowledged ? (
                        <Button
                            variant="ghost"
                            size="sm"
                            loading={hook.unackLoadingKey === row.alertKey}
                            onClick={() => hook.unacknowledgeAlert(row.alertKey)}
                        >
                            Unack
                        </Button>
                    ) : (
                        <Button variant="outline" size="sm" onClick={() => hook.openAckModal(row.alertKey)}>
                            Ack
                        </Button>
                    )}
                    {row.route && onViewLogs && (
                        <Button variant="ghost" size="sm" onClick={() => onViewLogs(row.route ?? "")}>
                            View Logs
                        </Button>
                    )}
                </div>
            ),
        },
    ];

    return (
        <div className={`mt-6 space-y-4 ${ANIMATE_ENTER_UP} ${ANIM_DELAY_0}`}>
            <div className="flex items-center justify-between">
                <p className="text-sm text-grey-600 dark:text-grey-400">{alerts.length === 0 ? "No active alerts — all rules are within thresholds." : `${alerts.length} alert${alerts.length > 1 ? "s" : ""} currently active.`}</p>
                <Button variant="outline" size="sm" onClick={refetchAlerts}>
                    Refresh
                </Button>
            </div>

            {alerts.length === 0 ? (
                <div className="py-16 text-center">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-success-400/10 mb-3">
                        <FontAwesomeIcon icon={faCheck} className="text-(--success-icon)" aria-hidden />
                    </div>
                    <p className="text-grey-500 dark:text-grey-400 text-sm">All clear</p>
                </div>
            ) : (
                <>
                    <Table columns={columns} data={pagination.paginatedItems.map((a, i) => ({ ...a, id: i }))} stickyHeader striped compact />
                    <div className="flex justify-end">
                        <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={pagination.goToPage} pageSize={pagination.pageSize} pageSizeOptions={pageSizeOptions} onPageSizeChange={pagination.setPageSize} />
                    </div>
                </>
            )}
        </div>
    );
}

/**
 * Alerts area — the notification status panel, followed by an Active |
 * History nested Tabs pair (Active = the original rule-evaluation table
 * above, unchanged; History = the new SERVER_ALERT_LOG audit view).
 *
 * Controlled by `hook.alertsView` (not local/uncontrolled state) so the
 * History sub-tab's fetch can be gated behind actually opening it instead of
 * firing unconditionally the instant this feature's hook mounts.
 *
 * @param {{ hook: UseMetricsResult, onViewLogs?: (route: string) => void }} props
 * @param {function} [props.onViewLogs] - Pivot callback: jump to the Audit Logs tab
 *   pre-filtered to a route. Rendered as a "View Logs" action on route-scoped alerts.
 */
export default function AlertsTab({ hook, onViewLogs }: { hook: UseMetricsResult; onViewLogs?: (route: string) => void }) {
    const tabs = [
        { id: "active", label: "Active", content: <ActiveAlertsTab hook={hook} onViewLogs={onViewLogs} /> },
        { id: "history", label: "History", content: <AlertHistoryTab hook={hook} /> },
    ];

    return (
        <div className="space-y-4">
            <NotificationStatusPanel hook={hook} />
            <Tabs tabs={tabs} variant="pill" size="sm" activeTab={hook.alertsView} onChange={hook.setAlertsView} />
            <AckAlertModal hook={hook} />
        </div>
    );
}

// ─── Fallback descriptions ─────────────────────────────────────────────────────

const RULE_DESCRIPTIONS: Record<string, string> = {
    HIGH_ERROR_RATE: "Server-error rate (5xx) over the last 5 minutes exceeds threshold, once at least 50 requests were serviced",
    HIGH_LATENCY: "Route p99 latency over the last 5 minutes exceeds 5 000ms (170 000ms on bulk upload/export routes), once the route has at least 20 requests in that window",
    HIGH_HEAP: "Heap usage exceeds the V8 limit threshold",
    EVENT_LOOP_LAG: "Event-loop lag exceeds 100ms",
    HIGH_GC_OVERHEAD: "GC overhead exceeds threshold of wall-clock time",
    MEMORY_LEAK_SUSPECTED: "Post-GC heap is steadily climbing — possible leak",
    ORACLE_POOL_SATURATION: "Oracle connection pool utilization exceeds threshold",
    ORACLE_POOL_QUEUE_BACKLOG: "Requests are queued waiting for an Oracle connection — the pool is the bottleneck",
};
