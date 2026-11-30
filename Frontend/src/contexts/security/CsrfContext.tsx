"use client";

/**
 * CsrfContext — React context wrapper around CsrfService singleton.
 *
 * Starts the CSRF boot in the background on mount (non-blocking: children render immediately) and exposes token state for
 * debug UIs or status displays. HttpClient uses CsrfService
 * directly — you rarely need useCsrf() in feature code.
 */

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import csrfService, { type CsrfErrorBody, type CsrfFetchError, type CsrfService } from "@/lib/security/CsrfService";

/** Structured boot failure — lets the boot gate branch on status / Retry-After. */
export interface CsrfErrorDetail {
    status: number;
    headers: Record<string, string>;
    data: CsrfErrorBody | null;
    requestId: string | null;
}

/** Value exposed by CsrfContext / `useCsrf()`. */
export interface CsrfContextValue {
    csrfToken: string | null;
    loading: boolean;
    error: string | null;
    errorDetail: CsrfErrorDetail | null;
    isInitialized: boolean;
    refreshToken: () => Promise<void>;
    clearToken: () => void;
    manager: CsrfService;
}

const CsrfContext = createContext<CsrfContextValue | null>(null);

function errorMessage(err: unknown): string {
    return err instanceof Error ? err.message : String(err);
}

export function CsrfProvider({ children }: { children: ReactNode }) {
    const [csrfToken, setCsrfToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    // Structured failure for consumers that must branch on status (main.jsx's
    // boot gate): { status, retryAfter-source headers/data, requestId }.
    const [errorDetail, setErrorDetail] = useState<CsrfErrorDetail | null>(null);
    const [isInitialized, setIsInitialized] = useState(false);
    const initialized = useRef(false);

    useEffect(() => {
        if (initialized.current) return;
        initialized.current = true;

        const init = async () => {
            try {
                setLoading(true);
                setError(null);
                setErrorDetail(null);
                const token = await csrfService.startBoot();
                setCsrfToken(token);
                setIsInitialized(true);
            } catch (err: unknown) {
                const fetchErr = err as CsrfFetchError;
                setError(errorMessage(err));
                setErrorDetail(fetchErr.response ? { status: fetchErr.response.status, headers: fetchErr.response.headers, data: fetchErr.response.data, requestId: fetchErr.requestId ?? null } : null);
                initialized.current = false;
            } finally {
                setLoading(false);
            }
        };

        init();
    }, []);

    useEffect(() => {
        if (!isInitialized) return;
        const unsubscribe = csrfService.addListener((token: string | null) => {
            setCsrfToken(token);
        });
        // Passive effects run after commit; a rotation that notified in the gap
        // between init resolving and this subscribe is never replayed. Resync once.
        const current = csrfService.getToken();
        if (current) setCsrfToken(current);
        return unsubscribe;
    }, [isInitialized]);

    const refreshToken = async () => {
        try {
            setLoading(true);
            const token = await csrfService.forceRefresh();
            setCsrfToken(token);
        } catch (err: unknown) {
            setError(errorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const clearToken = () => {
        csrfService.clearToken();
        setCsrfToken(null);
        setIsInitialized(false);
        initialized.current = false;
    };

    return (
        <CsrfContext.Provider
            value={{
                csrfToken,
                loading,
                error,
                errorDetail,
                isInitialized,
                refreshToken,
                clearToken,
                manager: csrfService,
            }}
        >
            {children}
        </CsrfContext.Provider>
    );
}

export function useCsrf(): CsrfContextValue {
    const ctx = useContext(CsrfContext);
    if (!ctx) throw new Error("useCsrf must be used within CsrfProvider");
    return ctx;
}
