/**
 * @fileoverview Frontend Vitals tab — Core Web Vitals + client-side JS errors.
 * The backend collects these via POST /api/v1/metrics/frontend but the UI never
 * displayed them. Layout: per-metric summary cards (avg + rating distribution) on
 * top, an expandable raw-event table, then a recent client-error list.
 * Presentation only — data arrives via the metrics hook.
 */

import { ChevronDownIcon, ChevronUpIcon, SignalIcon } from "@heroicons/react/24/outline";
import { useMemo, useState } from "react";
import { ANIMATE_ENTER_UP, staggerDelay } from "@/assets/styles/pre-set-styles";
import { PILL_BASE } from "@/features/systemadmin/metrics/metricsStyles";
import Button from "@/components/ui/Button";
import Pagination from "@/components/ui/Pagination";
import Table, { type TableColumn } from "@/components/ui/Table";
import { usePagination } from "@/hooks/usePagination";
import { buildPageSizeOptions, DEFAULT_PAGE_SIZE } from "@/utils/pagination";
import type { UseMetricsResult } from "@/features/systemadmin/metrics/metrics.hook";
import type { FrontendVital } from "@/features/systemadmin/metrics/metrics.api";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

/** Rating → display metadata (semantic colours — not the accent family). */
const RATING_STYLES: Record<string, { pill: string; text: string }> = {
    good: { pill: "bg-success-400/15 text-(--success-foreground-400)", text: "text-(--success-foreground)" },
    "needs-improvement": { pill: "bg-warn-400/20 text-(--warn-foreground-400)", text: "text-(--warn-foreground)" },
    poor: { pill: "bg-danger-400/15 text-(--danger-foreground-400)", text: "text-(--danger-foreground)" },
};

function ratingMeta(r: string | null | undefined, text: SystemAdminText["logsManagement"]["frontendVitals"]): { label: string; pill: string; text: string } {
    const labels: Record<string, string> = {
        good: text.ratings.good,
        "needs-improvement": text.ratings.needsImprovement,
        poor: text.ratings.poor,
    };
    const style = RATING_STYLES[r ?? ""];
    return { label: labels[r ?? ""] ?? r ?? "—", pill: style?.pill ?? "bg-grey-100/15 text-grey-500", text: style?.text ?? "text-grey-500 dark:text-white/50" };
}

/**
 * Format a vital value: CLS is unitless (3 dp), everything else is milliseconds.
 * @param {string} name
 * @param {number} value
 * @returns {string}
 */
function fmtVital(name: string, value: number | null | undefined): string {
    if (value == null || Number.isNaN(value)) return "—";
    if (name === "CLS") return String(Math.round(value * 1000) / 1000);
    return `${Math.round(value)}ms`;
}

/**
 * @param {{ hook: import('@/features/systemadmin/metrics/metrics.hook').MetricsHook }} props
 */
export default function FrontendVitalsTab({ hook, text }: { hook: UseMetricsResult; text: SystemAdminText["logsManagement"]["frontendVitals"] }) {
    const { vitalsSummary = [], frontendErrors = [], snapshot } = hook;
    // Memoised so a nullish snapshot.frontendVitals does not mint a fresh []
    // reference every render (which would defeat the reversedVitals useMemo below).
    const rawVitals = useMemo(() => snapshot?.frontendVitals ?? [], [snapshot]);
    const [showRaw, setShowRaw] = useState(false);

    // Reverse FIRST (newest first), then paginate the reversed array — page 1
    // must show the newest events, not the oldest ones from the front of the
    // raw (chronological) array.
    const reversedVitals = useMemo(() => rawVitals.slice().reverse(), [rawVitals]);
    const rawPagination = usePagination({ items: reversedVitals, defaultPageSize: DEFAULT_PAGE_SIZE });
    const rawPageSizeOptions = useMemo(() => buildPageSizeOptions(reversedVitals.length), [reversedVitals.length]);

    const nothingYet = vitalsSummary.length === 0 && rawVitals.length === 0 && frontendErrors.length === 0;

    if (nothingYet) {
        return (
            <div className="mt-6 py-16 text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-grey-100 dark:bg-white/5 mb-3">
                    <SignalIcon className="w-6 h-6 text-grey-400 dark:text-white/40" />
                </div>
                <p className="text-grey-500 dark:text-grey-400 text-sm">{text.noTelemetry}</p>
                <p className="text-grey-400 dark:text-white/35 text-xs mt-1">{text.telemetryHelp}</p>
            </div>
        );
    }

    const rawColumns: TableColumn<FrontendVital & { id: number }>[] = [
        { key: "name", label: text.columns.metric, render: (r) => <span className="font-mono text-xs text-grey-700 dark:text-grey-200">{r.name}</span> },
        { key: "value", label: text.columns.value, render: (r) => <span className="text-sm text-grey-700 dark:text-grey-200">{fmtVital(r.name, r.value)}</span> },
        { key: "rating", label: text.columns.rating, render: (r) => <span className={`${PILL_BASE} ${ratingMeta(r.rating, text).pill}`}>{ratingMeta(r.rating, text).label}</span> },
        { key: "page", label: text.columns.page, render: (r) => <span className="font-mono text-xs text-grey-500 dark:text-grey-400 truncate">{r.context?.page ?? "—"}</span> },
        { key: "ts", label: text.columns.time, render: (r) => <span className="text-xs text-grey-500 dark:text-grey-400">{r.ts ? new Date(r.ts).toLocaleTimeString() : "—"}</span> },
    ];

    return (
        <div className="mt-6 space-y-6">
            {/* ── Summary cards ─────────────────────────────────────────────── */}
            {vitalsSummary.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {vitalsSummary.map((m, i) => {
                        const meta = ratingMeta(m.rating, text);
                        return (
                            <div key={m.name} className={`rounded-surface p-4 bg-(--bg-surface) dark:bg-(--bg-surface-2) border border-(--color-card-surface-border) dark:border-white/10 shadow-sm ${ANIMATE_ENTER_UP} ${staggerDelay(i)}`}>
                                <div className="flex items-center justify-between mb-1">
                                    <p className="text-[11px] text-grey-400 dark:text-white/40 font-aumovio">{m.name}</p>
                                    <span className={`${PILL_BASE} ${meta.pill}`}>{meta.label}</span>
                                </div>
                                <p className={`text-[19px] font-aumovio-bold leading-tight ${meta.text}`}>{fmtVital(m.name, m.avg)}</p>
                                <p className="text-[11px] text-grey-400 dark:text-white/40 mt-1">
                                    {text.avgOver.replace("{count}", String(m.count))}
                                </p>
                                <div className="flex items-center gap-2 mt-2 text-[11px]">
                                    <span className="text-(--success-foreground)">{m.good} {text.goodCount}</span>
                                    <span className="text-(--warn-foreground)">{m.needsImprovement} {text.needsImprovementShort}</span>
                                    <span className="text-(--danger-foreground)">{m.poor} {text.poorCount}</span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <p className="text-sm text-grey-500 dark:text-grey-400">{text.noVitals}</p>
            )}

            {/* ── Expandable raw events ─────────────────────────────────────── */}
            {rawVitals.length > 0 && (
                <div>
                    <Button variant="ghost" size="sm" onClick={() => setShowRaw((v) => !v)}>
                        {showRaw ? <ChevronUpIcon className="w-4 h-4" /> : <ChevronDownIcon className="w-4 h-4" />}
                        {showRaw ? text.hideRaw : text.showRaw} {text.rawEvents.replace("{count}", String(rawVitals.length))}
                    </Button>
                    {showRaw && (
                        <div className="mt-3 space-y-3">
                            <Table columns={rawColumns} data={rawPagination.paginatedItems.map((v, i) => ({ ...v, id: i }))} stickyHeader striped compact scrollResetKey={`${rawPagination.page}:${rawPagination.pageSize}`} />
                            <div className="flex justify-end">
                                <Pagination page={rawPagination.page} totalPages={rawPagination.totalPages} onChange={rawPagination.goToPage} pageSize={rawPagination.pageSize} pageSizeOptions={rawPageSizeOptions} onPageSizeChange={rawPagination.setPageSize} />
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ── Client errors ─────────────────────────────────────────────── */}
            <div>
                <h3 className="text-sm font-semibold text-grey-700 dark:text-grey-300 mb-3">{text.clientErrors} {frontendErrors.length > 0 && <span className="text-(--danger-foreground)">({frontendErrors.length})</span>}</h3>
                {frontendErrors.length === 0 ? (
                    <p className="text-sm text-grey-400 dark:text-white/35">{text.noClientErrors}</p>
                ) : (
                    <div className="space-y-2">
                        {frontendErrors
                            .slice()
                            .reverse()
                            .map((e, i) => (
                                <details key={i} className={`group rounded-surface bg-danger-400/5 border border-danger-400/30 p-4 ${ANIMATE_ENTER_UP} ${staggerDelay(Math.min(i, 6))}`}>
                                    <summary className="flex items-center justify-between gap-3 cursor-pointer list-none">
                                        <span className="text-sm text-(--danger-foreground) font-medium truncate">{e.message || text.unknownError}</span>
                                        <span className="text-[11px] text-grey-500 dark:text-grey-400 shrink-0 font-mono">
                                            {e.context?.page ?? ""} · {e.ts ? new Date(e.ts).toLocaleTimeString() : ""}
                                        </span>
                                    </summary>
                                    {e.stack && <pre className="mt-2 text-[11px] text-grey-600 dark:text-grey-400 whitespace-pre-wrap break-words font-mono max-h-48 overflow-auto">{e.stack}</pre>}
                                </details>
                            ))}
                    </div>
                )}
            </div>
        </div>
    );
}
