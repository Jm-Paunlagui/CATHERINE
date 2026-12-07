/**
 * @fileoverview Alert History sub-tab (Active | History toggle inside the
 * Alerts area) — offset-paginated read of GET metrics/alerts/history
 * (Phase 3, SERVER_ALERT_LOG). Filters: severity, rule (text), from/to date.
 * Each row expands to show the parsed DETAILS cause payload. Presentation
 * only — all state/fetching lives in metrics.hook.ts.
 */

import type { AlertHistoryRow } from "@/features/systemadmin/metrics/metrics.api";
import type { UseMetricsResult } from "@/features/systemadmin/metrics/metrics.hook";
import { format, parseISO } from "date-fns";
import { useMemo, useState } from "react";
import { SearchInput } from "@/components/forms/SearchInput";
import { Select } from "@/components/forms/Select";
import Alert from "@/components/ui/Alert";
import { Datepicker } from "@/components/ui/Datepicker";
import Pagination from "@/components/ui/Pagination";
import { Table, type TableColumn } from "@/components/ui/Table";
import { buildPageSizeOptions } from "@/utils/pagination";
import { PILL_BASE, getAlertSeverityStyle } from "@/features/systemadmin/metrics/metricsStyles";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

/** Server-side clamp — ServerAlertLogModel.findPage's MAX_PAGE_LIMIT. */
const ALERT_HISTORY_MAX_PAGE_SIZE = 200;

const EMAIL_STATUS_STYLE: Record<string, string> = {
    SENT: "bg-success-400/15 text-(--success-foreground-400)",
    FAILED: "bg-danger-400/15 text-(--danger-foreground-400)",
    SKIPPED: "bg-warn-400/20 text-(--warn-foreground-400)",
    DISABLED: "bg-grey-100/20 text-grey-400",
};

/**
 * @param {{ hook: UseMetricsResult }} props
 */
export default function AlertHistoryTab({ hook, text }: { hook: UseMetricsResult; text: SystemAdminText["logsManagement"]["metrics"]["ui"]["alertHistory"] }) {
    const [expandedId, setExpandedId] = useState<AlertHistoryRow["ID"] | null>(null);
    const severityOptions = [
        { value: "", label: text.allSeverities },
        { value: "WARNING", label: text.warning },
        { value: "CRITICAL", label: text.critical },
        { value: "RESOLVED", label: text.resolved },
    ];
    const transitionLabels = text.transitions;

    const rows = hook.alertHistoryData?.data?.rows ?? [];
    const total = hook.alertHistoryData?.data?.total ?? 0;
    const limit = hook.alertHistoryData?.data?.limit ?? hook.historyLimit;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    // Server clamps limit at 200 (ServerAlertLogModel.findPage) — filter the
    // adaptive option list down to that ceiling and keep the current value
    // (default 25) present even if it fell outside the generated tiers.
    const pageSizeOptions = useMemo(() => {
        const opts = buildPageSizeOptions(total).filter((n) => n <= ALERT_HISTORY_MAX_PAGE_SIZE);
        return [...new Set([...opts, hook.historyLimit])].sort((a, b) => a - b);
    }, [total, hook.historyLimit]);

    const columns: TableColumn<AlertHistoryRow & { id: AlertHistoryRow["ID"] }>[] = [
        { key: "CREATED_AT", label: text.created, render: (row) => <span className="text-xs font-mono">{row.CREATED_AT ? new Date(row.CREATED_AT).toLocaleString() : "—"}</span> },
        { key: "SEVERITY", label: text.severity, render: (row) => <span className={`${PILL_BASE} ${getAlertSeverityStyle(row.SEVERITY)}`}>{row.SEVERITY}</span> },
        {
            key: "RULE",
            label: text.rule,
            render: (row) => (
                <button type="button" onClick={() => setExpandedId((cur) => (cur === row.id ? null : row.id))} className="font-mono text-xs text-left hover:text-(--accent-foreground) transition-colors" title={expandedId === row.id ? text.clickCollapse : text.clickExpand}>
                    {row.RULE}
                </button>
            ),
        },
        { key: "TRANSITION", label: text.transition, render: (row) => <span className="text-xs">{transitionLabels[row.TRANSITION as keyof typeof transitionLabels] ?? row.TRANSITION}</span> },
        { key: "CHANNEL", label: text.channel, render: (row) => <span className="font-mono text-xs text-grey-500 dark:text-white/50">{row.CHANNEL}</span> },
        { key: "EMAIL_STATUS", label: text.email, render: (row) => <span className={`inline-flex items-center text-xs font-semibold px-2 py-1 rounded-full border border-current/20 ${EMAIL_STATUS_STYLE[row.EMAIL_STATUS] ?? "bg-grey-100/20 text-grey-400"}`}>{row.EMAIL_STATUS}</span> },
        { key: "VALUE_NUM", label: text.value, render: (row) => <span className="text-xs">{row.VALUE_NUM ?? "—"}</span> },
    ];

    return (
        <div className="mt-6 space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap gap-3 items-end">
                <Select label={text.severity} options={severityOptions} value={hook.historyFilters.severity} onChange={(v) => hook.handleHistoryFilterChange("severity", v)} className="w-44" />
                <div className="flex flex-col gap-1">
                    <p className="text-xs font-medium text-grey-500 dark:text-white/50">{text.from}</p>
                    <Datepicker value={hook.historyFilters.from ? parseISO(hook.historyFilters.from) : null} onChange={(v) => hook.handleHistoryFilterChange("from", v ? format(v, "yyyy-MM-dd") : "")} />
                </div>
                <div className="flex flex-col gap-1">
                    <p className="text-xs font-medium text-grey-500 dark:text-white/50">{text.to}</p>
                    <Datepicker value={hook.historyFilters.to ? parseISO(hook.historyFilters.to) : null} onChange={(v) => hook.handleHistoryFilterChange("to", v ? format(v, "yyyy-MM-dd") : "")} />
                </div>
                <div className="flex-1 min-w-55">
                    <SearchInput placeholder={text.rulePlaceholder} value={hook.historyFilters.rule} onChange={(v) => hook.handleHistoryFilterChange("rule", v)} debounce={400} />
                </div>
            </div>

            {hook.alertHistoryLoading ? (
                <div className="space-y-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="h-12 rounded-control skeleton" />
                    ))}
                </div>
            ) : hook.alertHistoryError ? (
                <Alert variant="danger" title={text.loadFailed}>
                    {hook.alertHistoryErrorMessage}
                </Alert>
            ) : (
                <Table
                    columns={columns}
                    data={rows.map((r) => ({ ...r, id: r.ID }))}
                    stickyHeader
                    striped
                    compact
                    expandRow={(row) => {
                        if (expandedId !== row.id) return null;
                        return (
                            <tr>
                                <td colSpan={columns.length} className="p-4 bg-grey-50 dark:bg-white/5">
                                    {row.DESCRIPTION && <p className="text-xs text-black/70 dark:text-white/70 mb-2">{row.DESCRIPTION}</p>}
                                    <pre className="text-xs font-mono whitespace-pre-wrap break-all text-grey-500 dark:text-white/50 bg-grey-100 dark:bg-white/5 rounded-control p-2">{row.DETAILS ? JSON.stringify(row.DETAILS, null, 2) : text.noDetails}</pre>
                                    {row.EMAIL_ERROR && <p className="text-xs text-(--danger-foreground) mt-2">{row.EMAIL_ERROR}</p>}
                                </td>
                            </tr>
                        );
                    }}
                />
            )}

            {!hook.alertHistoryLoading && !hook.alertHistoryError && rows.length > 0 && (
                <div className="flex justify-end">
                    <Pagination page={hook.historyPage} totalPages={totalPages} onChange={hook.setHistoryPage} pageSize={hook.historyLimit} pageSizeOptions={pageSizeOptions} onPageSizeChange={hook.setHistoryLimit} />
                </div>
            )}
        </div>
    );
}
