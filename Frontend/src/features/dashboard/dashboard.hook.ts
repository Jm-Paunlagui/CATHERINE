// @ts-nocheck — TS-MIGRATION: legacy file, not yet strictly typed. Remove this line when typed (docs/ts-migration.md).
import { useEffect, useState } from "react";
import AuthMiddleware from "@/lib/auth/AuthMiddleware";

/**
 * @returns {{ user: object|null, loading: boolean }}
 */
export function useDashboard() {
    const [user, setUser]       = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        AuthMiddleware.isAuth().then((u) => {
            if (!cancelled) {
                setUser(u || null);
                setLoading(false);
            }
        });
        return () => { cancelled = true; };
    }, []);

    return { user, loading };
}
