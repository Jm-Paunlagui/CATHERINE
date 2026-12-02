/**
 * changePassword.api.ts — Change Password HTTP calls.
 *
 * HTTP layer only — no state, no React.
 *
 * Backend contract:
 *   PATCH auth/change-password { currentPassword, newPassword }
 *     → { data: { user } }   (server also sets fresh HTTP-only cookie tokens)
 */

import httpClient from "@/lib/http/HttpClient";
import type { ApiSuccess } from "@/types/api";
import type { AuthUser } from "@/types/auth";

/** Body of PATCH auth/change-password. */
export interface ChangePasswordBody {
    currentPassword: string;
    newPassword: string;
}

/** `data` payload of PATCH auth/change-password. */
export interface ChangePasswordPayload {
    user?: AuthUser;
}

export const changePasswordApi = {
    /**
     * Change the authenticated user's password.
     *
     * @param {{ currentPassword: string, newPassword: string }} data
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    changePassword: (data: ChangePasswordBody) => httpClient.patch<ApiSuccess<ChangePasswordPayload>>("auth/change-password", data),
};
