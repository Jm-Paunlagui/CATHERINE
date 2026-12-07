import { CheckCircleIcon, ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import { format, parseISO } from "date-fns";
import { ALERT_WARNING, ANIMATE_BOUNCE_IN, ANIMATE_ENTER_UP, ANIMATE_PAGE_ENTER, BASE_COLOR_BG, staggerDelay, STANDARD_BORDER } from "@/assets/styles/pre-set-styles";
import { Checkbox } from "@/components/forms/Checkbox";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { Datepicker } from "@/components/ui/Datepicker";
import Stepper from "@/components/ui/Stepper";
import type { UseLogsManagementResult } from "@/features/systemadmin/logsmanagement/logmanagement.hook";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

// ─── Date formatter ────────────────────────────────────────────────────────────

const _fmtDate = (iso: string): string =>
    iso
        ? new Date(iso + "T00:00:00").toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
          })
        : "—";

// ─── Step 1 — Select & Export ──────────────────────────────────────────────────

function StepSelectExport({ hook, text }: { hook: UseLogsManagementResult; text: SystemAdminText["logsManagement"]["deleteLogging"] }) {
    const { deleteFromDate, setDeleteFromDate, deleteToDate, setDeleteToDate, setDeleteStep, handleExportDeleteExcel, handleExportDeleteLogs } = hook;

    const canContinue = Boolean(deleteFromDate && deleteToDate);

    return (
        <div className={`space-y-6 ${ANIMATE_ENTER_UP} ${staggerDelay(0)}`}>
            {/* Warning banner */}
            <div className={`${ALERT_WARNING} flex items-start gap-3`}>
                <ExclamationTriangleIcon className="w-5 h-5 shrink-0 mt-1" />
                <p className="text-sm">{text.warning}</p>
            </div>

            {/* Date range pickers */}
            <div className={`p-6 rounded-surface bg-(--bg-surface) dark:bg-(--bg-surface-2) border border-grey-200 dark:border-grey-700 shadow-sm relative z-10 ${ANIMATE_ENTER_UP} ${staggerDelay(1)}`}>
                <p className="text-sm font-medium text-black/70 dark:text-white/70 mb-4">{text.selectRange}</p>
                <div className="flex flex-wrap gap-4">
                    <div className="flex flex-col gap-1">
                        <p className="text-xs font-medium text-grey-500 dark:text-white/50">{text.startDate}</p>
                        <Datepicker value={deleteFromDate ? parseISO(deleteFromDate) : null} onChange={(v) => setDeleteFromDate(v ? format(v, "yyyy-MM-dd") : "")} />
                    </div>
                    <div className="flex flex-col gap-1">
                        <p className="text-xs font-medium text-grey-500 dark:text-white/50">{text.endDate}</p>
                        <Datepicker value={deleteToDate ? parseISO(deleteToDate) : null} onChange={(v) => setDeleteToDate(v ? format(v, "yyyy-MM-dd") : "")} minDate={deleteFromDate ? parseISO(deleteFromDate) : undefined} />
                    </div>
                </div>
            </div>

            {/* Export actions */}
            <Card className={`p-6 bg-(--bg-surface) dark:bg-(--bg-surface-2) ${ANIMATE_ENTER_UP} ${staggerDelay(2)}`}>
                <p className="text-sm font-medium text-black/70 dark:text-white/70 mb-4">{text.backupPrompt}</p>
                <div className="flex flex-wrap gap-3">
                    <Button variant="primary" onClick={handleExportDeleteExcel} disabled={!canContinue}>
                        {text.exportRecords}
                    </Button>
                    <Button variant="ghost" onClick={handleExportDeleteLogs} disabled={!canContinue}>
                        {text.exportLogs}
                    </Button>
                </div>
            </Card>

            {/* Continue button */}
            <div className={`flex justify-end ${ANIMATE_ENTER_UP} ${staggerDelay(3)}`}>
                <Button variant="primary" onClick={() => setDeleteStep(2)} disabled={!canContinue}>
                    {text.continueConfirm}
                </Button>
            </div>
        </div>
    );
}

// ─── Step 2 — Confirm Deletion ─────────────────────────────────────────────────

function StepConfirmDeletion({ hook, text }: { hook: UseLogsManagementResult; text: SystemAdminText["logsManagement"]["deleteLogging"] }) {
    const { deleteFromDate, deleteToDate, deleteConfirmed, setDeleteConfirmed, deleting, handleConfirmDelete, setDeleteStep } = hook;

    const handleGoBack = () => {
        setDeleteConfirmed(false);
        setDeleteStep(1);
    };

    return (
        <div className={`space-y-6 ${ANIMATE_ENTER_UP} ${staggerDelay(0)}`}>
            {/* Danger card */}
            <div
                className={`
        bg-danger-100 dark:bg-danger-400/15
        border border-danger-400/30
        rounded-surface p-6
        ${ANIMATE_ENTER_UP} ${staggerDelay(1)}
      `}
            >
                <div className="flex items-start gap-4">
                    <div className="shrink-0 p-2 rounded-full bg-danger-400/15">
                        <ExclamationTriangleIcon className="w-8 h-8 text-(--danger-icon)" />
                    </div>
                    <div className="flex-1 space-y-3">
                        <h2 className="text-base font-aumovio-bold text-(--danger-foreground)">{text.irreversibleTitle}</h2>
                        <p className="text-sm text-black/70 dark:text-white/70 leading-relaxed">{text.irreversibleDescription}</p>

                        {/* Date range summary */}
                        <div className="rounded-surface bg-danger-400/10 border border-danger-400/20 p-4 mt-2">
                            <p className="text-xs font-medium text-(--danger-foreground) uppercase tracking-wide mb-1">{text.dateRange}</p>
                            <p className="text-sm font-aumovio-bold text-(--danger-foreground)">
                                {_fmtDate(deleteFromDate)}
                                <span aria-hidden="true" className="mx-2 text-danger-400/50">
                                    →
                                </span>
                                {_fmtDate(deleteToDate)}
                            </p>
                        </div>

                        {/* Confirmation checkbox */}
                        <div className={`pt-2 ${ANIMATE_ENTER_UP} ${staggerDelay(2)}`}>
                            {/* `e.target.checked`, NOT the event itself. `Checkbox` forwards the raw
                                change event to onChange (forms/Checkbox.jsx:22), so
                                `setDeleteConfirmed(v)` stored the synthetic EVENT in state.
                                Being truthy, it ticked the box and enabled the delete — then
                                stayed truthy on the next click, so the acknowledgement could
                                never be UNTICKED and consent could not be withdrawn on an
                                irreversible action. */}
                            <Checkbox label={text.understandIrreversible} checked={deleteConfirmed} onChange={(e) => setDeleteConfirmed(e.target.checked)} />
                        </div>
                    </div>
                </div>
            </div>

            {/* Action buttons */}
            <div className={`flex flex-wrap justify-between gap-3 ${ANIMATE_ENTER_UP} ${staggerDelay(3)}`}>
                <Button variant="ghost" onClick={handleGoBack} disabled={deleting}>
                    {text.goBack}
                </Button>
                <Button variant="danger" onClick={handleConfirmDelete} disabled={!deleteConfirmed || deleting} loading={deleting}>
                    {text.deletePermanently}
                </Button>
            </div>
        </div>
    );
}

// ─── Step 3 — Done ─────────────────────────────────────────────────────────────

function StepDone({ hook, text }: { hook: UseLogsManagementResult; text: SystemAdminText["logsManagement"]["deleteLogging"] }) {
    const { deleteFromDate, deleteToDate, handleResetDeleteStepper } = hook;

    return (
        <div className={`flex flex-col items-center justify-center py-16 gap-4 text-center ${ANIMATE_ENTER_UP} ${staggerDelay(0)}`}>
            <div className={`p-4 rounded-full bg-success-400/15 ${ANIMATE_BOUNCE_IN}`}>
                <CheckCircleIcon className="w-16 h-16 text-(--success-icon)" />
            </div>
            <div className={`space-y-2 ${ANIMATE_ENTER_UP} ${staggerDelay(1)}`}>
                <h2 className="text-xl font-aumovio-bold text-black dark:text-white">{text.deletionComplete}</h2>
                <p className="text-sm text-black/60 dark:text-white/60 max-w-md leading-relaxed">{text.deletedDescription}</p>
                <p className="text-xs font-mono text-black/40 dark:text-white/35 pt-1">
                    {_fmtDate(deleteFromDate)}
                    <span className="mx-1.5 text-black/25 dark:text-white/20">→</span>
                    {_fmtDate(deleteToDate)}
                </p>
            </div>
            <div className={ANIMATE_ENTER_UP + " " + staggerDelay(2)}>
                <Button variant="ghost" onClick={handleResetDeleteStepper}>
                    {text.startOver}
                </Button>
            </div>
        </div>
    );
}

// ─── Main component ────────────────────────────────────────────────────────────

/**
 * Delete Logging tab — 3-step stepper for exporting and permanently deleting
 * audit log DB records and server log files within a selected date range.
 *
 * @param props.hook - The hook object from useLogsManagement.
 */
export default function DeleteLoggingTab({ hook, text }: { hook: UseLogsManagementResult; text: SystemAdminText["logsManagement"]["deleteLogging"] }) {
    const { deleteStep } = hook;
    const steps = [text.steps.select, text.steps.confirm, text.steps.done].map((step, index) => ({ id: ["select", "confirm", "done"][index], ...step }));

    return (
        <div className={`${ANIMATE_PAGE_ENTER}`}>
            <div className="flex flex-col gap-4 animate-page-enter">
                {/* Stepper progress indicator */}
                <Stepper steps={steps} current={deleteStep - 1} variant="numbered" orientation="horizontal" />

                {/* Step content */}
                <div className="mt-10">
                    {deleteStep === 1 && <StepSelectExport hook={hook} text={text} />}
                    {deleteStep === 2 && <StepConfirmDeletion hook={hook} text={text} />}
                    {deleteStep === 3 && <StepDone hook={hook} text={text} />}
                </div>
            </div>
        </div>
    );
}
