import { faArrowRightArrowLeft, faBug, faCircleCheck, faCircleXmark, faServer, faShield, faStopwatch, faTriangleExclamation, faUsers } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { ANIMATE_ENTER_UP, HOVER_LIFT, staggerDelay, TRANSITION_SPRING } from "@/assets/styles/pre-set-styles";
import Alert from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";
import type { UseLogsManagementResult } from "@/features/systemadmin/logsmanagement/logmanagement.hook";
import type { AuditStats } from "@/features/systemadmin/logsmanagement/logsmanagement.api";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

// ─── Design token colour map ─────────────────────────────────────────────────

type ColorKey = "orange" | "purple" | "green" | "blue" | "amber" | "red";

const COLOR: Record<ColorKey, { icon: string; badge: string; value: string }> = {
    orange: {
        icon: "text-(--accent-icon)",
        badge: "bg-orange-400/10 border-orange-400/20 dark:bg-orange-400/5 dark:border-orange-400/15",
        value: "text-(--accent-foreground)",
    },
    purple: {
        icon: "text-(--secondary-foreground)",
        badge: "bg-purple-400/10 border-purple-400/20 dark:bg-purple-400/5 dark:border-purple-400/15",
        value: "text-(--secondary-foreground)",
    },
    green: {
        icon: "text-(--success-icon)",
        badge: "bg-success-400/10 border-success-400/20 dark:bg-success-400/5 dark:border-success-400/15",
        value: "text-(--success-foreground)",
    },
    blue: {
        icon: "text-(--blue-foreground)",
        badge: "bg-blue-400/10 border-blue-400/20 dark:bg-blue-400/5 dark:border-blue-400/15",
        value: "text-(--blue-foreground)",
    },
    amber: {
        icon: "text-(--warn-icon)",
        badge: "bg-warn-400/10 border-warn-400/20 dark:bg-warn-400/5 dark:border-warn-400/15",
        value: "text-(--warn-foreground)",
    },
    red: {
        icon: "text-(--danger-icon)",
        badge: "bg-danger-400/10 border-danger-400/20 dark:bg-danger-400/5 dark:border-danger-400/15",
        value: "text-(--danger-foreground)",
    },
};

// ─── Primary stat definitions ─────────────────────────────────────────────────

const PRIMARY_STATS: { key: keyof AuditStats; labelKey: keyof SystemAdminText["logsManagement"]["auditStats"]["primary"]; icon: IconDefinition; colorKey: ColorKey }[] = [
    { key: "total", labelKey: "total", icon: faServer, colorKey: "orange" },
    { key: "success", labelKey: "success", icon: faCircleCheck, colorKey: "green" },
    { key: "redirect", labelKey: "redirect", icon: faArrowRightArrowLeft, colorKey: "blue" },
    { key: "clientError", labelKey: "clientError", icon: faTriangleExclamation, colorKey: "amber" },
    { key: "serverError", labelKey: "serverError", icon: faCircleXmark, colorKey: "red" },
];

// ─── Supplemental stat definitions ───────────────────────────────────────────

const SUPPLEMENTAL_STATS: { key: keyof AuditStats; labelKey: keyof SystemAdminText["logsManagement"]["auditStats"]["supplemental"]; icon: IconDefinition; colorKey: ColorKey; format: (v: number | string) => number | string }[] = [
    { key: "uniqueUsers", labelKey: "uniqueUsers", icon: faUsers, colorKey: "purple", format: (v) => v },
    { key: "avgResponseTime", labelKey: "avgResponseTime", icon: faStopwatch, colorKey: "blue", format: (v) => `${v} ms` },
    { key: "successRate", labelKey: "availability", icon: faShield, colorKey: "green", format: (v) => `${v}%` },
    { key: "clientErrorRate", labelKey: "clientErrorRate", icon: faTriangleExclamation, colorKey: "amber", format: (v) => `${v}%` },
    { key: "serverErrorRate", labelKey: "serverErrorRate", icon: faBug, colorKey: "red", format: (v) => `${v}%` },
];

// Keys that represent a percentage ratio — default to "0.0" instead of 0 when absent.
const RATE_KEYS: (keyof AuditStats)[] = ["successRate", "clientErrorRate", "serverErrorRate"];

// ─── Sub-components ───────────────────────────────────────────────────────────

/**
 * Single audit metric card — the shared MetricCard layout.
 *
 * @param props.icon       - FontAwesome icon definition
 * @param props.label      - Card label text
 * @param props.value      - Formatted value
 * @param props.colorKey   - Key into the COLOR map
 * @param props.staggerIdx - Index for stagger animation delay
 * @param props.loading    - When true renders a skeleton
 */
function AuditMetricCard({ icon, label, value, colorKey, staggerIdx, loading }: { icon: IconDefinition; label: string; value: string | number; colorKey: ColorKey; staggerIdx: number; loading: boolean }) {
    const c = COLOR[colorKey] ?? COLOR.orange;

    return (
        <div className={`rounded-surface p-4 bg-(--bg-surface) dark:bg-(--bg-surface-2) border border-(--color-card-surface-border) dark:border-white/10 shadow-sm flex items-start gap-3 ${ANIMATE_ENTER_UP} ${staggerDelay(staggerIdx)} ${TRANSITION_SPRING} ${HOVER_LIFT}`}>
            <div className={`w-9 h-9 rounded-control flex items-center justify-center shrink-0 border ${c.badge}`}>
                <FontAwesomeIcon icon={icon} className={`text-sm ${c.icon}`} />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-[11px] text-grey-400 dark:text-white/40 font-aumovio mb-0.5 truncate">{label}</p>
                {loading ? <Skeleton variant="text" lines={1} /> : <p className={`text-[19px] font-aumovio-bold leading-tight ${c.value}`}>{value}</p>}
            </div>
        </div>
    );
}

// ─── Main export ──────────────────────────────────────────────────────────────

/**
 * Renders the audit statistics summary row with primary and supplemental metric cards.
 *
 */
export default function AuditStatsRow({ hook, text }: { hook: UseLogsManagementResult; text: SystemAdminText["logsManagement"]["auditStats"] }) {
    const { statsData, statsLoading, statsError, statsErrorMessage } = hook;
    const stats: AuditStats = statsData?.data ?? {};

    return (
        <div className="space-y-3">
            {/* a stats fetch failure previously fell through
                to every card's zero/default fallback — indistinguishable from
                a genuinely quiet audit window. */}
            {statsError && !statsLoading && (
                <Alert variant="danger" title={text.loadFailed}>
                    {statsErrorMessage}
                </Alert>
            )}

            {/* Primary stat cards — 5 across */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                {PRIMARY_STATS.map((stat, i) => (
                    <AuditMetricCard key={stat.key} icon={stat.icon} label={text.primary[stat.labelKey]} value={String(stats[stat.key] ?? 0)} colorKey={stat.colorKey} staggerIdx={i} loading={statsLoading} />
                ))}
            </div>

            {/* Supplemental stat cards — 5 across (mirrors the primary row) */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                {SUPPLEMENTAL_STATS.map((stat, i) => {
                    const raw = stats[stat.key] ?? (RATE_KEYS.includes(stat.key) ? "0.0" : 0);
                    return <AuditMetricCard key={stat.key} icon={stat.icon} label={text.supplemental[stat.labelKey]} value={stat.format(raw)} colorKey={stat.colorKey} staggerIdx={PRIMARY_STATS.length + i} loading={statsLoading} />;
                })}
            </div>
        </div>
    );
}
