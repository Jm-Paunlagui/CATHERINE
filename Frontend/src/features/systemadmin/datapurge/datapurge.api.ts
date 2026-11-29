/**
 * @fileoverview HTTP API layer for the Data Purge & Restore feature.
 * All calls go through httpClient — never direct Axios imports (CWE-352).
 * No state, no React, no side effects — pure HTTP calls only.
 *
 * Backend base: /api/v1/data-purge (SUPER_ADMIN only)
 *
 * Endpoints (see `Backend/src/routes/data-purge.route.js` /
 * `DataPurgeController.js`):
 *   GET  data-purge/scopes           → group catalogue + live per-table row counts. Never cached.
 *   POST data-purge/preview          body { groups?, tables? } → resolved closure, fidelity notes, confirm phrase. Read-only.
 *   POST data-purge/backup           body { groups?, tables? } → binary .zip; X-Backup-Token / X-Backup-Token-Expires-At / X-Confirm-Phrase response headers.
 *   POST data-purge/execute          body { scope, backupToken, adminPassword, confirmPhrase, acknowledgeLockout? } → per-table delete report.
 *   POST data-purge/restore/preview  multipart "file" (.zip) → pre-flight report. Never writes.
 *   POST data-purge/restore          multipart "file" (.zip) + { adminPassword, confirmPhrase } → per-table restore report.
 *
 * Timeouts: `/backup`, `/execute`, and `/restore` all carry an explicit
 * 120s override — a full-schema backup or a large delete/insert transaction
 * genuinely runs longer than HttpClient's global 30s default.
 * `/scopes`, `/preview`, and `/restore/preview` stay on the 30s default —
 * they are read-only and expected to be fast.
 */

import type { AxiosResponse } from "axios";
import httpClient from "@/lib/http/HttpClient";
import type { ApiSuccess } from "@/types/api";

/** Selection sent to preview / backup (and as `scope` to execute). */
export interface PurgeSelection {
    groups?: string[];
    tables?: string[];
}

/** One table inside a scope-catalogue group. */
export interface PurgeScopeTable {
    table: string;
    rowCount: number;
}

/** One purge group from `GET /scopes`. */
export interface PurgeScopeGroup {
    group: string;
    tables: PurgeScopeTable[];
    totalRows: number;
    autoIncludes: string[];
}

/** `GET /scopes` payload. */
export interface PurgeScopeCatalogue {
    groups: PurgeScopeGroup[];
}

/** One resolved table in the preview closure. */
export interface PurgePreviewTable {
    table: string;
    group: string;
    rowCount: number;
}

/** `POST /preview` payload. */
export interface PurgePreview {
    requestedGroups: string[];
    autoIncludedGroups: string[];
    tables: PurgePreviewTable[];
    totalRows: number;
    fidelityNotes: string[];
    confirmPhrase: string;
}

/** `POST /execute` body. */
export interface PurgeExecutePayload {
    scope: PurgeSelection;
    backupToken: string;
    adminPassword: string;
    confirmPhrase: string;
    acknowledgeLockout?: boolean;
}

/** Per-table line of a purge or restore report (fields differ by mode). */
export interface PurgeReportTable {
    table: string;
    deletedCount?: number;
    insertedCount?: number;
    hashesResigned?: number;
    tamperedRowsRestoredUnsigned?: number;
}

/** Archive metadata embedded in a restore pre-flight / report. */
export interface PurgeArchiveMeta {
    createdAt?: string;
    scopeHash?: string;
}

/** `POST /execute` payload. */
export interface PurgeExecuteReport {
    scopeHash?: string;
    tables?: string[];
    totalDeleted?: number;
    perTable?: PurgeReportTable[];
    durationMs?: number;
}

/** `POST /restore` payload. */
export interface PurgeRestoreReport {
    kind?: string;
    tables?: string[];
    totalInserted?: number;
    totalResigned?: number;
    tamperedRowsRestoredUnsigned?: number;
    perTable?: PurgeReportTable[];
    durationMs?: number;
    archiveMeta?: PurgeArchiveMeta;
    fidelityNotes?: string[];
}

/** Either report; `PurgeReportPanel` reads the fields its `mode` needs. */
export type PurgeReport = PurgeExecuteReport & PurgeRestoreReport;

/** Single-subject restore descriptor. */
export interface RestoreEntity {
    table: string;
    keyColumn: string;
    keyValue: unknown;
}

/** `POST /restore/preview` payload. */
export interface RestorePreview {
    tables: string[];
    kind: string;
    entity?: RestoreEntity | null;
    rowCounts: Record<string, number>;
    tablesGettingNewPks: string[];
    fidelityNotes: string[];
    archiveMeta?: PurgeArchiveMeta;
}

/** Per-archive vote on a pending delete request. */
export interface BackupDeleteVote {
    votesCast: number;
    votesNeeded: number;
}

/** One backup archive on disk. */
export interface BackupArchive {
    archiveId: string;
    createdAt?: string;
    createdBy?: string | number | null;
    trigger: "SCHEDULED" | "MANUAL" | "PURGE" | string;
    mode: "FULL" | "INCREMENTAL" | string;
    chain: { baseArchiveId: string; generation: number } | null;
    tables?: Record<string, { rows?: number }>;
    sizeBytes?: number;
    readConsistent?: boolean;
    purgeScope?: { groups?: string[] } | null;
    deleteVote?: BackupDeleteVote | null;
}

/** `GET /backups` payload. */
export interface BackupListPayload {
    archives?: BackupArchive[];
    totalSizeBytes?: number;
}

/** Delete / vote payload. */
export interface BackupVoteResult {
    autoExecuted?: boolean;
}

type Res<T> = Promise<AxiosResponse<ApiSuccess<T>>>;

/**
 * @namespace dataPurgeApi
 */
export const dataPurgeApi = {
    /**
     * Fetch the full group catalogue with live per-table row counts.
     * Deliberately never cached server-side — an operator making a
     * destructive-purge decision must always see current data.
     *
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    getScopes: (): Res<PurgeScopeCatalogue> => httpClient.get<ApiSuccess<PurgeScopeCatalogue>>("data-purge/scopes"),

    /**
     * Read-only preview — resolves the FK closure, live per-table counts,
     * fidelity disclosures, and the exact confirm phrase for the Scope
     * Review step. Never writes anything.
     *
     * @param {PurgeSelection} selection
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    preview: (selection: PurgeSelection): Res<PurgePreview> => httpClient.post<ApiSuccess<PurgePreview>>("data-purge/preview", selection),

    /**
     * Credential pre-check for the Authorise step, so a wrong password is
     * caught there rather than at `/execute` after the operator has already
     * typed the confirm phrase.
     *
     * Grants nothing — no token is returned and no state changes. `/execute`
     * re-verifies the password independently, so this is a UX gate only and
     * must never be treated as authorisation in its own right.
     *
     * @param {string} adminPassword
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    authorise: (adminPassword: string): Res<unknown> => httpClient.post<ApiSuccess<unknown>>("data-purge/authorise", { adminPassword }),

    /**
     * Streams the backup `.zip` and issues the signed backup token that
     * `/execute` independently verifies server-side (CWE-602 — the FE
     * stepper gate alone is not the control). Response is binary; read the
     * `X-Backup-Token`, `X-Backup-Token-Expires-At`, and `X-Confirm-Phrase`
     * response headers to continue the stepper.
     *
     * @param {PurgeSelection} selection
     * @returns {Promise<import('axios').AxiosResponse<Blob>>}
     */
    backup: (selection: PurgeSelection): Promise<AxiosResponse<Blob>> =>
        httpClient.post<Blob>("data-purge/backup", selection, {
            responseType: "blob",
            // A full-schema backup genuinely runs longer than the default
            // request budget (HttpClient's global 30s).
            timeout: 120_000,
        }),

    /**
     * Performs the purge. `scope` is re-resolved server-side and never
     * trusted to already equal a prior `/preview` or `/backup` call.
     *
     * @param {{ scope: PurgeSelection, backupToken: string, adminPassword: string, confirmPhrase: string, acknowledgeLockout?: boolean }} payload
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    execute: (payload: PurgeExecutePayload): Res<PurgeExecuteReport> =>
        httpClient.post<ApiSuccess<PurgeExecuteReport>>("data-purge/execute", payload, {
            // A large multi-table DELETE transaction can genuinely take
            // longer than the default request budget.
            timeout: 120_000,
        }),

    /**
     * Dry-run pre-flight over an uploaded backup archive. Verifies the
     * archive's HMAC signature and returns the fidelity report + per-table
     * row counts. NEVER writes to the database.
     *
     * @param {File} file - The `.zip` backup archive.
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    restorePreview: (file: File): Res<RestorePreview> => {
        const formData = new FormData();
        formData.append("file", file);
        return httpClient.post<ApiSuccess<RestorePreview>>("data-purge/restore/preview", formData, {
            headers: { "Content-Type": "multipart/form-data" },
            timeout: 120_000,
        });
    },

    /**
     * Performs the restore. Re-verifies the archive signature and pre-flight
     * server-side (never trusts the prior `/restore/preview` response).
     *
     * @param {File} file - The `.zip` backup archive.
     * @param {string} adminPassword
     * @param {string} confirmPhrase
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    restore: (file: File, adminPassword: string, confirmPhrase: string): Res<PurgeRestoreReport> => {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("adminPassword", adminPassword);
        formData.append("confirmPhrase", confirmPhrase);
        return httpClient.post<ApiSuccess<PurgeRestoreReport>>("data-purge/restore", formData, {
            headers: { "Content-Type": "multipart/form-data" },
            timeout: 120_000,
        });
    },

    // ── Backup tab ─────────────────────────────────────────────────────────

    /**
     * Lists all backup archives on disk — chain health, disk usage,
     * per-archive metadata. Not cached.
     *
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    listBackups: (): Res<BackupListPayload> => httpClient.get<ApiSuccess<BackupListPayload>>("data-purge/backups"),

    /**
     * Triggers a manual full-DB backup to disk ("Back Up Now").
     * Rate-limited server-side.
     *
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    runManualBackup: (): Res<unknown> => httpClient.post<ApiSuccess<unknown>>("data-purge/backups/run", {}, { timeout: 120_000 }),

    /**
     * Downloads a materialised self-contained FULL zip for one archive.
     * The server resolves the chain if incremental — the download is
     * always a complete archive regardless of storage mode.
     *
     * @param {string} archiveId
     * @returns {Promise<import('axios').AxiosResponse<Blob>>}
     */
    downloadBackup: (archiveId: string): Promise<AxiosResponse<Blob>> =>
        httpClient.get<Blob>(`data-purge/backups/${encodeURIComponent(archiveId)}/download`, {
            responseType: "blob",
            timeout: 120_000,
        }),

    /**
     * Re-verifies the archive's HMAC signature and chain integrity.
     * Read-only.
     *
     * @param {string} archiveId
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    verifyBackup: (archiveId: string): Res<unknown> => httpClient.post<ApiSuccess<unknown>>(`data-purge/backups/${encodeURIComponent(archiveId)}/verify`),

    // ── Majority-vote delete ──────────────────────────────────────────────

    /**
     * Initiates a delete request (casts the requester's own vote).
     * @param {string} archiveId
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    requestDeleteBackup: (archiveId: string): Res<BackupVoteResult> => httpClient.post<ApiSuccess<BackupVoteResult>>(`data-purge/backups/${encodeURIComponent(archiveId)}/delete-request`),

    /**
     * Casts an approval vote on an existing delete request.
     * @param {string} archiveId
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    voteDeleteBackup: (archiveId: string): Res<BackupVoteResult> => httpClient.post<ApiSuccess<BackupVoteResult>>(`data-purge/backups/${encodeURIComponent(archiveId)}/vote`),

    /**
     * Cancels a pending delete request (removes all votes).
     * @param {string} archiveId
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    cancelDeleteRequest: (archiveId: string): Res<unknown> => httpClient.delete<ApiSuccess<unknown>>(`data-purge/backups/${encodeURIComponent(archiveId)}/delete-request`),
};

export default dataPurgeApi;
