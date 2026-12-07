/**
 * RevokeAdminModal.tsx — Access Control revoke/delete flow.
 *
 * Presentation only. Receives the whole `useAdminManagement()` hook object
 * via props — never imports adminmanagement.hook.ts or adminmanagement.api.ts
 * directly. Three steps:
 *
 *   1. Backup     — mandatory `.zip` download before either action unlocks.
 *                   Same gate idiom as `PurgeStepperModal` Step 2. The archive
 *                   contains this admin's password hash and integrity
 *                   signature — credential material, called out explicitly here.
 *   2. Choose Action — **Revoke Access is the primary, recommended action**
 *                   (deactivates, preserves the audit trail). **Delete
 *                   Permanently is secondary.** A failed action returns here
 *                   with the error shown; the same backup token still applies.
 *   3. Processing — spinner while the request is in flight, then the result.
 *
 * Security posture:
 *   - No dangerouslySetInnerHTML.
 *   - The backup-before-action gate here is UX only — the backend
 *     independently enforces it via the signed backup token (CWE-602),
 *     shared with the Data Purge & Restore `/backup` mechanism.
 *   - The SAME backup token authorises either action — one download covers both.
 */

import { faShieldHalved, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { ArrowRightIcon, CheckCircleIcon, DocumentArrowDownIcon, LockClosedIcon } from "@heroicons/react/24/outline";
import { ANIMATE_BOUNCE_IN, ANIMATE_SCALE_IN } from "@/assets/styles/pre-set-styles";
import ApiErrorAlert from "@/components/feedback/ApiErrorAlert";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import Spinner from "@/components/ui/Spinner";
import Stepper from "@/components/ui/Stepper";
import { formatDateTime } from "@/utils/formatters";
import type { UseAdminManagementResult } from "@/features/systemadmin/adminmanagement/adminmanagement.hook";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

export function RevokeAdminModal({ hook, text }: { hook: UseAdminManagementResult; text: SystemAdminText["adminManagement"]["components"]["revoke"] }) {
    if (!hook.revokeModalOpen || !hook.targetAdmin) return null;

    const stepperCurrent = hook.revokeStep - 1; // Stepper is 0-based
    const steps = [
        { id: "backup", label: text.steps.backup },
        { id: "action", label: text.steps.chooseAction },
        { id: "processing", label: text.steps.processing },
    ];

    return (
        <Modal open={hook.revokeModalOpen} onClose={hook.closeRevokeModal} title={text.title.replace("{username}", hook.targetAdmin.username)} size="xl" variant="danger" footer={<StepFooter hook={hook} text={text} />}>
            <div className="mb-5">
                <Stepper steps={steps} current={stepperCurrent} variant="numbered" orientation="horizontal" />
            </div>

            {hook.revokeStep === 1 && <StepBackup hook={hook} text={text} />}
            {hook.revokeStep === 2 && <StepAction hook={hook} text={text} />}
            {hook.revokeStep === 3 && <StepProcessing hook={hook} text={text} />}
        </Modal>
    );
}

// ─── Step 1 — Backup ──────────────────────────────────────────────────────────

function StepBackup({ hook, text }: { hook: UseAdminManagementResult; text: SystemAdminText["adminManagement"]["components"]["revoke"] }) {
    const admin = hook.targetAdmin;
    if (!admin) return null; // unreachable: parent renders nothing without a target

    return (
        <div className={`space-y-4 ${ANIMATE_SCALE_IN}`}>
            <Alert variant="warning" title={text.downloadRequired}>
                <p className="text-sm mt-1">{text.backupRequirement}</p>
            </Alert>

            <div className="p-4 rounded-surface bg-grey-50 dark:bg-(--bg-surface-3) border border-grey-200 dark:border-grey-700 space-y-1 text-sm">
                <p className="font-aumovio-bold text-black/80 dark:text-white/80">{admin.firstName || admin.lastName ? `${admin.firstName ?? ""} ${admin.lastName ?? ""}`.trim() : text.noProfileName}</p>
                <p className="text-black/50 dark:text-white/50">
                    {text.username} {admin.username} &middot; {text.role} {admin.role}
                </p>
            </div>

            <div className="p-3 rounded-surface bg-danger-100/40 dark:bg-danger-400/10 border border-danger-400/25 flex items-start gap-3">
                <LockClosedIcon className="w-4 h-4 mt-1 text-(--danger-icon) shrink-0" />
                <p className="text-xs text-(--danger-foreground)">
                    {text.credentialWarningBefore}<span className="font-aumovio-bold">{text.passwordHashLabel}</span>{text.credentialWarningBetween}<span className="font-aumovio-bold">{text.integritySignatureLabel}</span>{text.credentialWarningAfter}
                </p>
            </div>

            {hook.revokeBackupError && <ApiErrorAlert error={hook.revokeBackupError} onDismiss={() => {}} />}

            {hook.revokeBackupDownloaded && (
                <div className={`flex flex-col gap-1 text-(--success-foreground) text-sm font-aumovio-bold ${ANIMATE_BOUNCE_IN}`}>
                    <span className="flex items-center gap-2">
                        <CheckCircleIcon className="w-5 h-5 shrink-0" />
                        {text.backupDownloaded}
                    </span>
                    {hook.revokeBackupTokenExpiresAt && <span className="text-xs font-normal text-black/50 dark:text-white/50 ml-7">{text.tokenValidUntil.replace("{date}", formatDateTime(hook.revokeBackupTokenExpiresAt))}</span>}
                </div>
            )}

            {hook.revokeBackupDownloading && (
                <div className="flex items-center gap-2 text-sm text-(--accent-foreground)">
                    <Spinner size="xs" />
                    <span>{text.buildingArchive}</span>
                </div>
            )}
        </div>
    );
}

// ─── Step 2 — Choose Action ───────────────────────────────────────────────────

function StepAction({ hook, text }: { hook: UseAdminManagementResult; text: SystemAdminText["adminManagement"]["components"]["revoke"] }) {
    const admin = hook.targetAdmin;
    if (!admin) return null; // unreachable: parent renders nothing without a target

    return (
        <div className={`space-y-4 ${ANIMATE_SCALE_IN}`}>
            {hook.revokeActionError && (
                <Alert variant="danger" title={text.actionFailed}>
                    <p className="text-sm mt-1">{hook.revokeActionError.message}</p>
                </Alert>
            )}

            {/* Revoke — PRIMARY action */}
            <div className="p-4 rounded-surface border-2 border-(--accent-icon)/40 bg-orange-50/40 dark:bg-orange-400/5 space-y-2">
                <div className="flex items-center gap-2">
                    <FontAwesomeIcon icon={faShieldHalved} className="text-(--accent-icon)" />
                    <p className="text-sm font-aumovio-bold text-black/85 dark:text-white/85">{text.revokeRecommended}</p>
                </div>
                <p className="text-xs text-black/60 dark:text-white/60">{text.revokeDescription.replace("{username}", admin.username)}</p>
            </div>

            {/* Delete — SECONDARY / edge-case action */}
            <div className="p-3 rounded-control border border-grey-200 dark:border-grey-700 space-y-2">
                <div className="flex items-center gap-2">
                    <FontAwesomeIcon icon={faTrashCan} className="text-grey-400" />
                    <p className="text-xs font-aumovio-bold text-black/60 dark:text-white/60">{text.deleteAdvanced}</p>
                </div>
                <p className="text-xs text-black/40 dark:text-white/40">{text.deleteDescription.replace("{username}", admin.username)}</p>
            </div>
        </div>
    );
}

// ─── Step 3 — Processing ──────────────────────────────────────────────────────

function StepProcessing({ hook, text }: { hook: UseAdminManagementResult; text: SystemAdminText["adminManagement"]["components"]["revoke"] }) {
    if (hook.revokeActionLoading) {
        return (
            <div className={`flex flex-col items-center justify-center gap-4 py-8 ${ANIMATE_SCALE_IN}`}>
                <Spinner size="lg" />
                <p className="text-sm text-black/60 dark:text-white/60">{hook.revokeIntent === "delete" ? text.deleting : text.revoking}</p>
                <p className="text-xs text-black/40 dark:text-white/40">{text.doNotClose}</p>
            </div>
        );
    }

    if (hook.revokeActionResult) {
        const isDelete = hook.revokeActionResult.intent === "delete";
        return (
            <div className={`flex flex-col items-center justify-center gap-4 py-8 ${ANIMATE_BOUNCE_IN}`}>
                <CheckCircleIcon className="w-14 h-14 text-(--success-icon)" />
                <p className="text-sm font-aumovio-bold text-black/85 dark:text-white/85">{isDelete ? text.deletedSuccess : text.revokedSuccess}</p>
                <p className="text-xs text-black/40 dark:text-white/40 text-center max-w-xs">{isDelete ? text.deletedDescription : text.revokedDescription}</p>
            </div>
        );
    }

    return null;
}

// ─── Step Footer ──────────────────────────────────────────────────────────────

function StepFooter({ hook, text }: { hook: UseAdminManagementResult; text: SystemAdminText["adminManagement"]["components"]["revoke"] }) {
    const step = hook.revokeStep;

    return (
        <>
            {!(step === 3 && hook.revokeActionLoading) && (
                <Button variant="ghost" onClick={hook.closeRevokeModal} type="button">
                    {step === 3 ? text.close : text.cancel}
                </Button>
            )}

            {step === 1 && (
                <>
                    <Button variant="warning" onClick={hook.handleDownloadRevokeBackup} loading={hook.revokeBackupDownloading} disabled={hook.revokeBackupDownloading} type="button">
                        {!hook.revokeBackupDownloading && <DocumentArrowDownIcon className="w-4 h-4" />}
                        {hook.revokeBackupDownloading ? text.downloading : hook.revokeBackupDownloaded ? text.downloadAgain : text.downloadBackup}
                    </Button>
                    {hook.revokeBackupDownloaded && (
                        <Button variant="danger" onClick={() => hook.advanceRevokeStep(2)} type="button">
                            <ArrowRightIcon className="w-4 h-4" />
                            {text.continue}
                        </Button>
                    )}
                </>
            )}

            {step === 2 && (
                <>
                    {/* Visible text is self-describing — no aria-label override. */}
                    <Button variant="ghost" onClick={hook.confirmDeletePermanently} type="button">
                        <FontAwesomeIcon icon={faTrashCan} className="w-3.5 h-3.5" />
                        {text.deletePermanently}
                    </Button>
                    <Button variant="primary" onClick={hook.confirmRevokeAccess} type="button">
                        <FontAwesomeIcon icon={faShieldHalved} className="w-3.5 h-3.5" />
                        {text.revokeAccess}
                    </Button>
                </>
            )}
        </>
    );
}

export default RevokeAdminModal;
