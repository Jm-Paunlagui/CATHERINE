/**
 * auth.api.ts — Authentication API calls.
 *
 * Only HTTP calls live here. No state, no side effects, no React.
 * All functions return the raw Axios response.
 *
 * Backend contract:
 *   POST auth/login    { userId, password } → { data: { user, accessToken } }
 *   POST auth/logout   (protected, clears HTTP-only cookies)
 *   POST auth/refresh  (reads refreshToken HTTP-only cookie)
 *   GET  auth/me       (protected, returns decoded JWT payload)
 */

import httpClient from "@/lib/http/HttpClient";
import type { ApiSuccess } from "@/types/api";
import type { AuthUser } from "@/types/auth";

/** Body of POST auth/login. */
export interface LoginCredentials {
    userId?: string;
    password: string;
}

/** User object returned by login. `requiresPasswordChange` forces the change-password flow. */
export interface LoginUser extends AuthUser {
    requiresPasswordChange?: boolean;
}

/** `data` payload of POST auth/login. */
export interface LoginPayload {
    user?: LoginUser;
}

export const authApi = {
    login: (credentials: LoginCredentials) => httpClient.post<ApiSuccess<LoginPayload>>("auth/login", credentials),
    logout: () => httpClient.post<ApiSuccess<null>>("auth/logout"),
    refresh: () => httpClient.post<ApiSuccess<unknown>>("auth/refresh"),
    me: () => httpClient.get<ApiSuccess<AuthUser>>("auth/me"),
};
