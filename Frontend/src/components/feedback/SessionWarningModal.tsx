/**
 * SessionWarningModal — Proactive session-expiry dialog.
 *
 * Driven entirely by useSessionWarning. The modal is non-dismissible
 * (backdrop click and Escape are no-ops) — the user must choose an action.
 */

import Button from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useSessionWarning } from "@/hooks/useSessionWarning";
import { formatText } from "@/i18n/format";
import { useDictionary } from "@/i18n/LocaleProvider";

export default function SessionWarningModal() {
    const dict = useDictionary();
    const { visible, countdown, extending, extendSession, signOut } = useSessionWarning();
    const countdownCopy = countdown === 1 ? dict.sharedControls.sessionExpiresOneSecond : formatText(dict.sharedControls.sessionExpiresManySeconds, { count: countdown });

    return (
        <Modal
            open={visible}
            onClose={() => {}}
            title={dict.sharedControls.sessionExpiringSoon}
            size="sm"
            footer={
                <>
                    <Button variant="ghost" onClick={signOut} disabled={extending}>
                        {dict.common.signOut}
                    </Button>
                    <Button variant="primary" loading={extending} onClick={extendSession}>
                        {dict.sharedControls.extendSession}
                    </Button>
                </>
            }
        >
            <div className="flex flex-col items-center gap-4 py-2">
                <div className="text-7xl font-aumovio-bold text-(--accent-foreground) tabular-nums leading-none">{countdown}</div>
                <p className="text-sm text-grey-600 dark:text-grey-400 text-center">{countdownCopy}</p>
                <p className="text-sm text-grey-600 dark:text-grey-400 text-center">{dict.sharedControls.sessionExtensionPrompt}</p>
            </div>
        </Modal>
    );
}
