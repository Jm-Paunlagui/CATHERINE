/**
 * LoadingSpinner.jsx — Centered loading indicator.
 *
 * Props:
 *   size     — 'sm' | 'md' | 'lg'  (default: 'md')
 *   fullPage — boolean — fills the viewport  (default: false)
 *   label    — optional text shown below the spinner
 */

import { TRANSITION_COLORS } from "@/assets/styles/pre-set-styles";

export type LoadingSpinnerSize = "sm" | "md" | "lg";

const SIZES: Record<LoadingSpinnerSize, string> = {
    sm: "w-5 h-5 border-2",
    md: "w-8 h-8 border-[3px]",
    lg: "w-12 h-12 border-4",
};

export interface LoadingSpinnerProps {
    size?: LoadingSpinnerSize;
    /** Fills the viewport. */
    fullPage?: boolean;
    /** Optional text shown below the spinner. */
    label?: string;
}

export function LoadingSpinner({ size = "md", fullPage = false, label }: LoadingSpinnerProps) {
    const spinner = (
        <div className="flex flex-col items-center gap-3">
            <div
                className={`${SIZES[size] ?? SIZES.md} rounded-full
                    border-(--accent-foreground) border-t-transparent animate-spin`}
            />
            {label && <p className="text-sm font-aumovio text-grey-400 animate-pulse">{label}</p>}
        </div>
    );

    if (fullPage) {
        return <div className={`flex items-center justify-center min-h-screen bg-(--bg-surface) ${TRANSITION_COLORS}`}>{spinner}</div>;
    }

    return <div className="flex items-center justify-center py-12">{spinner}</div>;
}

export default LoadingSpinner;
