/**
 * TemporaryPasswordRecipient — where the emailed temporary password goes.
 *
 * Used by the Add Admin and Reset Password dialogs. The server generates the
 * password and emails it; this component only says where it will go and, when
 * the account profile has no address, collects one. That typed address is used
 * once and never saved.
 *
 * Props:
 *   id            — input id (unique per dialog)
 *   emailHint     — masked profile address, e.g. "j***@corp.com", or null
 *   needsEmail    — true when the profile has no usable address (or the server said so)
 *   value         — typed address
 *   onChange      — (value: string) => void
 */

import { EnvelopeIcon } from "@heroicons/react/24/outline";
import { Input } from "@/components/forms/Input";
import { Alert } from "@/components/ui/Alert";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

export interface TemporaryPasswordRecipientProps {
    /** Input id (unique per dialog). */
    id: string;
    /** Masked profile address, e.g. "j***@corp.com", or null. */
    emailHint?: string | null;
    /** True when the profile has no usable address (or the server said so). */
    needsEmail?: boolean;
    /** Typed address. */
    value?: string;
    onChange: (value: string) => void;
    text: SystemAdminText["adminManagement"]["components"]["temporaryPassword"];
}

export function TemporaryPasswordRecipient({ id, emailHint = null, needsEmail = false, value = "", onChange, text }: TemporaryPasswordRecipientProps) {
    return (
        <div className="space-y-3">
            <p className="text-xs font-aumovio-bold text-black/70 dark:text-white/70">{text.sectionTitle}</p>

            {needsEmail ? (
                <>
                    <Alert variant="warning" size="sm" title={text.missingEmailTitle}>
                        {text.missingEmailBody}
                    </Alert>
                    <Input id={id} name={id} type="email" label={text.emailLabel} value={value} onChange={(e) => onChange(e.target.value)} placeholder={text.emailPlaceholder} leftIcon={EnvelopeIcon} helper={text.emailHelper} autoComplete="off" required />
                </>
            ) : (
                <Alert variant="info" size="sm" icon={EnvelopeIcon}>
                    {text.deliveryNotice.replace("{address}", emailHint ?? text.addressOnFile)}
                </Alert>
            )}
        </div>
    );
}

export default TemporaryPasswordRecipient;
