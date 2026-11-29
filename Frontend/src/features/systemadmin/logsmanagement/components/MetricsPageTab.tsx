// @ts-nocheck — TS-MIGRATION: legacy file, not yet strictly typed. Remove this line when typed (docs/ts-migration.md).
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

/**
 * @param {{ hook: import('@/features/systemadmin/metrics/metrics.hook').MetricsHook, onViewLogs?: (route: string) => void }} props
 */
export default function MetricsPageTab({ hook, onViewLogs }) {
    const alertCount = hook.alerts?.length ?? 0;

    const tabs = [
        { id: "red", label: "RED Metrics", content: <RedMetricsTab hook={hook} /> },
        { id: "system", label: "System", content: <SystemTab hook={hook} /> },
        { id: "dependencies", label: "Dependencies", content: <DependenciesTab hook={hook} /> },
        { id: "vitals", label: "Frontend Vitals", content: <FrontendVitalsTab hook={hook} /> },
        { id: "alerts", label: alertCount > 0 ? `Alerts (${alertCount})` : "Alerts", content: <AlertsTab hook={hook} onViewLogs={onViewLogs} /> },
    ];

    return <Tabs tabs={tabs} variant="pill" size="sm" defaultTab="red" />;
}
