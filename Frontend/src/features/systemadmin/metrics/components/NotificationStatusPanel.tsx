/**
 * @fileoverview Notification status panel — top of the Alerts area.
 * Shows whether server email notifications are enabled, masked recipients
 * per channel, SMTP dependency health, a recent-sends mini-list, and (for
 * SUPER_ADMIN only) a test-send control. Presentation only — all data and
 * mutations live in metrics.hook.ts.
 */

import type { UseMetricsResult } from "@/features/systemadmin/metrics/metrics.hook";
import { ANIMATE_ENTER_UP, ANIM_DELAY_0 } from "@/assets/styles/pre-set-styles";
import { Select } from "@/components/forms/Select";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Skeleton from "@/components/ui/Skeleton";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

const CHANNEL_LABEL_KEYS = {
    "server-critical-notification": "critical",
    "server-dependencies-notification": "dependencies",
    "server-red-metrics-notification": "redMetrics",
    "server-system-notification": "system",
} as const;

function smtpStatusVariant(status: string | undefined): "green" | "warning" | "red" | "grey" {
    switch (status) {
        case "up":
            return "green";
        case "degraded":
            return "warning";
        case "down":
            return "red";
        default:
            return "grey";
    }
}

/**
 * @param {{ hook: UseMetricsResult }} props
 */
export default function NotificationStatusPanel({ hook, text }: { hook: UseMetricsResult; text: SystemAdminText["logsManagement"]["metrics"]["ui"]["notifications"] }) {
    const status = hook.notificationStatus;
    const smtp = hook.snapshot?.dependencies?.smtp;
    const channelLabels = Object.fromEntries(Object.entries(CHANNEL_LABEL_KEYS).map(([key, labelKey]) => [key, text.channels[labelKey]]));
    const channelOptions = Object.entries(channelLabels).map(([value, label]) => ({ value, label }));

    if (hook.notificationStatusLoading) {
        // Mirror the loaded card: a title row followed by the 4-across grid of
        // recipient cards that dominates the real panel.
        return (
            <Card className="bg-(--bg-surface) dark:bg-(--bg-surface-2) p-4 space-y-3">
                <Skeleton className="h-5 w-40" />
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton key={i} className="h-16 w-full" />
                    ))}
                </div>
            </Card>
        );
    }

    if (hook.notificationStatusError) {
        return (
            <Card className="bg-(--bg-surface) dark:bg-(--bg-surface-2) p-4">
                <p className="text-sm text-(--danger-foreground)">{hook.notificationStatusErrorMessage}</p>
            </Card>
        );
    }

    if (!status) return null;

    return (
        <Card className={`bg-(--bg-surface) dark:bg-(--bg-surface-2) p-4 space-y-4 ${ANIMATE_ENTER_UP} ${ANIM_DELAY_0} overflow-visible`}>
            <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                <div className="flex items-center gap-2">
                    <h3 className="text-md font-aumovio-bold text-black/80 dark:text-white/80">{text.heading}</h3>
                    <Badge variant={status.enabled ? "green" : "grey"} size="sm">
                        {status.enabled ? text.enabled : text.disabled}
                    </Badge>
                    {smtp && (
                        <Badge variant={smtpStatusVariant(smtp.status)} size="sm">
                            SMTP {smtp.status ?? text.unknownStatus}
                        </Badge>
                    )}
                </div>

                {/* Test-send control — SUPER_ADMIN only */}
                {hook.isSuperAdmin && (
                    <div className="flex items-end gap-2">
                        <Select label={text.channel} options={channelOptions} value={hook.testSendChannel} onChange={hook.setTestSendChannel} placeholder={text.chooseChannel} className="w-44" />
                        <Button variant="outline" size="md" loading={hook.testSendLoading} disabled={!hook.testSendChannel} onClick={hook.sendTestNotification}>
                            {text.sendTest}
                        </Button>
                    </div>
                )}
            </div>

            {/* Per-channel masked recipients */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {Object.entries(status.recipients ?? {}).map(([channel, emails]) => (
                    <div key={channel} className="rounded-control border border-(--color-card-surface-border) dark:border-white/10 p-3">
                        <p className="text-xs font-aumovio-bold text-grey-500 dark:text-white/50">{channelLabels[channel] ?? channel}</p>
                        <p className="text-xs font-mono text-black/70 dark:text-white/70 mt-1 break-all">{emails.length > 0 ? emails.join(", ") : text.noRecipients}</p>
                    </div>
                ))}
            </div>

            {/* Recent sends mini-list */}
            {status.recentSends && status.recentSends.length > 0 && (
                <div>
                    <p className="text-xs font-aumovio-bold text-grey-500 dark:text-white/50 mb-1.5 uppercase tracking-wide">{text.recentSends}</p>
                    <ul className="space-y-1">
                        {status.recentSends.slice(0, 5).map((s, i) => (
                            <li key={s.notificationId ?? i} className="flex items-center gap-2 text-xs">
                                <span className={s.sent ? "text-(--success-foreground)" : "text-(--danger-foreground)"}>{s.sent ? text.sent : text.failed}</span>
                                <span className="font-mono text-grey-500 dark:text-white/50">{channelLabels[s.channel] ?? s.channel}</span>
                                <span className="text-black/70 dark:text-white/70 truncate">{s.headline}</span>
                                {s.at && <span className="ml-auto text-grey-400 dark:text-white/40">{new Date(s.at).toLocaleString()}</span>}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </Card>
    );
}
