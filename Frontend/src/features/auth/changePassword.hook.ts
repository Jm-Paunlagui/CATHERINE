/**
 * changePassword.hook.ts — Change Password state and handlers.
 *
 * Business logic layer. Imports changePassword.api.ts.
 * Views import this hook — never the API file directly.
 *
 * Responsibilities:
 *   - Form state (currentPassword, newPassword, confirmPassword)
 *   - Client-side validation: non-empty, passwords match, new ≠ current
 *   - Calls PATCH auth/change-password
 *   - On success: refreshes stored user, clears auth cache + session-bound CSRF token, navigates to the
 *     role's landing page (see roleRedirect.ts)
 *   - Shake animation trigger (shaking / setShaking)
 */

import { useCallback, useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useNavigate } from "@/lib/navigation";
import { extractApiError, toast, type ExtractedApiError } from "@/components/ui/toast.utils";
import AuthService from "@/lib/auth/AuthService";
import { changePasswordApi } from "@/features/auth/changePassword.api";
import { getLandingPath } from "@/features/auth/roleRedirect";
import type { AuthText } from "@/features/auth/i18n/en-US";

/** Change-password form fields. */
export interface ChangePasswordForm {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}

/** Return shape of {@link useChangePassword}. */
export interface UseChangePasswordResult {
    form: ChangePasswordForm;
    handleChange: (e: ChangeEvent<HTMLInputElement>) => void;
    loading: boolean;
    error: string;
    setError: (value: string) => void;
    apiError: ExtractedApiError | null;
    setApiError: (value: ExtractedApiError | null) => void;
    isPasswordValid: boolean;
    setIsPasswordValid: (value: boolean) => void;
    shaking: boolean;
    setShaking: (value: boolean) => void;
    handleSubmit: (e?: FormEvent) => Promise<boolean>;
    isDefaultPassword: boolean;
    isTemporaryPassword: boolean;
    temporaryPasswordExpiresAt: string | number | null;
}

const EMPTY_FORM: ChangePasswordForm = {
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
};

/**
 * Core hook for the Change Password feature.
 *
 * @returns All state and handlers consumed by ChangePassword.view.tsx
 */
export const useChangePassword = (text: AuthText["changePassword"]): UseChangePasswordResult => {
    const [form, setForm] = useState<ChangePasswordForm>(EMPTY_FORM);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [apiError, setApiError] = useState<ExtractedApiError | null>(null);
    const [isPasswordValid, setIsPasswordValid] = useState(false);
    const [shaking, setShaking] = useState(false);
    const [isDefaultPassword, setIsDefaultPassword] = useState(false);
    // Emailed temporary password (admin onboarding): the session can only
    // change it, and it stops working at this instant.
    const [isTemporaryPassword, setIsTemporaryPassword] = useState(false);
    const [temporaryPasswordExpiresAt, setTemporaryPasswordExpiresAt] = useState<string | number | null>(null);
    const navigate = useNavigate();

    // Resolve isDefaultPassword from the server-verified user object.
    // AuthService.isAuth() is async — never call it synchronously at render.
    useEffect(() => {
        let cancelled = false;
        AuthService.isAuth().then((user) => {
            if (!cancelled && user) {
                setIsDefaultPassword(user.isDefaultPassword === true);
                setIsTemporaryPassword(user.isTemporaryPassword === true);
                const expiresAt = user.temporaryPasswordExpiresAt;
                setTemporaryPasswordExpiresAt(typeof expiresAt === "string" || typeof expiresAt === "number" ? expiresAt : null);
            }
        });
        return () => {
            cancelled = true;
        };
    }, []);

    const handleChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        setError("");
    }, []);

    /**
     * Validates all fields before submission.
     * Returns an error string when invalid, empty string when valid.
     *
     * @returns {string}
     */
    const validate = useCallback(() => {
        if (!form.currentPassword.trim()) return text.validation.currentRequired;
        if (!form.newPassword.trim()) return text.validation.newRequired;
        if (!form.confirmPassword.trim()) return text.validation.confirmRequired;
        if (form.newPassword !== form.confirmPassword) return text.validation.mismatch;
        if (!isPasswordValid) return text.validation.requirements;
        if (form.currentPassword === form.newPassword) return text.validation.mustDiffer;

        // Note: server enforces the default-password constraint authoritatively.
        // No client-side check is needed here — it would require exposing the
        // default password in the frontend bundle (CWE-312 / M-16).

        return "";
    }, [form, isPasswordValid, text]);

    /**
     * Form submission handler.
     * Validates → calls API → updates stored user → navigates to /dashboard.
     */
    const handleSubmit = useCallback(
        async (e?: FormEvent): Promise<boolean> => {
            if (e?.preventDefault) e.preventDefault();

            const validationError = validate();
            if (validationError) {
                setError(validationError);
                setShaking(true);
                return false;
            }

            setLoading(true);
            setError("");
            setApiError(null);
            try {
                const res = await changePasswordApi.changePassword({
                    currentPassword: form.currentPassword,
                    newPassword: form.newPassword,
                });

                const user = res.data?.data?.user;
                if (user) {
                    // Update only the non-PII expiry hint — no user payload in localStorage (CWE-312)
                    const SESSION_TIMEOUT_MS = parseInt(process.env.NEXT_PUBLIC_SESSION_TIMEOUT_MS ?? String(30 * 60 * 1000), 10);
                    localStorage.setItem("session_exp", String(Date.now() + SESSION_TIMEOUT_MS));
                }

                AuthService.resetSessionBoundState(); // new session cookies were issued
                toast.success(res.data?.message || text.updated);
                navigate(getLandingPath(user?.role));
                return true;
            } catch (err: unknown) {
                setApiError(extractApiError(err, text.updateFailed));
                setShaking(true);
                return false;
            } finally {
                setLoading(false);
            }
        },
        [form, validate, navigate, text],
    );

    return {
        form,
        handleChange,
        loading,
        error,
        setError,
        apiError,
        setApiError,
        isPasswordValid,
        setIsPasswordValid,
        shaking,
        setShaking,
        handleSubmit,
        isDefaultPassword,
        isTemporaryPassword,
        temporaryPasswordExpiresAt,
    };
};
