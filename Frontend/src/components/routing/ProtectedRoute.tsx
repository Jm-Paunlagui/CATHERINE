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
import AuthMiddleware from "@/lib/auth/AuthMiddleware";
import { Navigate, useLocation } from "@/lib/navigation";
import type { ApiErrorBody, AuthUser, Role } from "@/types/auth";
import { recordLastLocation } from "@/utils/lastLocation";

export interface ProtectedRouteProps {
    role?: readonly Role[] | null;
    check?: ((user: AuthUser) => boolean) | null;
    redirectTo?: string;
    children: ReactNode;
}

type GuardStatus = "checking" | "allowed" | "denied";

export default function ProtectedRoute({ role = null, check = null, redirectTo = "/unauthorized", children }: ProtectedRouteProps) {
    const [status, setStatus] = useState<GuardStatus>("checking");
    const [serverError, setServerError] = useState<ApiErrorBody | null>(null);
    const [verifiedUserId, setVerifiedUserId] = useState<string | number | null>(null);
    const { pathname, search } = useLocation();

    // Remember the last page this user was ALLOWED onto, so "home" from an error page and a
    // signed-in visit to "/" or "/auth" return them here (utils/lastLocation). Re-runs on every
    // child-route change: the guard's layout does not remount between sibling pages.
    useEffect(() => {
        if (status === "allowed" && verifiedUserId != null) recordLastLocation(`${pathname}${search}`, verifiedUserId);
    }, [status, verifiedUserId, pathname, search]);

    useEffect(() => {
        let cancelled = false;

        const verify = async () => {
            const user = await AuthMiddleware.isAuth();
            if (cancelled) return;

            if (!user) {
                setServerError(AuthMiddleware.consumeLastError());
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
    return <>{children}</>;
}
