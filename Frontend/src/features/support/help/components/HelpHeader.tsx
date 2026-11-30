import { ANIMATE_FADE_IN_UP, ANIM_DELAY_0, BASE_COLOR_TEXT, GRADIENT_COLOR_TEXT, TITLE_COLOR_TEXT } from "@/assets/styles/pre-set-styles";
import type { HelpText } from "@/features/support/help/i18n/en-US";

/** Static heading: prerendered into the HTML (no search-param dependency). Server-compatible. */
export function HelpHeader({ text }: { text: HelpText["header"] }) {
    return (
        <div className={`${ANIMATE_FADE_IN_UP} ${ANIM_DELAY_0}`}>
            <h1 className={`text-3xl font-extrabold ${TITLE_COLOR_TEXT}`}>
                {text.titleLead}
                <span className={GRADIENT_COLOR_TEXT}>{text.titleAccent}</span>
            </h1>
            <p className={`mt-1 text-sm ${BASE_COLOR_TEXT} opacity-70`}>{text.subtitle}</p>
        </div>
    );
}

export default HelpHeader;
