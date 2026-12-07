/**
 * ErrorFallback — the single presentational error UI.
 *
 * Shared by the class `ErrorBoundary` (shell chrome / component-level) and the App Router segment
 * boundary `src/app/[lang]/error.tsx`, so both render identical markup.
 *
 * CWE-209: the error message is rendered in non-production builds ONLY. A production build shows
 * the generic copy plus the support Request ID, never a message or stack.
 */
import RequestIdTag from "@/components/feedback/RequestIdTag";
import { useDictionary } from "@/i18n/LocaleProvider";

export interface ErrorFallbackProps {
    /** Server-assigned (or HttpClient-attached) Request ID shown for support tracing. */
    requestId?: string | null;
    /** The caught error; its message is shown in development only. */
    error?: { message?: string } | null;
    /** "Try again" handler (ErrorBoundary state reset, or Next's `reset()`). */
    onRetry: () => void;
}

export function ErrorFallback({ requestId = null, error = null, onRetry }: ErrorFallbackProps) {
    const dict = useDictionary();
    return (
        <div className="flex flex-col items-center justify-center min-h-55 p-6 text-center">
            {/* ── Icon ── */}
            <div
                className="w-12 h-12 mb-4 rounded-full bg-danger-100 dark:bg-danger-400/10
                        flex items-center justify-center text-(--danger-foreground) text-xl font-aumovio-bold"
            >
                !
            </div>

            {/* ── Primary message ── */}
            <h2 className="text-base font-aumovio-bold text-black/85 dark:text-white/85 mb-1">{dict.errors.generic.title}</h2>
            <p className="text-sm font-aumovio text-grey-500 dark:text-grey-400 max-w-xs leading-relaxed">{dict.errors.generic.description}</p>

            {/* ── Metadata footer ── */}
            {requestId && (
                <div className="mt-4 mb-4 px-4 py-3 rounded-control bg-grey-100/60 dark:bg-white/5 border border-grey-200/50 dark:border-white/5">
                    <RequestIdTag requestId={requestId} className="text-[11px] text-grey-400 dark:text-grey-500 hover:text-(--accent-foreground)" title={dict.sharedControls.copyRequestIdForSupportTooltip} />
                </div>
            )}

            {/* ── Action ── */}
            <button
                onClick={onRetry}
                className="px-4 py-2 text-sm font-aumovio-bold text-(--accent-foreground)
                        bg-orange-400/10 border border-orange-400/25 rounded-control
                        hover:bg-orange-400 hover:text-(--on-accent-text) transition-all duration-(--duration-fast)"
            >
                {dict.common.retry}
            </button>

            {/* ── Dev-only message ── */}
            {process.env.NODE_ENV !== "production" && error && (
                <pre
                    className="mt-4 text-left text-xs text-(--danger-foreground) bg-danger-100 dark:bg-danger-400/10
                            p-3 rounded-control max-w-full overflow-auto"
                >
                    {error.message}
                </pre>
            )}
        </div>
    );
}

export default ErrorFallback;
