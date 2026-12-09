/**
 * @fileoverview Dependencies tab — Oracle connection-pool health (USE method:
 * Utilization, Saturation, Errors). Surfaces snapshot.dependencies.oracle, which
 * the backend collects (fed by the 30 s PoolHealthMonitor poll) but the UI never
 * displayed before. Presentation only — all data arrives via the metrics hook.
 */

import { CircleStackIcon } from "@heroicons/react/24/outline";
import type { ReactNode } from "react";
import { ANIMATE_ENTER_UP, FOCUS_RING, staggerDelay } from "@/assets/styles/pre-set-styles";
import Progress from "@/components/ui/Progress";
import Tooltip from "@/components/ui/Tooltip";
import { PILL_BASE, getLatencyStyle, getPoolUtilStyle } from "@/features/systemadmin/metrics/metricsStyles";
import type { UseMetricsResult } from "@/features/systemadmin/metrics/metrics.hook";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

/**
 * Map a 0–1 utilization ratio to a Progress bar colour variant, aligned with the
 * backend ORACLE_POOL_SATURATION thresholds (warning > 80%, critical > 95%).
 *
 * @param {number} ratio
 * @returns {"success"|"warning"|"danger"}
 */
function utilVariant(ratio: number | null | undefined): "success" | "warning" | "danger" {
    const n = (Number(ratio) || 0) * 100;
    if (n >= 95) return "danger";
    if (n >= 80) return "warning";
    return "success";
}

/** Slice of the metrics hook this tab renders from — passed down by the view, never fetched here. */
type DependenciesTabHook = Pick<UseMetricsResult, "oracleDeps" | "snapshotLoading" | "formatMs" | "formatPct">;

/**
 * @param {{ hook: DependenciesTabHook }} props
 */
export default function DependenciesTab({ hook, text }: { hook: DependenciesTabHook; text: SystemAdminText["logsManagement"]["dependencies"] }) {
    const { oracleDeps, snapshotLoading, formatMs, formatPct } = hook;
    const pools = Object.entries(oracleDeps ?? {});

    if (snapshotLoading && pools.length === 0) {
        return (
            <div className="mt-6 space-y-3">
                <div className="h-28 rounded-surface skeleton" />
                <div className="h-28 rounded-surface skeleton" />
            </div>
        );
    }

    if (pools.length === 0) {
        return (
            <div className="mt-6 py-16 text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-grey-100 dark:bg-white/5 mb-3">
                    <CircleStackIcon className="w-6 h-6 text-grey-400 dark:text-white/40" />
                </div>
                <p className="text-grey-500 dark:text-grey-400 text-sm">{text.noPools}</p>
                <p className="text-grey-400 dark:text-white/35 text-xs mt-1">{text.poolPollDescription}</p>
            </div>
        );
    }

    return (
        <div className="mt-6 space-y-3">
            {pools.map(([name, d], i) => {
                const util = d.poolUtilization; // 0–1 or null until first poll
                const hasPool = typeof util === "number";
                return (
                    <div key={name} className={`p-5 rounded-surface bg-(--bg-surface) dark:bg-(--bg-surface-2) border border-(--color-card-surface-border) dark:border-white/10 shadow-sm ${ANIMATE_ENTER_UP} ${staggerDelay(i)}`}>
                        {/* Header: pool name + utilization pill */}
                        <div className="flex items-center justify-between gap-3 mb-3">
                            <div className="flex items-center gap-2 min-w-0">
                                <CircleStackIcon className="w-4 h-4 text-(--accent-icon) shrink-0" />
                                <h3 className="font-mono text-sm font-semibold text-grey-800 dark:text-white truncate">{name}</h3>
                            </div>
                            {hasPool ? <span className={`${PILL_BASE} ${getPoolUtilStyle(util)}`}>{formatPct(util)} {text.utilized}</span> : <span className="text-xs text-grey-400 dark:text-white/35">{text.awaitingPoll}</span>}
                        </div>

                        {/* Utilization bar. Thin: in-use ÷ open (exact). Thick (countsApproximate):
                            in-use ÷ poolMax — the open count is only an estimate, so it is not shown here. */}
                        {hasPool && (
                            <div className="mb-4">
                                <div className="flex justify-between mb-1 text-[11px] text-grey-500 dark:text-white/45">
                                    <span>{text.connectionsInUse}</span>
                                    {d.countsApproximate === true ? (
                                        <span className="inline-flex items-center gap-1.5">
                                            <span className="font-mono">
                                                {d.connectionsInUse ?? "—"} / {d.poolMax ?? "—"} {text.max}
                                            </span>
                                            <EstimatedHint label={text.estimated} hint={text.estimatedHint} />
                                        </span>
                                    ) : (
                                        <span className="font-mono">
                                            {d.connectionsInUse ?? "—"} / {d.connectionsOpen ?? "—"} {text.open}
                                        </span>
                                    )}
                                </div>
                                <Progress value={(util ?? 0) * 100} variant={utilVariant(util)} size="md" />
                            </div>
                        )}

                        {/* Stat grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                            <Stat label={text.poolMax} value={d.poolMax ?? "—"} />
                            <Stat
                                label={text.capacity}
                                value={
                                    typeof d.capacity !== "number" ? (
                                        "—"
                                    ) : d.countsApproximate === true ? (
                                        // Thick: capacity = max(inUse, poolMin) ÷ poolMax — an estimate, so mark it.
                                        <span className="inline-flex items-center gap-1.5">
                                            <span>{formatPct(d.capacity)}</span>
                                            <span className="text-xs">
                                                <EstimatedHint label={text.estimated} hint={text.estimatedHint} />
                                            </span>
                                        </span>
                                    ) : (
                                        formatPct(d.capacity)
                                    )
                                }
                            />
                            <Stat label={text.queueLength} value={d.queueLength ?? "—"} danger={Number(d.queueLength) > 0} />
                            <Stat label={text.queryErrors} value={d.errorCount ?? 0} danger={Number(d.errorCount) > 0} />
                            <Stat label={text.queries} value={(d.queryCount ?? 0).toLocaleString?.() ?? d.queryCount ?? 0} />
                            <Stat label={text.avgQuery} value={d.queryCount ? formatMs(d.avgMs) : "—"} />
                            <Stat label={text.p95Query} value={d.queryCount ? formatMs(d.p95Ms) : "—"} pill={d.queryCount ? getLatencyStyle(d.p95Ms) : null} />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

// ─── Estimated hint ─────────────────────────────────────────────────────────────

/**
 * "estimated" marker for Thick-mode values. Focusable so keyboard users reach the
 * Tooltip; the Tooltip's aria-describedby is the single channel announcing the hint.
 */
function EstimatedHint({ label, hint }: { label: string; hint: string }) {
    return (
        <Tooltip content={hint} placement="top" wrap>
            <span tabIndex={0} className={`italic font-normal text-grey-400 dark:text-white/35 rounded-micro cursor-help ${FOCUS_RING}`}>
                {label}
            </span>
        </Tooltip>
    );
}

// ─── Local stat cell ────────────────────────────────────────────────────────────

/**
 */
function Stat({ label, value, danger = false, pill = null }: { label: string; value: ReactNode; danger?: boolean; pill?: string | null }) {
    return (
        <div>
            <p className="text-[11px] text-grey-500 dark:text-white/45 uppercase tracking-wide">{label}</p>
            {pill ? <span className={`${PILL_BASE} ${pill} mt-1`}>{value}</span> : <p className={`font-medium mt-1 ${danger ? "text-(--danger-foreground)" : "text-grey-800 dark:text-white"}`}>{value}</p>}
        </div>
    );
}
