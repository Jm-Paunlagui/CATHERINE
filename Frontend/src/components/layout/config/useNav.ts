/**
 * useNav — shared navigation hook for Navbar and Sidebar.
 *
 * Single source of truth for auth state, logout, and nav data.
 * Both layout components call this hook; neither duplicates the logic.
 *
 * Returns:
 *   user          — decoded user object (null when unauthenticated or loading)
 *   isLoading     — true while the auth check is in flight
 *   navGroups     — role-based nav groups from nav.config ([] when unauthenticated)
 *   profileItems  — profile + logout items (shape usable by both renderers).
 *   authFlatLinks — top-level authenticated links (e.g. Dashboard)
 *   publicLinks   — unauthenticated links (Home, Help, Sign In)
 *   logout        — fire-and-forget logout handler
 */

import { ArrowRightStartOnRectangleIcon, UserCircleIcon } from "@heroicons/react/24/outline";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "@/lib/navigation";

import { AuthService } from "@/lib/auth/AuthService";
import { AUTH_FLAT_LINKS, NAV_GROUPS, PUBLIC_LINKS } from "@/components/layout/config/nav.config";
import { useDictionary } from "@/i18n/LocaleProvider";
import { translateGroup, translateLink, type NavGroupConfig, type NavLinkConfig } from "@/i18n/nav";
import type { IconComponent } from "@/components/ui/types";
import type { BadgeProps } from "@/components/ui/Badge";
import type { AuthUser } from "@/types/auth";
import type { AppPath } from "@/lib/navigation/types";

/** One actionable entry of the profile menu. */
export interface NavProfileAction {
    id: string;
    name: string;
    label: string;
    href?: AppPath;
    /** Component ref so the renderer can apply className. */
    icon: IconComponent;
    danger: boolean;
    onClick?: () => void;
    badge?: { label: string; variant?: BadgeProps["variant"] };
    divider?: undefined;
}

/** A separator between profile menu entries. */
export interface NavProfileDivider {
    divider: true;
}

export type NavProfileItem = NavProfileAction | NavProfileDivider;

/** What {@link useNav} returns. */
export interface UseNavResult {
    /** Decoded user (null when unauthenticated or loading). */
    user: AuthUser | null;
    /** True while the auth check is in flight. */
    isLoading: boolean;
    /** Role-based, translated nav groups ([] when unauthenticated). */
    navGroups: NavGroupConfig[];
    profileItems: NavProfileItem[];
    /** Top-level authenticated links (e.g. Dashboard). */
    authFlatLinks: NavLinkConfig[];
    /** Unauthenticated links (Home, Help, Sign In). */
    publicLinks: NavLinkConfig[];
    logout: () => void;
    profileOpen: boolean;
    openProfile: () => void;
    closeProfile: () => void;
}

export function useNav(): UseNavResult {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [profileOpen, setProfileOpen] = useState(false);
    const navigate = useNavigate();
    const dict = useDictionary();

    useEffect(() => {
        let cancelled = false;
        (async () => {
            const u = await AuthService.isAuth();
            if (!cancelled) {
                setUser(u || null);
                setIsLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    const logout = useCallback(() => {
        navigate("/user/logout");
    }, [navigate]);

    const openProfile = useCallback(() => setProfileOpen(true), []);
    const closeProfile = useCallback(() => setProfileOpen(false), []);

    // Role-based groups from config — empty array when unauthenticated or loading
    const navGroups = useMemo((): NavGroupConfig[] => {
        if (isLoading || !user) return [];
        return (NAV_GROUPS[user.role] ?? NAV_GROUPS.USER ?? []).map((g) => translateGroup(g, dict));
    }, [isLoading, user, dict]);

    const authFlatLinks = useMemo(() => AUTH_FLAT_LINKS.map((l) => translateLink(l, dict)), [dict]);
    const publicLinks = useMemo(() => PUBLIC_LINKS.map((l) => translateLink(l, dict)), [dict]);

    // Profile + sign-out items — icon is a component ref so NavIcon can apply className
    const profileItems = useMemo((): NavProfileItem[] => {
        if (!user) return [];
        return [
            {
                id: "profile",
                name: dict.common.yourProfile,
                label: dict.common.yourProfile,
                icon: UserCircleIcon,
                danger: false,
                onClick: openProfile,
            },
            { divider: true },
            {
                id: "logout",
                name: dict.common.signOut,
                label: dict.common.signOut,
                href: "/user/logout",
                icon: ArrowRightStartOnRectangleIcon,
                danger: true,
                onClick: logout,
            },
        ];
    }, [user, logout, openProfile, dict]);

    return {
        user,
        isLoading,
        navGroups,
        profileItems,
        authFlatLinks,
        publicLinks,
        logout,
        profileOpen,
        openProfile,
        closeProfile,
    };
}
