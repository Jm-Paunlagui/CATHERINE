/**
 * verifyStatus.ts — Shared status vocabulary for the upload-stepper verify stage.
 *
 * Owns only the row-classification IDs that belong to the Conflict group.
 * Display wording lives in the locale dictionary.
 *
 * This list is a STARTER VOCABULARY, not a fixed contract. `Conflict`,
 * `DuplicateRow`, `Duplicate`, `IntraFileDupe` and `Invalid` are generic to any
 * Excel import; `NotInMaster`, `OutOfPeriod` and `Omitted` are the shapes an
 * uploader that reconciles against a master list or a date window tends to need.
 * Add, rename, or drop entries to match whatever your backend classifier actually emits.
 */

/**
 * Status identifiers classified as members of the Conflict group.
 */
export const CONFLICT_STATUS_IDS = ["Conflict", "DuplicateRow", "Duplicate", "IntraFileDupe", "Invalid", "NotInMaster", "OutOfPeriod", "Omitted"] as const;

/**
 * True when a row status is a kind of Conflict — the generic "Conflict" or any
 * feature-specific blocker subtype (DuplicateRow, NotInMaster, OutOfPeriod, …).
 *
 * @param {string|null|undefined} status
 * @returns {boolean}
 */
export function isConflictStatus(status: string | null | undefined): boolean {
    return status != null && (CONFLICT_STATUS_IDS as readonly string[]).includes(status);
}
