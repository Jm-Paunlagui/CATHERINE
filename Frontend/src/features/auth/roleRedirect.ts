/**
 * roleRedirect.ts — Role-based landing paths after authentication.
 *
 * Single source of truth for where each role lands after a successful
 * login or a forced password change. Unknown or missing roles fall back
 * to the USER landing page.
 */

import type { Role } from "@/types/auth";
import type { AppPath } from "@/lib/navigation/types";

/**
 * Landing path per role after successful authentication.
 *
 */
export const ROLE_LANDING_PATHS: Readonly<Record<Role, AppPath>> = {
    // Logging and Observability is SUPER_ADMIN only, so the other roles land on the
    // Help Center. A project points each role at its own feature page here.
    USER: "/about/help",
    ADMIN: "/about/help",
    SUPER_ADMIN: "/system/logging-and-observability",
};

/**
 * Resolve the post-login landing path for a role.
 *
 * @param {string|null|undefined} role - Role string from the auth response
 *   ("USER" | "ADMIN" | "SUPER_ADMIN").
 * @returns {string} Route path to navigate to after authentication.
 */
export const getLandingPath = (role: string | null | undefined): AppPath => (role ? ROLE_LANDING_PATHS[role as Role] : undefined) || ROLE_LANDING_PATHS.USER;
