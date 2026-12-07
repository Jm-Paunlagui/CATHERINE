"use client";

/**
 * @fileoverview Data Purge & Restore view — orchestrator.
 * Presentation only; all state and logic live in datapurge.hook.ts.
 * Never imports datapurge.api.ts directly (three-layer rule).
 *
 * SUPER_ADMIN only (route-gated by the super-admin layout; the backend independently
 * enforces this on every endpoint via `requireSuperAdmin`).
 *
 * Tabs (Backup sits in the middle: least destructive, visited routinely):
 *   1. Purge   — group cards (PurgeScopeSelector) + the 5-step confirmation
 *                stepper (PurgeStepperModal).
 *   2. Backup  — archive list, "Back Up Now", download/verify/delete
 *                (BackupPanel).
 *   3. Restore — dropzone → dry-run preview report → confirm (RestorePanel).
 *
 * Wrapped in ErrorBoundary (default export).
 */

import { ANIMATE_PAGE_ENTER, PAGE_GUTTER } from "@/assets/styles/pre-set-styles";
import ErrorBoundary from "@/components/feedback/ErrorBoundary";
import { Tabs } from "@/components/ui/Tabs";
import { BackupPanel } from "@/features/systemadmin/datapurge/components/BackupPanel";
import { PurgeScopeSelector } from "@/features/systemadmin/datapurge/components/PurgeScopeSelector";
import { PurgeStepperModal } from "@/features/systemadmin/datapurge/components/PurgeStepperModal";
import { RestorePanel } from "@/features/systemadmin/datapurge/components/RestorePanel";
import { useDataPurge } from "@/features/systemadmin/datapurge/datapurge.hook";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

// ─── Inner view (unwrapped) ───────────────────────────────────────────────────

/**
 * DataPurgeView — presentation layer for the Data Purge & Restore feature.
 *
 * Whole-hook pattern: one line, no destructuring at view level. Whole
 * hook object passed to each first-level tab/modal component.
 */
function DataPurgeView({ text }: { text: SystemAdminText["dataPurge"] }) {
    // Whole-hook pattern: single line, no destructuring at view level
    const hook = useDataPurge(text.messages);

    const tabs = [
        {
            id: "purge",
            label: text.ui.purgeTab,
            content: <PurgeScopeSelector hook={hook} text={text.components.purgeScopeSelector} />,
        },
        {
            id: "backup",
            label: text.ui.backupTab,
            content: <BackupPanel hook={hook} text={text} />,
        },
        {
            id: "restore",
            label: text.ui.restoreTab,
            content: <RestorePanel hook={hook} text={text.components} />,
        },
    ];

    return (
        <div className={`${PAGE_GUTTER} py-6 flex flex-col gap-4 h-full ${ANIMATE_PAGE_ENTER}`}>
            {/* Page header */}
            <div className="flex flex-col gap-1">
                <h1 className="text-xl font-aumovio-bold text-black dark:text-white tracking-tight">{text.title}</h1>
                <p className="text-sm text-black/60 dark:text-white/60 mt-1">{text.description}</p>
            </div>

            <Tabs tabs={tabs} activeTab={hook.activeTab} onChange={hook.handleTabChange} variant="pill" size="md" />

            {/* The purge confirmation stepper renders as a portal Modal — it
                only mounts DOM once hook.purgeModalOpen is true. */}
            <PurgeStepperModal hook={hook} text={text.components} />
        </div>
    );
}

// ─── Wrapped export (with ErrorBoundary) ─────────────────────────────────────

/**
 * Public default export for the Data Purge & Restore view.
 * Wraps DataPurgeView in an ErrorBoundary so unexpected render errors are
 * caught without crashing the host layout.
 *
 */
export default function DataPurgeViewWrapped({ text }: { text: SystemAdminText["dataPurge"] }) {
    return (
        <ErrorBoundary>
            <DataPurgeView text={text} />
        </ErrorBoundary>
    );
}
