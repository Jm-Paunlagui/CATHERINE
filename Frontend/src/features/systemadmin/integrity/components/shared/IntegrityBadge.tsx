/**
 * IntegrityBadge — HMAC integrity verdict as a coloured pill.
 *
 * VERIFIED → green + check · TAMPERED → red + warning · unknown → grey dash.
 *
 * Feature-local (not the shared VerifyStatusBadge, which carries upload-stepper
 * vocabulary). Used by every Integrity Center tab.
 *
 */

import { faCircleCheck, faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Badge from "@/components/ui/Badge";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

export interface IntegrityBadgeProps {
    integrity?: "VERIFIED" | "TAMPERED" | string;
    text: SystemAdminText["integrity"];
}

export function IntegrityBadge({ integrity, text }: IntegrityBadgeProps) {
    if (integrity === "VERIFIED") {
        return (
            <Badge variant="green" pill>
                <FontAwesomeIcon icon={faCircleCheck} className="mr-1 text-xs" />
                {text.ui.verified}
            </Badge>
        );
    }

    if (integrity === "TAMPERED") {
        return (
            <Badge variant="red" pill>
                <FontAwesomeIcon icon={faTriangleExclamation} className="mr-1 text-xs" />
                {text.ui.tampered}
            </Badge>
        );
    }

    return (
        <Badge variant="grey" pill>
            —
        </Badge>
    );
}

export default IntegrityBadge;
