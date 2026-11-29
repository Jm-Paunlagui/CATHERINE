import { createElement } from "react";
import { toast as t, type ToastContent, type ToastOptions, type ToastPromiseParams, type Id } from "react-toastify";
import { copyToClipboard } from "@/utils/clipboard";
import { getStatusSeverity, getStatusTitle, type StatusSeverity } from "@/constants/httpStatus";
import { apiErrorOf, httpStatusOf, type ApiErrorDetail } from "@/types/api";

/** Standardised error shape consumed by `<ApiErrorAlert>`. */
export interface ExtractedApiError {
    title: string | null;
    code: number | null;
    message: string;
    requestId: string | null;
    type: string | null;
    details: ApiErrorDetail[] | null;
    hint: string | null;
    severity: StatusSeverity;
}

/**
 * Extract a standardised error shape from an Axios error for `<ApiErrorAlert>`.
 *
 * Returns the server title, HTTP code, message, requestId, and — when the
 * backend includes them — the structured `error.type`, `error.details`, and
 * `error.hint` fields. `error.stack` is **never** extracted (CWE-209 — stack
 * traces must not render in the UI even when the server includes them in
 * development mode).
 *
 * `title` and `severity` fall back to the shared status map in
 * `src/constants/httpStatus.js` when the server sent no envelope — an Axios
 * timeout, a DNS failure, or an edge-proxy 5xx all reach a catch block with
 * `response === undefined`, and an alert with a blank heading reads as a bug
 * in the app rather than a failure to reach it.
 *
 * @param err - the caught value (typically an Axios error, optionally carrying `requestId`)
 * @param fallbackMsg - message used when the server sent none
 */
export function extractApiError(err: unknown, fallbackMsg = "An unexpected error occurred."): ExtractedApiError {
    const data = apiErrorOf(err);
    const errBody = data?.error;
    const code = data?.code ?? httpStatusOf(err) ?? null;
    const errRequestId = typeof err === "object" && err !== null ? (err as { requestId?: string }).requestId : undefined;
    return {
        title: data?.title ?? (code == null ? null : getStatusTitle(code)),
        code,
        message: data?.message ?? fallbackMsg,
        requestId: errRequestId ?? data?.requestId ?? null,
        type: errBody?.type ?? null,
        details: Array.isArray(errBody?.details) ? errBody.details : null,
        hint: errBody?.hint ?? null,
        severity: getStatusSeverity(code),
    };
}

/** Render an API error toast with the server message and a copyable Request ID. */
function ApiErrorContent({ message, requestId }: { message: string; requestId: string | null }) {
    const handleCopy = () => {
        if (requestId) copyToClipboard(requestId);
    };
    return createElement(
        "div",
        { className: "flex flex-col gap-1" },
        createElement("span", null, message),
        requestId &&
            createElement(
                "button",
                {
                    type: "button",
                    onClick: handleCopy,
                    className: "text-[10px] font-mono opacity-70 hover:opacity-100 text-left cursor-copy transition-opacity",
                    title: "Click to copy Request ID",
                },
                `ID: ${requestId}`,
            ),
    );
}

export const toast = {
    success: (msg: ToastContent, opts?: ToastOptions) => t.success(msg, opts),
    error: (msg: ToastContent, opts?: ToastOptions) => t.error(msg, opts),
    warning: (msg: ToastContent, opts?: ToastOptions) => t.warning(msg, opts),
    info: (msg: ToastContent, opts?: ToastOptions) => t.info(msg, opts),
    loading: (msg: ToastContent, opts?: ToastOptions) => t.loading(msg, opts),
    dismiss: (id?: Id) => t.dismiss(id),
    promise: <T>(promise: Promise<T> | (() => Promise<T>), { loading, success, error }: { loading?: ToastPromiseParams<T>["pending"]; success?: ToastPromiseParams<T>["success"]; error?: ToastPromiseParams<T>["error"] }, opts?: ToastOptions<T>) => t.promise(promise, { pending: loading, success, error }, opts),

    /**
     * Display an API error toast with the server message and Request ID.
     *
     * @deprecated Prefer `setApiError(extractApiError(err, msg))` + `<ApiErrorAlert>` for
     * inline display with a copyable Request ID. All feature hooks now use the inline
     * pattern. This method is retained only for edge cases where no inline error area
     * exists (e.g., a fire-and-forget background job with no UI surface).
     *
     * @param err - the caught value
     * @param fallbackMsg - message used when the server sent none
     * @param opts - react-toastify options
     */
    apiError: (err: unknown, fallbackMsg = "An unexpected error occurred.", opts?: ToastOptions) => {
        const { message, requestId } = extractApiError(err, fallbackMsg);
        return t.error(createElement(ApiErrorContent, { message, requestId }), { autoClose: 8000, ...opts });
    },
};
