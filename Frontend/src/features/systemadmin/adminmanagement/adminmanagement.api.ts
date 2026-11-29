/**
 * adminmanagement.api.ts — Admin Management HTTP calls.
 *
 * HTTP layer only — no state, no React, no side effects.
 * All functions return the raw Axios response object.
 *
 * Backend contract:
 *   GET    admin-management/search?q=<query>  → { data: Array<account & { isAdmin, emailOnFile, emailHint }> }
 *   GET    admin-management                   → { data: Array<enrichedAdmin & { emailOnFile, emailHint, tempPasswordExpiresAt }> }
 *   POST   admin-management      body { username, role, flags?, overrideEmail? }
 *                                            → { data: TempPasswordIssue & { role } }
 *   PUT    admin-management/:username  body { role }  → { data: { username, role } } (SUPER_ADMIN only)
 *   PATCH  admin-management/:username/reset-password   body { overrideEmail? } → { data: TempPasswordIssue }
 *
 *   TempPasswordIssue = { username, emailDelivered, recipientSource: 'PROFILE'|'OVERRIDE',
 *                         recipientHint: 'j***@corp.com', tempPasswordExpiresAt }
 *   The server generates the temporary password and emails it; it is never in
 *   a response. `overrideEmail` is accepted only when the account profile has
 *   no usable address (400 otherwise; 422 when it is needed and missing).
 *   PATCH  admin-management/:username/reset-signature  → { data: { username } }
 *   PATCH  admin-management/:username/permissions      → { data: { username } }
 *   POST   admin-management/:username/revoke-backup    → binary .zip; X-Backup-Token /
 *                                                      X-Backup-Token-Expires-At response headers
 *   POST   admin-management/:username/revoke     body { backupToken } → { data: { username, isActive } }
 *   DELETE admin-management/:username            body { backupToken } → { data: { username } }
 *
 * Revoke reuses the same signed backup-token machinery as Data Purge &
 * Restore's `/backup` — the SAME token authorises either `/revoke` or
 * `DELETE`, so one backup download covers both.
 */

import type { AxiosResponse } from "axios";
import httpClient from "@/lib/http/HttpClient";
import type { ApiSuccess } from "@/types/api";
import type { Role } from "@/types/auth";

/** DB flag value: 'Y' | 'N'. */
export type YesNo = "Y" | "N";

/** Permission flags of an admin row. */
export interface AdminFlags {
    canReceiveSrvCrit?: YesNo;
    canReceiveSrvDeps?: YesNo;
    canReceiveSrvRed?: YesNo;
    canReceiveSrvSys?: YesNo;
    isActive?: YesNo;
}

/** Account hit from `GET admin-management/search`. */
export interface AdminSearchAccount {
    username: string;
    firstName?: string | null;
    lastName?: string | null;
    /** True when the account already has an admin record. */
    isAdmin?: boolean;
    /** `null` = the lookup failed (server decides; a 422 flips the override). */
    emailOnFile?: boolean | null;
    emailHint?: string | null;
}

/** Enriched admin row from `GET admin-management`. */
export interface AdminRecord extends AdminFlags {
    username: string;
    firstName?: string | null;
    lastName?: string | null;
    role: Role;
    signatureValid?: boolean;
    emailOnFile?: boolean | null;
    emailHint?: string | null;
    tempPasswordExpiresAt?: string | null;
    updatedAt?: string | null;
    updatedBy?: string | null;
}

/** Temporary-password issue result (never contains the password). */
export interface TempPasswordIssue {
    username: string;
    emailDelivered: boolean;
    recipientSource?: "PROFILE" | "OVERRIDE";
    recipientHint?: string | null;
    tempPasswordExpiresAt?: string | null;
    role?: Role;
}

/** Body of `POST admin-management`. */
export interface CreateAdminBody {
    username: string;
    role: Role | string;
    overrideEmail?: string;
    flags?: AdminFlags;
}

/** Body of `PATCH .../reset-password`. */
export interface ResetPasswordBody {
    overrideEmail?: string;
}

type Res<T> = Promise<AxiosResponse<ApiSuccess<T>>>;

export const adminManagementApi = {
    /**
     * Search accounts by username, first name, or last name.
     * Results include an `isAdmin` boolean flag.
     *
     * @param {string} q - Search term
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    search: (q: string): Res<AdminSearchAccount[]> => httpClient.get<ApiSuccess<AdminSearchAccount[]>>("admin-management/search", { params: { q } }),

    /**
     * Fetch all admin records enriched with profile data.
     *
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    list: (): Res<AdminRecord[]> => httpClient.get<ApiSuccess<AdminRecord[]>>("admin-management"),

    /**
     * Create a new admin record. The server emails the account holder a
     * temporary password — there is no password field.
     *
     * @param {{ username: string, role: string, overrideEmail?: string, flags?: AdminFlags }} data
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    create: (data: CreateAdminBody): Res<TempPasswordIssue> => httpClient.post<ApiSuccess<TempPasswordIssue>>("admin-management", data),

    /**
     * Change an admin's role (Super Admin only). Edit never sets a password —
     * the API refuses `changePassword`/`newPassword`; use `resetPassword`.
     *
     * @param {string} username
     * @param {{ role: string }} data
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    update: (username: string, data: { role: Role | string }): Res<{ username: string; role: Role }> => httpClient.put<ApiSuccess<{ username: string; role: Role }>>(`admin-management/${username}`, data),

    /**
     * Issue and email a new temporary password (valid 72 hours, only for
     * setting a new password). Any previous password stops working.
     *
     * @param {string} username
     * @param {{ overrideEmail?: string }} [body] - only when the profile has no email for this account
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    resetPassword: (username: string, body: ResetPasswordBody = {}): Res<TempPasswordIssue> => httpClient.patch<ApiSuccess<TempPasswordIssue>>(`admin-management/${username}/reset-password`, body),

    /**
     * Recompute the SYSSIGNATURE for a tampered / broken admin record.
     *
     * @param {string} username
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    resetSignature: (username: string): Res<{ username: string }> => httpClient.patch<ApiSuccess<{ username: string }>>(`admin-management/${username}/reset-signature`),

    /**
     * Stream the revoke backup archive for one admin (ENTITY-kind — their
     * admin row, audit-log rows and alert acknowledgements). Response is
     * binary; read the `X-Backup-Token` / `X-Backup-Token-Expires-At` response
     * headers to continue the revoke/delete flow.
     *
     * ⚠️ The archive contains the password hash and SYSSIGNATURE — credential
     * material. Never log, email, or upload it anywhere except back into Data
     * Purge & Restore's restore flow.
     *
     * @param {string} username
     * @returns {Promise<import('axios').AxiosResponse<Blob>>}
     */
    revokeBackup: (username: string): Promise<AxiosResponse<Blob>> =>
        // `{}`, never `null`: HttpClient sends Content-Type application/json,
        // so Axios would serialise null to the string "null", which the API's
        // strict JSON parser rejects with 400 before the route runs.
        httpClient.post<Blob>(
            `admin-management/${username}/revoke-backup`,
            {},
            {
                responseType: "blob",
                // A backup archive can take longer than HttpClient's global 30s budget.
                timeout: 120_000,
            },
        ),

    /**
     * Revoke access — the DEFAULT, non-destructive way access is removed.
     * Deactivates the admin (`IS_ACTIVE='N'` + every notification flag 'N') and
     * re-signs SYSSIGNATURE.
     *
     * @param {string} username
     * @param {string} backupToken - Issued by `revokeBackup(username)`.
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    revoke: (username: string, backupToken: string): Res<{ username: string; isActive: YesNo }> => httpClient.post<ApiSuccess<{ username: string; isActive: YesNo }>>(`admin-management/${username}/revoke`, { backupToken }),

    /**
     * Permanently delete an admin record.
     *
     * @param {string} username
     * @param {string} backupToken - Issued by `revokeBackup(username)`.
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    remove: (username: string, backupToken: string): Res<{ username: string }> => httpClient.delete<ApiSuccess<{ username: string }>>(`admin-management/${username}`, { data: { backupToken } }),

    /**
     * Update an admin's permission flags (SUPER_ADMIN only).
     *
     * @param {string} username
     * @param {AdminFlags} flags
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    updatePermissions: (username: string, flags: AdminFlags): Res<{ username: string }> => httpClient.patch<ApiSuccess<{ username: string }>>(`admin-management/${username}/permissions`, { flags }),
};
