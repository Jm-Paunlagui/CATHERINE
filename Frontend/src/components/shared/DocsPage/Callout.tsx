/**
 * Callout.tsx — Tinted note/warning box for documentation pages.
 *
 * Shared (tier 3) by docs-style views. Three tones map to semantic tokens.
 */

import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import { BASE_COLOR_TEXT } from "@/assets/styles/pre-set-styles";

export type CalloutTone = "blue" | "warn" | "danger" | "success";

const TONES: Record<CalloutTone, string> = {
    blue: "border-blue-400/30 bg-blue-400/5",
    warn: "border-warn-400/30 bg-warn-400/5",
    danger: "border-danger-400/30 bg-danger-400/5",
    success: "border-success-400/30 bg-success-400/5",
};

const TITLE_TONES: Record<CalloutTone, string> = {
    blue: "text-blue-500 dark:text-blue-300",
    warn: "text-(--warn-foreground)",
    danger: "text-(--danger-foreground)",
    success: "text-(--success-foreground)",
};

/**
 * @param {object} props
 * @param {"blue"|"warn"|"danger"|"success"} [props.tone="blue"]
 * @param {object} [props.icon]  React icon component.
 * @param {string}  props.title
 * @param {React.ReactNode} props.children
 * @returns {JSX.Element}
 */
export interface CalloutProps {
    tone?: CalloutTone;
    /** React icon component. */
    icon?: IconType;
    title: string;
    children?: ReactNode;
}

export function Callout({ tone = "blue", icon, title, children }: CalloutProps) {
    const Icon = icon;

    return (
        <div className={`mt-4 p-4 rounded-surface border ${TONES[tone]}`}>
            <p className={`text-sm font-semibold flex items-center gap-2 ${TITLE_TONES[tone]}`}>
                {Icon && <Icon aria-hidden="true" focusable="false" className="w-3.5 h-3.5" />}
                {title}
            </p>
            <div className={`text-sm mt-1 ${BASE_COLOR_TEXT} opacity-80`}>{children}</div>
        </div>
    );
}

export default Callout;
