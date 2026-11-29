import type { ApiErrorEnvelope } from "./api";

/**
 * Auth domain types shared by AuthMiddleware, ProtectedRoute, and the route layouts.
 * Roles are STRINGS (T_ADMINS_DEV.ROLE) — never numbers.
 */

export const ROLES = {
    SADMIN: "SUPER_ADMIN",
    ADMIN: "ADMIN",
    USER: "USER",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ALL_ROLES: readonly Role[] = [ROLES.USER, ROLES.ADMIN, ROLES.SADMIN];

/** Payload of GET auth/me (`response.data.data`). Extra server fields are preserved. */
export interface AuthUser {
    userId?: string | number | null;
    role: Role;
    username?: string;
    firstName?: string | null;
    lastName?: string | null;
    permissions?: string[];
    [key: string]: unknown;
}

/** Loosely-shaped API error body (partial envelope) — see @/types/api for the full contract. */
export type ApiErrorBody = Partial<ApiErrorEnvelope> & Record<string, unknown>;

/** Non-PII identity written to localStorage "user_display". */
export interface UserDisplay {
    firstName?: string | null;
    lastName?: string | null;
    userId?: string | number | null;
}
