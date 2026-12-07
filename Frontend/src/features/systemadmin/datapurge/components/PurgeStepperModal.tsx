/**
 * PurgeStepperModal.tsx — The 5-step purge confirmation flow.
 *
 * Presentation only. Receives the whole `useDataPurge()` hook object via
 * props — never imports datapurge.hook.ts or datapurge.api.ts directly.
 *
 * Steps (1-based, maps to `hook.purgeStep`):
 *   1 Scope Review   — resolved closure + auto-included groups + fidelity notice
 *   2 Backup         — `.zip` download must COMPLETE before the next step unlocks
 *   3 Authorise      — admin password
 *   4 Final Confirm  — operator types the exact server-issued confirm phrase;
 *                      ANIMATE_SHAKE + onAnimationEnd reset on mismatch;
 *                      distinct red lockout panel when the admin-account table is in scope
 *   5 Processing      — spinner while /execute is in flight, then the report
 *
 * Security posture:
 *   - No dangerouslySetInnerHTML.
 *   - The backup-before-purge gate here is UX only — the backend
 *     independently enforces it via the signed backup token (CWE-602).
 *   - Confirm-phrase matching shown here is UX only — `/execute` re-verifies
 *     the phrase server-side against its own frozen row-count snapshot.
 *   - The lockout `acknowledgeLockout` checkbox is wired to the exact API
 *     field name `DataPurgeService.executePurge` checks.
 */

import { faDatabase, faShieldHalved } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { ArrowLeftIcon, ArrowRightIcon, CheckCircleIcon, DocumentArrowDownIcon, ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import { ANIMATE_BOUNCE_IN, ANIMATE_SCALE_IN, ANIMATE_SHAKE, staggerDelay, ANIMATE_ENTER_UP } from "@/assets/styles/pre-set-styles";
import ApiErrorAlert from "@/components/feedback/ApiErrorAlert";
import { Checkbox } from "@/components/forms/Checkbox";
import { Input } from "@/components/forms/Input";
import Alert from "@/components/ui/Alert";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Clipboard } from "@/components/ui/Clipboard";
import { Modal } from "@/components/ui/Modal";
import Skeleton from "@/components/ui/Skeleton";
import Spinner from "@/components/ui/Spinner";
import Stepper from "@/components/ui/Stepper";
import { Tooltip } from "@/components/ui/Tooltip";
import { formatText } from "@/i18n/format";
import { fillSlots } from "@/i18n/rich";
import { formatCompactNumber, formatDateTime, formatNumber } from "@/utils/formatters";
import type { UseDataPurgeResult } from "@/features/systemadmin/datapurge/datapurge.hook";
import type { PurgePreviewTable } from "@/features/systemadmin/datapurge/datapurge.api";
import { FidelityNoticePanel } from "@/features/systemadmin/datapurge/components/FidelityNoticePanel";
import { PurgeReportPanel } from "@/features/systemadmin/datapurge/components/PurgeReportPanel";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

// Re-seeds the demo SUPER_ADMIN (admin / Demo@123) after the admin table is purged.
const RECOVERY_COMMAND = "cd Backend && bun run db:seed:template";

export function PurgeStepperModal({ hook, text }: { hook: UseDataPurgeResult; text: SystemAdminText["dataPurge"]["components"] }) {
    if (!hook.purgeModalOpen) return null;

    const stepperCurrent = hook.purgeStep - 1; // Stepper is 0-based
    const copy = text.purgeStepper;
    const steps = [
        { id: "scope", label: copy.steps.scopeReview },
        { id: "backup", label: copy.steps.backup },
        { id: "authorise", label: copy.steps.authorise },
        { id: "confirm", label: copy.steps.finalConfirm },
        { id: "processing", label: copy.steps.processing },
    ];

    return (
        <Modal open={hook.purgeModalOpen} onClose={hook.closePurgeModal} title={copy.modalTitle} size="xl" variant="danger" footer={<StepFooter hook={hook} text={copy} />}>
            <div className="mb-5">
                <Stepper steps={steps} current={stepperCurrent} variant="numbered" orientation="horizontal" />
            </div>

            {hook.purgeStep === 1 && <StepScopeReview hook={hook} text={text} />}
            {hook.purgeStep === 2 && <StepBackup hook={hook} text={copy} />}
            {hook.purgeStep === 3 && <StepAuthorise hook={hook} text={copy} />}
            {hook.purgeStep === 4 && <StepFinalConfirm hook={hook} text={copy} />}
            {hook.purgeStep === 5 && <StepProcessing hook={hook} text={text} />}
        </Modal>
    );
}

// ─── Step 1 — Scope Review ────────────────────────────────────────────────────

function StepScopeReview({ hook, text }: { hook: UseDataPurgeResult; text: SystemAdminText["dataPurge"]["components"] }) {
    if (hook.previewLoading) {
        // The real review body is a danger Alert banner followed by grouped
        // table-row lists — mirror that with an alert-height block + text rows,
        // not an avatar-row list.
        return (
            <div className={`space-y-4 ${ANIMATE_SCALE_IN}`}>
                <Skeleton variant="rect" height="4rem" />
                <Skeleton variant="text" lines={4} />
            </div>
        );
    }

    if (hook.previewError) {
        return <ApiErrorAlert error={hook.previewError} />;
    }

    if (!hook.previewData) return null;

    const { requestedGroups, autoIncludedGroups, tables, totalRows, confirmPhrase } = hook.previewData;
    const groupMeta: Record<string, { label: string; description: string }> = {
        SERVER_: text.purgeScopeSelector.groups.SERVER_,
        T_: text.purgeScopeSelector.groups.T_,
    };
    const getGroupLabel = (group: string) => groupMeta[group]?.label ?? group;

    // Group the resolved table list by their group for display.
    const byGroup = new Map<string, PurgePreviewTable[]>();
    for (const t of tables) {
        if (!byGroup.has(t.group)) byGroup.set(t.group, []);
        byGroup.get(t.group)?.push(t);
    }

    return (
        <div className={`space-y-4 ${ANIMATE_SCALE_IN}`}>
            <Alert variant="danger" title={text.purgeStepper.irreversibleTitle}>
                <p className="text-sm mt-1">
                    {fillSlots(totalRows === 1 ? text.purgeStepper.irreversibleOne : text.purgeStepper.irreversibleMany, {
                        rows: fillSlots(totalRows === 1 ? text.purgeStepper.rowsOne : text.purgeStepper.rowsMany, { count: <span className="font-aumovio-bold">{formatNumber(totalRows)}</span> }),
                        tables: fillSlots(tables.length === 1 ? text.purgeStepper.tablesOne : text.purgeStepper.tablesMany, { count: <span className="font-aumovio-bold">{tables.length}</span> }),
                    })}
                </p>
            </Alert>

            {autoIncludedGroups.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-black/60 dark:text-white/60">{text.purgeStepper.fkDependency}</span>
                    {autoIncludedGroups.map((g) => (
                        <Badge key={g} variant="purple" size="sm" pill>
                            {getGroupLabel(g)}
                        </Badge>
                    ))}
                </div>
            )}

            <div className="space-y-3 max-h-60 overflow-y-auto pr-1 hide-scrollbar">
                {[...byGroup.entries()].map(([group, groupTables], i) => (
                    <div key={group} className={`p-3 rounded-control border border-grey-200 dark:border-grey-700 ${ANIMATE_ENTER_UP} ${staggerDelay(i)}`}>
                        <div className="flex items-center gap-2 mb-1.5">
                            <span className="text-sm font-aumovio-bold text-black/80 dark:text-white/80">{getGroupLabel(group)}</span>
                            {!requestedGroups.includes(group) && (
                                <Badge variant="purple" size="xs" pill>
                                    {text.purgeStepper.autoIncluded}
                                </Badge>
                            )}
                        </div>
                        <div className="space-y-1">
                            {groupTables.map((t) => (
                                <div key={t.table} className="flex items-center justify-between gap-2 text-xs">
                                    <span className="font-mono text-black/60 dark:text-white/60 truncate">{t.table}</span>
                                    {/* Abbreviated so a millions-row table cannot push the count out of
                                        the modal; the exact figure is on hover. The headline total above
                                        stays exact — that is the number being authorised. */}
                                    <Tooltip content={`${formatNumber(t.rowCount)} ${t.rowCount === 1 ? text.purgeScopeSelector.row : text.purgeScopeSelector.rows}`} placement="left">
                                        <span className="shrink-0 tabular-nums text-black/40 dark:text-white/40 cursor-default">{formatCompactNumber(t.rowCount)} {t.rowCount === 1 ? text.purgeScopeSelector.row : text.purgeScopeSelector.rows}</span>
                                    </Tooltip>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            <FidelityNoticePanel notes={hook.previewData.fidelityNotes} text={text.fidelity} />

            <div className="p-3 rounded-control bg-grey-50 dark:bg-(--bg-surface-3) border border-grey-200 dark:border-grey-700">
                <p className="text-xs text-black/50 dark:text-white/50 mb-1">{text.purgeStepper.confirmPreview}</p>
                <p className="font-mono text-sm text-black/70 dark:text-white/70">{confirmPhrase}</p>
            </div>
        </div>
    );
}

// ─── Step 2 — Backup ──────────────────────────────────────────────────────────

function StepBackup({ hook, text }: { hook: UseDataPurgeResult; text: SystemAdminText["dataPurge"]["components"]["purgeStepper"] }) {
    return (
        <div className={`space-y-4 ${ANIMATE_SCALE_IN}`}>
            <Alert variant="warning" title={text.backupRequiredTitle}>
                <p className="text-sm mt-1">{text.backupRequirement}</p>
            </Alert>

            {hook.backupError && <ApiErrorAlert error={hook.backupError} onDismiss={() => {}} />}

            {hook.backupDownloaded && (
                <div className={`flex flex-col gap-1 text-(--success-foreground) text-sm font-aumovio-bold ${ANIMATE_BOUNCE_IN}`}>
                    <span className="flex items-center gap-2">
                        <CheckCircleIcon className="w-5 h-5 shrink-0" />
                        {text.backupDownloaded}
                    </span>
                    {hook.backupTokenExpiresAt && <span className="text-xs font-normal text-black/50 dark:text-white/50 ml-7">{text.backupTokenValidUntil.replace("{date}", formatDateTime(hook.backupTokenExpiresAt))}</span>}
                </div>
            )}

            {hook.backupDownloading && (
                <div className="flex items-center gap-2 text-sm text-(--accent-foreground)">
                    <Spinner size="xs" />
                    <span>{text.buildingBackup}</span>
                </div>
            )}
        </div>
    );
}

// ─── Step 3 — Authorise ───────────────────────────────────────────────────────

function StepAuthorise({ hook, text }: { hook: UseDataPurgeResult; text: SystemAdminText["dataPurge"]["components"]["purgeStepper"] }) {
    return (
        <div className={`space-y-4 ${ANIMATE_SCALE_IN}`}>
            <p className="text-sm text-black/60 dark:text-white/60">{text.authoriseDescription}</p>

            {/* Verified HERE rather than only at /execute, so a wrong password is
                caught before the operator types the confirm phrase. */}
            {hook.authoriseError && <ApiErrorAlert error={hook.authoriseError} onDismiss={() => hook.setAuthoriseError(null)} />}

            <Input
                id="purgeAdminPassword"
                name="purgeAdminPassword"
                label={text.adminPassword}
                type="password"
                value={hook.adminPassword}
                onChange={(e) => {
                    hook.setAdminPassword(e.target.value);
                    // Clear a previous rejection as soon as they start correcting it.
                    if (hook.authoriseError) hook.setAuthoriseError(null);
                }}
                error={hook.authoriseError ? text.passwordInvalid : undefined}
                placeholder={text.accountPasswordPlaceholder}
                autoComplete="off"
                required
            />
        </div>
    );
}

// ─── Step 4 — Final Confirm ───────────────────────────────────────────────────

function StepFinalConfirm({ hook, text }: { hook: UseDataPurgeResult; text: SystemAdminText["dataPurge"]["components"]["purgeStepper"] }) {
    const matches = hook.confirmPhraseMatches;

    return (
        <div className={`space-y-4 ${ANIMATE_SCALE_IN}`}>
            <Alert variant="danger" title={text.lastChanceTitle}>
                <p className="text-sm mt-1">{text.finalConfirmBody}</p>
            </Alert>

            {hook.executeError && (
                <Alert variant="danger" title={text.purgeFailed}>
                    <p className="text-sm mt-1">{hook.executeError.message}</p>
                </Alert>
            )}

            {hook.requiresLockoutAck && (
                <div className="p-4 rounded-surface bg-danger-100 dark:bg-danger-400/15 border-2 border-danger-400/60 space-y-3">
                    <div className="flex items-start gap-2">
                        <FontAwesomeIcon icon={faShieldHalved} className="text-(--danger-icon) mt-1 shrink-0" />
                        <div>
                            <p className="text-sm font-aumovio-bold text-(--danger-foreground)">{text.lockoutTitle}</p>
                            <p className="text-xs mt-1 text-(--danger-foreground)">{text.lockoutBody}</p>
                        </div>
                    </div>

                    <Clipboard value={RECOVERY_COMMAND} label={text.recoveryCommand} showCode />

                    <Checkbox id="purgeAcknowledgeLockout" label={text.lockoutAcknowledgement} checked={hook.acknowledgeLockout} onChange={(e) => hook.setAcknowledgeLockout(e.target.checked)} />
                </div>
            )}

            {/* The footer's "Execute Purge" button is disabled whenever the
                phrase doesn't match, so a click can never reach the
                shake-on-mismatch guard in hook.handleExecutePurge. Wiring the
                form's own onSubmit to the same handler restores that feedback
                via Enter-to-submit from within the field (disabled footer
                button + a real onSubmit that still validates). A bare
                `e.preventDefault()` here was a dead no-op — the shake path
                was unreachable from the real UI. */}
            <form
                className={`space-y-2 ${hook.confirmShaking ? ANIMATE_SHAKE : ""}`}
                onAnimationEnd={() => hook.setConfirmShaking(false)}
                onSubmit={(e) => {
                    e.preventDefault();
                    hook.handleExecutePurge();
                }}
            >
                <p className="text-xs text-black/50 dark:text-white/50 flex items-center gap-2">
                    <ExclamationTriangleIcon className="w-4 h-4 text-(--danger-icon) shrink-0" />
                    {text.exactPhrase}
                </p>
                <div className="p-3 rounded-control bg-grey-900 dark:bg-black">
                    <code className="text-sm text-grey-100 break-all">{hook.purgeConfirmPhrase ?? "…"}</code>
                </div>
                <Input id="purgeConfirmPhrase" name="purgeConfirmPhrase" label={text.confirmationPhrase} type="text" value={hook.confirmPhraseTyped} onChange={(e) => hook.setConfirmPhraseTyped(e.target.value)} placeholder={text.confirmationPlaceholder} autoComplete="off" required />
                {hook.confirmPhraseTyped && <span className={`flex items-center gap-1 text-xs ${matches ? "text-(--success-foreground)" : "text-(--danger-foreground)"}`}>{matches ? text.phraseMatches : text.phraseDoesNotMatch}</span>}
            </form>
        </div>
    );
}

// ─── Step 5 — Processing ──────────────────────────────────────────────────────

function StepProcessing({ hook, text }: { hook: UseDataPurgeResult; text: SystemAdminText["dataPurge"]["components"] }) {
    if (hook.executing) {
        return (
            <div className={`flex flex-col items-center justify-center gap-4 py-8 ${ANIMATE_SCALE_IN}`}>
                <Spinner size="lg" />
                <p className="text-sm text-black/60 dark:text-white/60">{formatText(hook.previewData?.tables?.length === 1 ? text.purgeStepper.purgingOne : text.purgeStepper.purgingMany, { count: hook.previewData?.tables?.length ?? 0 })}</p>
                <p className="text-xs text-black/40 dark:text-white/40">{text.purgeStepper.doNotClose}</p>
            </div>
        );
    }

    if (hook.executeResult) {
        return <PurgeReportPanel mode="purge" report={hook.executeResult} text={text.report} />;
    }

    return null;
}

// ─── Step Footer ──────────────────────────────────────────────────────────────

function StepFooter({ hook, text }: { hook: UseDataPurgeResult; text: SystemAdminText["dataPurge"]["components"]["purgeStepper"] }) {
    const step = hook.purgeStep;

    return (
        <>
            {!(step === 5 && hook.executing) && (
                <Button variant="ghost" onClick={hook.closePurgeModal} type="button">
                    {step === 5 ? text.close : text.cancel}
                </Button>
            )}

            {step > 1 && step < 5 && (
                <Button variant="ghost" onClick={() => hook.advancePurgeStep(step - 1)} type="button">
                    <ArrowLeftIcon className="w-4 h-4" />
                    {text.back}
                </Button>
            )}

            {step === 1 && (
                <Button variant="danger" onClick={() => hook.advancePurgeStep(2)} disabled={!hook.previewData || hook.previewLoading || !!hook.previewError} type="button">
                    <ArrowRightIcon className="w-4 h-4" />
                    {text.proceedToBackup}
                </Button>
            )}

            {step === 2 && (
                <>
                    {/* No static aria-label — the visible text is self-describing
                        and DYNAMIC ("Download Backup" / "Downloading..." /
                        "Download Again"); a static label would go stale and
                        override what assistive tech announces. */}
                    <Button variant="warning" onClick={hook.handleDownloadBackup} loading={hook.backupDownloading} disabled={hook.backupDownloading} type="button">
                        {!hook.backupDownloading && <DocumentArrowDownIcon className="w-4 h-4" />}
                        {hook.backupDownloading ? text.downloading : hook.backupDownloaded ? text.downloadAgain : text.downloadBackup}
                    </Button>
                    {hook.backupDownloaded && (
                        <Button variant="danger" onClick={() => hook.advancePurgeStep(3)} type="button">
                            <ArrowRightIcon className="w-4 h-4" />
                            {text.proceedToAuthorise}
                        </Button>
                    )}
                </>
            )}

            {step === 3 && (
                <Button variant="danger" onClick={hook.handleAuthorise} loading={hook.authorising} disabled={!hook.adminPassword.trim() || hook.authorising} type="button">
                    {!hook.authorising && <ArrowRightIcon className="w-4 h-4" />}
                    {hook.authorising ? text.verifying : text.proceedToFinalConfirm}
                </Button>
            )}

            {step === 4 && (
                <Button variant="danger" onClick={hook.handleExecutePurge} disabled={!hook.canExecutePurge} type="button" aria-label={text.executePurge}>
                    <FontAwesomeIcon icon={faDatabase} className="w-3.5 h-3.5" />
                    {text.executePurge}
                </Button>
            )}
        </>
    );
}

export default PurgeStepperModal;
