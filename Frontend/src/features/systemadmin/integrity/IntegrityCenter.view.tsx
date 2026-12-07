"use client";

/**
 * @fileoverview Integrity Center view — orchestrator (SUPER_ADMIN only).
 * Presentation only; all state/logic live in integrity.hook.ts. Never imports
 * integrity.api.ts (three-layer rule).
 *
 * Layout: header → Tabs (one per table in the backend registry) →
 * IntegrityTablePanel (driven by the hook's active table). Wrapped in ErrorBoundary.
 */

import { ANIMATE_PAGE_ENTER, PAGE_GUTTER } from "@/assets/styles/pre-set-styles";
import ApiErrorAlert from "@/components/feedback/ApiErrorAlert";
import ErrorBoundary from "@/components/feedback/ErrorBoundary";
import Alert from "@/components/ui/Alert";
import { Tabs } from "@/components/ui/Tabs";
import IntegrityTablePanel from "@/features/systemadmin/integrity/components/IntegrityTablePanel";
import { useIntegrity } from "@/features/systemadmin/integrity/integrity.hook";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

function IntegrityCenterView({ text }: { text: SystemAdminText["integrity"] }) {
    const hook = useIntegrity(text.messages);

    // Same panel instance for every tab — Tabs renders only the active one.
    const tabs = hook.tabs.map((t) => ({ id: t.id, label: t.label, content: <IntegrityTablePanel hook={hook} text={text} /> }));

    return (
        <div className={`${PAGE_GUTTER} py-6 flex flex-col gap-4 h-full ${ANIMATE_PAGE_ENTER}`}>
            <div className="flex flex-col gap-1">
                <h1 className="text-xl font-aumovio-bold text-black dark:text-white tracking-tight">{text.title}</h1>
                <p className="text-sm text-black/60 dark:text-white/60 mt-1">{text.description}</p>
            </div>

            <ApiErrorAlert error={hook.apiError} onDismiss={() => hook.setApiError(null)} />

            {!hook.catalogLoading && tabs.length === 0 ? (
                <Alert variant="info" title={text.noTablesTitle}>
                    {text.noTablesBody}
                </Alert>
            ) : (
                <Tabs tabs={tabs} activeTab={hook.activeTab ?? undefined} onChange={hook.handleTabChange} variant="pill" size="md" />
            )}
        </div>
    );
}

/**
 * Public default export — wraps the view in an ErrorBoundary.
 */
export default function IntegrityCenterViewWrapped({ text }: { text: SystemAdminText["integrity"] }) {
    return (
        <ErrorBoundary>
            <IntegrityCenterView text={text} />
        </ErrorBoundary>
    );
}
