import { BASE_COLOR_TEXT, GRADIENT_COLOR_TEXT, TITLE_COLOR_TEXT } from "@/assets/styles/pre-set-styles";
import type { ChangelogText } from "@/features/support/changelog/i18n/en-US";

/** Static heading: prerendered into the HTML (page fallback + view). Server-compatible. */
export function ChangelogHeading({ text }: { text: ChangelogText["heading"] }) {
    return (
        <div>
            <h1 className={`text-3xl font-extrabold ${TITLE_COLOR_TEXT}`}>
                {text.titleLead}
                <span className={GRADIENT_COLOR_TEXT}>{text.titleAccent}</span>
            </h1>
            <p className={`mt-1 text-sm ${BASE_COLOR_TEXT} opacity-70`}>{text.subtitle}</p>
        </div>
    );
}

export default ChangelogHeading;
