/**
 * PurgeReportPanel.tsx — Post-operation per-table results (purge report /
 * restore report).
 *
 * Presentation only. Accepts the raw report object returned by
 * `POST /execute` or `POST /restore` and renders it generically —
 * `mode` selects which field names to read since the two reports have
 * different (but structurally similar) shapes:
 *
 *   purge   → { scopeHash, tables, totalDeleted, perTable: [{table, deletedCount}], durationMs }
 *   restore → { kind, tables, totalInserted, totalResigned,
 *               perTable: [{table, insertedCount, hashesResigned}], durationMs,
 *               archiveMeta, fidelityNotes }
 */

import { CheckCircleIcon, ClockIcon, TableCellsIcon } from "@heroicons/react/24/outline";
import { ANIMATE_BOUNCE_IN, ANIMATE_FADE_IN_UP } from "@/assets/styles/pre-set-styles";
import Badge from "@/components/ui/Badge";
import type { ReactNode } from "react";
import type { IconComponent } from "@/components/ui/types";
import { Table } from "@/components/ui/Table";
import type { TableColumn } from "@/components/ui/Table";
import type { PurgeReport } from "@/features/systemadmin/datapurge/datapurge.api";
import { Tooltip } from "@/components/ui/Tooltip";
import { formatText } from "@/i18n/format";
import { formatCompactNumber, formatNumber } from "@/utils/formatters";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

/**
 * Abbreviated count with the exact figure on hover. Used for every row total on
 * this screen — a fixed-width stat tile or a pill cannot hold "1,284,301".
 */
const CompactCount = ({ value, suffix = "" }: { value: number | undefined; suffix?: string }) => (
    <Tooltip content={`${formatNumber(value)}${suffix ? ` ${suffix}` : ""}`} placement="top">
        <span className="tabular-nums cursor-default">{formatCompactNumber(value)}</span>
    </Tooltip>
);

export interface PurgeReportPanelProps {
    mode: "purge" | "restore";
    /** The raw response `data` from `/execute` or `/restore`. */
    report: PurgeReport | null | undefined;
    text: SystemAdminText["dataPurge"]["components"]["report"];
}

/** One rendered result row (`id` = table name, required by `Table`). */
interface ReportRow {
    id: string;
    table: string;
    count: number | undefined;
    hashesResigned: number | undefined;
}

export function PurgeReportPanel({ mode, report, text }: PurgeReportPanelProps) {
    if (!report) return null;

    const isRestore = mode === "restore";
    const totalRows = isRestore ? report.totalInserted : report.totalDeleted;
    const totalLabel = isRestore ? text.rowsInserted : text.rowsDeleted;
    const perTable = report.perTable ?? [];

    const rows: ReportRow[] = perTable.map((r) => ({
        id: r.table,
        table: r.table,
        count: isRestore ? r.insertedCount : r.deletedCount,
        hashesResigned: r.hashesResigned,
    }));

    const columns: TableColumn<ReportRow>[] = [
        { key: "table", label: text.table, render: (row) => <span className="font-mono text-xs">{row.table}</span> },
        { key: "count", label: isRestore ? text.rowsInsertedColumn : text.rowsDeletedColumn, render: (row) => <CompactCount value={row.count} suffix={text.rowsSuffix} /> },
        ...(isRestore
            ? [
                  {
                      key: "hashesResigned",
                      label: text.hashesResigned,
                      render: (row: ReportRow) =>
                          (row.hashesResigned ?? 0) > 0 ? (
                              <Badge variant="purple" size="sm" pill>
                                  <CompactCount value={row.hashesResigned} suffix={text.signaturesResignedSuffix} />
                              </Badge>
                          ) : (
                              <span className="text-grey-400">—</span>
                          ),
                  },
              ]
            : []),
    ];

    return (
        <div className={`space-y-4 ${ANIMATE_FADE_IN_UP}`}>
            <div className={`flex flex-col items-center justify-center gap-3 py-6 ${ANIMATE_BOUNCE_IN}`}>
                <CheckCircleIcon className="w-14 h-14 text-(--success-icon)" />
                <p className="text-sm font-aumovio-bold text-black/85 dark:text-white/85">{isRestore ? text.restoreCompleted : text.purgeCompleted}</p>
                <p className="text-xs text-black/40 dark:text-white/40 text-center max-w-md">{isRestore ? text.restoreAuditEntry : text.purgeAuditEntry}</p>
            </div>

            {/* Stat strip */}
            <div className="grid grid-cols-3 gap-3">
                <StatTile icon={TableCellsIcon} label={text.tablesAffected} value={formatNumber(report.tables?.length ?? perTable.length)} />
                <StatTile icon={CheckCircleIcon} label={totalLabel} value={<CompactCount value={totalRows ?? 0} suffix="rows" />} />
                <StatTile icon={ClockIcon} label={text.duration} value={`${formatNumber(report.durationMs ?? 0)} ms`} />
            </div>

            {isRestore && (report.totalResigned ?? 0) > 0 && (
                <p className="text-xs text-black/50 dark:text-white/50 text-center">
                    {formatText(report.totalResigned === 1 ? text.resignedSummaryOne : text.resignedSummaryMany, { count: formatNumber(report.totalResigned) })}
                </p>
            )}

            {/* Per-table results */}
            <Table columns={columns} data={rows} emptyText={text.noTablesAffected} striped compact />

            {(report.scopeHash || report.archiveMeta?.scopeHash) && <p className="text-[10px] font-mono text-black/30 dark:text-white/30 text-center break-all">{text.scopeHash} {report.scopeHash ?? report.archiveMeta?.scopeHash}</p>}
        </div>
    );
}

function StatTile({ icon: Icon, label, value }: { icon: IconComponent; label: string; value: ReactNode }) {
    return (
        <div className="flex flex-col items-center gap-1 p-3 rounded-surface bg-grey-50 dark:bg-(--bg-surface-3) border border-(--color-card-surface-border)">
            <Icon className="w-4 h-4 text-(--accent-icon)" />
            <span className="text-base font-aumovio-bold text-black/85 dark:text-white/85">{value}</span>
            <span className="text-[10px] uppercase tracking-wide text-grey-400">{label}</span>
        </div>
    );
}

export default PurgeReportPanel;
