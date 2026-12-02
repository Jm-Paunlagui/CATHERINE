"use client";

/**
 * Logout.view.tsx — Logout page.
 * Delegates to useAuth().logout which calls the backend (clears HTTP-only
 * token cookies), clears local state, and navigates to /auth.
 */

import { useEffect, useRef } from "react";
import { ErrorBoundary } from "@/components/feedback/ErrorBoundary";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/features/auth/auth.hook";
import type { AuthHookText, AuthText } from "@/features/auth/i18n/en-US";

export interface LogoutViewProps {
    text: AuthText["logout"];
    hookText: AuthHookText;
}

export default function LogoutView({ text, hookText }: LogoutViewProps) {
    const { logout } = useAuth(hookText);
    const hasRun = useRef(false);

    useEffect(() => {
        if (hasRun.current) return;
        hasRun.current = true;
        logout();
    }, [logout]);

    return (
        <ErrorBoundary>
            <Spinner fullPage size="lg" label={text.signingOut} />
        </ErrorBoundary>
    );
}
