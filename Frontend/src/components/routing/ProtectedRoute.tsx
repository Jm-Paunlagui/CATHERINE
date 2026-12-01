"use client";

/**
 * ProtectedRoute — dynamic access-control guard.
 *
 * Ships a MECHANISM, not a hardcoded permission set. In the App Router it wraps
 * a route group's `layout.tsx`, so every page under that group is guarded:
 *
 *   // src/app/[lang]/(sadmin)/layout.tsx
 *   export default function Layout({ children }: { children: ReactNode }) {
 *       return <ProtectedRoute role={[ROLES.SADMIN]}>{children}</ProtectedRoute>;
 *   }
 *
 * Props:
 *   role        — allowed role STRINGS (ROLES in @/types/auth). `user.role` is the
 *                 T_ADMINS_DEV.ROLE string; a numeric array matches nothing and
 *                 silently denies everyone — the `Role` type now rejects it at compile time.
 *   check       — predicate `(user) => boolean` — define fine-grained permissions here.
 *   redirectTo  — locale-free path when denied (default "/unauthorized").
 *
 * Client-side guard only: it is UX, not access control. Every protected endpoint
 * is enforced server-side.
 */

import { useEffect, useState, type ReactNode } from "react";

import LoadingScreen from "@/components/layout/LoadingScreen";
import AuthService from "@/lib/auth/AuthService";
import { Navigate, useLocation, useSearchParams } from "@/lib/navigation";
import type { AppPath } from "@/lib/navigation/types";
import type { ApiErrorBody, AuthUser, Role } from "@/types/auth";
import { recordLastLocation } from "@/utils/lastLocation";

export interface ProtectedRouteProps {
    role?: readonly Role[] | null;
    check?: ((user: AuthUser) => boolean) | null;
    redirectTo?: AppPath;
    children: ReactNode;
}

type GuardStatus = "checking" | "allowed" | "denied";

/**
 * Records the last page this user was ALLOWED onto (utils/lastLocation), so "home" from an error page and a
 * signed-in visit to "/" or "/auth" return them here. Re-runs on every path or query change: the guard's layout
 * does not remount between sibling pages. Rendered only once `status === "allowed"` (post-effect, client only),
 * so its reactive `useSearchParams()` never runs during prerender and cannot CSR-bail the page.
 */
function RecordLastLocation({ userId }: { userId: string | number }): null {
    const { pathname } = useLocation();
    const [params] = useSearchParams();
    const qs = params.toString();
    useEffect(() => {
        recordLastLocation(qs ? `${pathname}?${qs}` : pathname, userId);
    }, [pathname, qs, userId]);
    return null;
}

export default function ProtectedRoute({ role = null, check = null, redirectTo = "/unauthorized", children }: ProtectedRouteProps) {
    const [status, setStatus] = useState<GuardStatus>("checking");
    const [serverError, setServerError] = useState<ApiErrorBody | null>(null);
    const [verifiedUserId, setVerifiedUserId] = useState<string | number | null>(null);

    useEffect(() => {
        let cancelled = false;

        const verify = async () => {
            const user = await AuthService.isAuth();
            if (cancelled) return;

            if (!user) {
                setServerError(AuthService.consumeLastError());
                setStatus("denied");
                return;
            }
            if (role && !role.includes(user.role)) {
                setStatus("denied");
                return;
            }
            if (check && !check(user)) {
                setStatus("denied");
                return;
            }
            setVerifiedUserId(user.userId ?? null);
            setStatus("allowed");
        };

        void verify();
        return () => {
            cancelled = true;
        };
    }, [role, check]);

    if (status === "checking") return <LoadingScreen />;
    if (status === "denied") return <Navigate to={redirectTo} replace state={serverError ? { _serverError: serverError } : undefined} />;
    return (
        <>
            {verifiedUserId != null && <RecordLastLocation userId={verifiedUserId} />}
            {children}
        </>
    );
}
