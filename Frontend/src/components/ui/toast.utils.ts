import { createElement } from "react";
import type { ToastContent, ToastOptions, ToastPromiseParams, Id } from "react-toastify";
import { requestToastContainer } from "@/components/ui/toastContainerStore";
import { copyToClipboard } from "@/utils/clipboard";
import clientLogger from "@/utils/clientLogger";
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

type ToastApi = typeof import("react-toastify").toast;
type ToastMethod = "success" | "error" | "warning" | "info" | "loading";

let toastifyModule: Promise<typeof import("react-toastify")> | undefined;
let nextToastId = 0;

function loadToastify(): Promise<typeof import("react-toastify")> {
    if (!toastifyModule) {
        toastifyModule = import("react-toastify").catch((error: unknown) => {
            toastifyModule = undefined;
            throw error;
        });
    }
    return toastifyModule;
}

function reportToastifyFailure(error: unknown): void {
    void clientLogger.error(error instanceof Error ? error : String(error));
}

function dispatchToast(action: (api: ToastApi) => void): void {
    requestToastContainer();
    void loadToastify().then(({ toast: api }) => action(api)).catch(reportToastifyFailure);
}

function showToast(method: ToastMethod, message: ToastContent, options?: ToastOptions): Id {
    const id = options?.toastId ?? `catherine-toast-${++nextToastId}`;
    dispatchToast((api) => {
        const toastOptions = { ...options, toastId: id };
        switch (method) {
            case "success":
                api.success(message, toastOptions);
                break;
            case "error":
                api.error(message, toastOptions);
                break;
            case "warning":
                api.warning(message, toastOptions);
                break;
            case "info":
                api.info(message, toastOptions);
                break;
            case "loading":
                api.loading(message, toastOptions);
                break;
        }
    });
    return id;
}

/**
 * Toast helpers with a synchronous ID API and on-demand React Toastify loading.
 *
 * @example toast.success("Saved")
 */
export const toast = {
    success: (msg: ToastContent, opts?: ToastOptions) => showToast("success", msg, opts),
    error: (msg: ToastContent, opts?: ToastOptions) => showToast("error", msg, opts),
    warning: (msg: ToastContent, opts?: ToastOptions) => showToast("warning", msg, opts),
    info: (msg: ToastContent, opts?: ToastOptions) => showToast("info", msg, opts),
    loading: (msg: ToastContent, opts?: ToastOptions) => showToast("loading", msg, opts),
    dismiss: (id?: Id) => {
        void loadToastify().then(({ toast: api }) => api.dismiss(id)).catch(reportToastifyFailure);
    },
    promise: <T>(
        promise: Promise<T> | (() => Promise<T>),
        { loading, success, error }: { loading?: ToastPromiseParams<T>["pending"]; success?: ToastPromiseParams<T>["success"]; error?: ToastPromiseParams<T>["error"] },
        opts?: ToastOptions<T>,
    ) => {
        const resolvedPromise = typeof promise === "function" ? promise() : promise;
        // Observe fast rejections while the lazy Toastify chunk loads; callers still receive the original promise.
        void resolvedPromise.catch(() => undefined);
        dispatchToast((api) => api.promise(resolvedPromise, { pending: loading, success, error }, opts));
        return resolvedPromise;
    },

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
        return showToast("error", createElement(ApiErrorContent, { message, requestId }), { autoClose: 8000, ...opts });
    },
};
