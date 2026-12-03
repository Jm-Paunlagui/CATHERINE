import { ANIMATE_FADE_IN_UP, BASE_COLOR_TEXT } from "@/assets/styles/pre-set-styles";
import type { HelpText } from "@/features/support/help/i18n/en-US";

/** Static footer: prerendered into the HTML. Server-compatible. */
export function HelpFooter({ text }: { text: HelpText["footer"] }) {
    return (
        <div className={`text-center py-6 ${ANIMATE_FADE_IN_UP}`}>
            <p className={`text-sm ${BASE_COLOR_TEXT} opacity-50`}>{text.prompt}</p>
            <p className={`mt-1 text-xs ${BASE_COLOR_TEXT} opacity-40`}>{text.contact}</p>
        </div>
    );
}

export default HelpFooter;
