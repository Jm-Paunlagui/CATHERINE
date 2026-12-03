/**
 * @fileoverview Acknowledge-alert confirm modal (Phase 4 — Alert
 * Acknowledgement). Small confirm with an optional note field; on confirm
 * calls `hook.confirmAcknowledge()`. Presentation only — all state and the
 * mutation itself live in metrics.hook.ts.
 */

import type { UseMetricsResult } from "@/features/systemadmin/metrics/metrics.hook";
import { Textarea } from "@/components/forms/Textarea";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

/**
 * @param {{ hook: UseMetricsResult }} props
 */
export default function AckAlertModal({ hook, text }: { hook: UseMetricsResult; text: SystemAdminText["logsManagement"]["metrics"]["ui"]["acknowledgement"] }) {
    return (
        <Modal
            open={hook.ackModalOpen}
            onClose={hook.closeAckModal}
            title={text.title}
            size="sm"
            footer={
                <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={hook.closeAckModal} disabled={hook.ackLoading}>
                        {text.cancel}
                    </Button>
                    <Button variant="primary" loading={hook.ackLoading} onClick={hook.confirmAcknowledge}>
                        {text.acknowledge}
                    </Button>
                </div>
            }
        >
            <div className="space-y-3">
                <div className="flex items-center gap-2">
                    <Badge variant="orange">{hook.ackTargetKey}</Badge>
                </div>

                <p className="text-sm text-black/70 dark:text-white/70">
                    {text.description.replaceAll("{hours}", String(hook.ackTtlHours))}
                </p>

                <Textarea label={text.noteLabel} name="ackNote" value={hook.ackNote} rows={3} placeholder={text.notePlaceholder} onChange={(e) => hook.setAckNote(e.target.value)} />
            </div>
        </Modal>
    );
}
