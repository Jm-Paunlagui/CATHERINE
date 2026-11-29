/**
 * API envelope types — the CONTRACT every typed frontend module uses.
 *
 * Mirrors Backend/src/constants/responses/index.ts (the code is the authority):
 *   sendSuccess → { status: "success", code, message, requestId, data }
 *   sendError   → { status: "error", code, title, message, requestId,
 *                   error: { type, details?, hint?, reasons?, stack? } }
 *
 * Rules for typing a module:
 * - Type the response with `httpClient.get<ApiSuccess<Foo>>(...)`; `res.data.data` is `Foo`.
 * - Type caught errors as `unknown` and narrow with `apiErrorOf(err)` — never `catch (e: any)`.
 * - Money stays a decimal STRING (`MoneyString`) end to end; never `number`.
 * - Do not redeclare these shapes locally. Add a field here if the backend emits it.
 */
import type { AxiosError } from "axios";

/** Fixed-scale decimal string as serialised by the backend Money type, e.g. "1500.5000". */
export type MoneyString = string;

export interface ApiSuccess<T> {
    status: "success";
    code: number;
    message: string;
    requestId: string | null;
    data: T;
}

/** One validation / field issue in `error.details`. */
export interface ApiErrorDetail {
    field?: string;
    issue?: string | number;
    message?: string;
    [key: string]: unknown;
}

export interface ApiErrorEnvelope {
    status: "error";
    code: number;
    title: string;
    message: string;
    requestId: string | null;
    error: {
        type: string;
        details?: ApiErrorDetail[];
        hint?: string;
        reasons?: string[];
        /** Non-production only. Never render it (CWE-209). */
        stack?: string;
    };
}

/**
 * Backend CSRF 403 body. Same envelope as `ApiErrorEnvelope` but its `code` is a
 * STRING enum (e.g. "CSRF_TOKEN_INVALID"), not the numeric HTTP-style code the
 * AppError envelope carries — so it cannot be modelled by `ApiErrorEnvelope` directly.
 */
export interface CsrfErrorEnvelope extends Omit<ApiErrorEnvelope, "code"> {
    code: string;
}

/** Either envelope — what a response body can be before `status` is checked. */
export type ApiEnvelope<T> = ApiSuccess<T> | ApiErrorEnvelope;

/** Axios error carrying the backend error envelope (body may be absent on network failure). */
export type ApiAxiosError = AxiosError<Partial<ApiErrorEnvelope> | undefined>;

/** Narrow an unknown thrown value to the backend error body, or null. */
export function apiErrorOf(err: unknown): Partial<ApiErrorEnvelope> | null {
    if (typeof err !== "object" || err === null) return null;
    const data = (err as { response?: { data?: unknown } }).response?.data;
    return typeof data === "object" && data !== null ? (data as Partial<ApiErrorEnvelope>) : null;
}

/** HTTP status of an unknown thrown value (Axios error), or null. */
export function httpStatusOf(err: unknown): number | null {
    if (typeof err !== "object" || err === null) return null;
    const status = (err as { response?: { status?: unknown } }).response?.status;
    return typeof status === "number" ? status : null;
}
