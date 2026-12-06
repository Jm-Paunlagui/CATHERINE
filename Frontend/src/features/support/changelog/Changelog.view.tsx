"use client";

/**
 * Changelog.view.tsx — Version History page (date-wise journey).
 *
 * The page no longer dumps every release into one scroll. A right-hand rail
 * lists every release DATE newest-first; picking one swaps the panel beside
 * it to just that day's entries. The selected date is mirrored into the
 * `?date=YYYY-MM-DD` query param so a specific day is linkable.
 *
 * SUPER_ADMIN users see Add / Edit / Delete controls and the Release Control.
 */

import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import ApiErrorAlert from "@/components/feedback/ApiErrorAlert";
import { ErrorBoundary } from "@/components/feedback/ErrorBoundary";
import Button from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

import { ANIMATE_FADE_IN_UP, ANIM_DELAY_0, BASE_COLOR_TEXT, PAGE_GUTTER } from "@/assets/styles/pre-set-styles";

import { ChangelogHeading } from "@/features/support/changelog/components/ChangelogHeading";
import { ChangelogForm } from "@/features/support/changelog/components/ChangelogForm";
import { DateJourneyNav } from "@/features/support/changelog/components/DateJourneyNav";
import { DateJourneyPanel } from "@/features/support/changelog/components/DateJourneyPanel";
import { ReleaseControl } from "@/features/support/changelog/components/ReleaseControl";
import { useChangelog } from "@/features/support/changelog/changelog.hook";
import type { ChangelogHookText, ChangelogText, ChangelogTypeLabels } from "@/features/support/changelog/i18n/en-US";

interface ChangelogViewProps {
    text: ChangelogText;
    hookText: ChangelogHookText;
    typeLabels: ChangelogTypeLabels;
}

function ChangelogContent({ text, hookText, typeLabels }: ChangelogViewProps) {
    const hook = useChangelog(hookText, typeLabels);

    return (
        <div className={`${PAGE_GUTTER} py-4 md:py-6 font-aumovio space-y-8`}>
            {/* ── Header ──────────────────────────────────────────────────── */}
            <div className={`flex flex-wrap items-start justify-between gap-4 ${ANIMATE_FADE_IN_UP} ${ANIM_DELAY_0}`}>
                <ChangelogHeading text={text.heading} />
                {hook.isSuperAdmin && (
                    <Button variant="primary" size="sm" onClick={hook.openCreate} disabled={!hook.releaseState?.drafts?.content}>
                        <FontAwesomeIcon icon={faPlus} className="w-3.5 h-3.5" />
                        {text.actions.newEntry}
                    </Button>
                )}
            </div>

            {/* View-level API error — suppressed while any modal is open (modal renders its own) */}
            {!hook.createOpen && !hook.editTarget && !hook.deleteTarget && <ApiErrorAlert error={hook.apiError} onDismiss={() => hook.setApiError(null)} />}

            {/* ── Release control (SUPER_ADMIN) ────────────────────────────── */}
            <ReleaseControl hook={hook} text={text.release} />

            {/* ── Journey: rail (right on desktop) + selected-date panel ────── */}
            {/* DOM order is nav-then-panel so the mobile stack reads "browse,   */}
            {/* then read"; flex-row-reverse flips it to panel-left on desktop.  */}
            <div className="flex flex-col lg:flex-row-reverse lg:items-start gap-4 lg:gap-8">
                <DateJourneyNav hook={hook} text={text.nav} typeLabels={typeLabels} />
                <div className="flex-1 min-w-0">
                    <DateJourneyPanel hook={hook} text={text.panel} typeLabels={typeLabels} />
                </div>
            </div>

            {/* The "N releases across M dates" tally lives in the rail header —
                it is the rail's own summary, so the page does not repeat it. */}

            {/* ── Create modal ─────────────────────────────────────────────── */}
            <Modal
                open={hook.createOpen}
                onClose={hook.closeCreate}
                title={text.modals.createTitle}
                footer={
                    <>
                        <Button variant="ghost" onClick={hook.closeCreate} disabled={hook.saving}>
                            {text.actions.cancel}
                        </Button>
                        <Button variant="primary" loading={hook.saving} onClick={hook.handleCreate}>
                            {text.actions.create}
                        </Button>
                    </>
                }
            >
                <ApiErrorAlert error={hook.apiError} onDismiss={() => hook.setApiError(null)} className="mb-4" />
                <ChangelogForm form={hook.form} onChange={hook.handleFormChange} text={text.form} typeLabels={typeLabels} />
            </Modal>

            {/* ── Edit modal ───────────────────────────────────────────────── */}
            <Modal
                open={!!hook.editTarget}
                onClose={hook.closeEdit}
                title={text.modals.editTitle}
                footer={
                    <>
                        <Button variant="ghost" onClick={hook.closeEdit} disabled={hook.saving}>
                            {text.actions.cancel}
                        </Button>
                        <Button variant="primary" loading={hook.saving} onClick={hook.handleUpdate}>
                            {text.actions.save}
                        </Button>
                    </>
                }
            >
                <ApiErrorAlert error={hook.apiError} onDismiss={() => hook.setApiError(null)} className="mb-4" />
                <ChangelogForm form={hook.form} onChange={hook.handleFormChange} text={text.form} typeLabels={typeLabels} />
            </Modal>

            {/* ── Delete confirm modal ─────────────────────────────────────── */}
            <Modal
                open={!!hook.deleteTarget}
                onClose={hook.closeDelete}
                title={text.modals.deleteTitle}
                variant="danger"
                footer={
                    <>
                        <Button variant="ghost" onClick={hook.closeDelete} disabled={hook.deleting}>
                            {text.actions.cancel}
                        </Button>
                        <Button variant="danger" loading={hook.deleting} onClick={hook.handleDelete}>
                            {text.actions.delete}
                        </Button>
                    </>
                }
            >
                <ApiErrorAlert error={hook.apiError} onDismiss={() => hook.setApiError(null)} className="mb-4" />
                <p className={`text-sm ${BASE_COLOR_TEXT}`}>
                    {text.modals.deleteLead}
                    <span className="font-semibold">&ldquo;{hook.deleteTarget?.title}&rdquo;</span>
                    {text.modals.deleteTail}
                </p>
            </Modal>
        </div>
    );
}

// ── Export ────────────────────────────────────────────────────────────────────

/** Client island. `text` is the server-read feature text slice (props only; never imports the server loader). */
export default function ChangelogView({ text, hookText, typeLabels }: ChangelogViewProps) {
    return (
        <ErrorBoundary>
            <ChangelogContent text={text} hookText={hookText} typeLabels={typeLabels} />
        </ErrorBoundary>
    );
}
