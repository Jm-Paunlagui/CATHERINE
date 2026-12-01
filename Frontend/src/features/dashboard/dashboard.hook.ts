import { useEffect, useState } from "react";
import AuthService from "@/lib/auth/AuthService";
import type { AuthUser } from "@/types/auth";

/** Return shape of {@link useDashboard}. */
export interface UseDashboardResult {
    user: AuthUser | null;
    loading: boolean;
}

/**
 * Resolves the signed-in user for the dashboard.
 *
 * @returns The verified user (or null when signed out) and a loading flag.
 */
export function useDashboard(): UseDashboardResult {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        AuthService.isAuth().then((u) => {
            if (!cancelled) {
                setUser(u || null);
                setLoading(false);
            }
        });
        return () => {
            cancelled = true;
        };
    }, []);

    return { user, loading };
}
