/**
 * @fileoverview Metrics page tab — "show me the numbers". Consolidates the live
 * in-process metrics into one place with a single level of sub-tabs:
 *   RED · System · Dependencies · Frontend Vitals · Alerts
 * This replaces the previous nested-tabs-inside-a-section layout.
 */

import { Tabs } from "@/components/ui/Tabs";
import AlertsTab from "@/features/systemadmin/metrics/components/AlertsTab";
import RedMetricsTab from "@/features/systemadmin/metrics/components/RedMetricsTab";
import SystemTab from "@/features/systemadmin/metrics/components/SystemTab";
import DependenciesTab from "@/features/systemadmin/logsmanagement/components/DependenciesTab";
import FrontendVitalsTab from "@/features/systemadmin/logsmanagement/components/FrontendVitalsTab";
import type { UseMetricsResult } from "@/features/systemadmin/metrics/metrics.hook";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

/**
 */
export default function MetricsPageTab({ hook, onViewLogs, text, logsText }: { hook: UseMetricsResult; onViewLogs?: (route: string) => void; text: SystemAdminText["logsManagement"]["metrics"]["ui"]; logsText: SystemAdminText["logsManagement"] }) {
    const alertCount = hook.alerts?.length ?? 0;

    const tabs = [
        { id: "red", label: text.alerts.redMetricsTab, content: <RedMetricsTab hook={hook} text={text.redMetrics} /> },
        { id: "system", label: text.system.system, content: <SystemTab hook={hook} text={text.system} /> },
        { id: "dependencies", label: text.alerts.dependenciesTab, content: <DependenciesTab hook={hook} text={logsText.dependencies} /> },
        { id: "vitals", label: text.alerts.frontendVitalsTab, content: <FrontendVitalsTab hook={hook} text={logsText.frontendVitals} /> },
        { id: "alerts", label: alertCount > 0 ? `${text.alerts.alertsTab} (${alertCount})` : text.alerts.alertsTab, content: <AlertsTab hook={hook} onViewLogs={onViewLogs} text={text} /> },
    ];

    return <Tabs tabs={tabs} variant="pill" size="sm" defaultTab="red" />;
}
