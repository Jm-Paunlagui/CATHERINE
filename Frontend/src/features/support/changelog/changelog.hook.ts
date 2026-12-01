/**
 * changelog.hook.js
 *
 * State, server data, modals, and form logic for the Version History page.
 *
 * Single write path: every entry — content builds AND release markers — is
 * created through the same create form. The form is seeded either from a plain
 * "New Entry" (the next in-cycle build) or from a Release Control action
 * (promote / cut / open), both supplied as DRAFTS by the backend
 * `GET /changelog/release/current`. The backend owns the version + stage rules;
 * this hook just seeds the form and posts it.
 *
 * Reads are a DATE-WISE JOURNEY: entries are bucketed per displayDate and the
 * view renders one date at a time, driven by `selectedDate` here. The
 * selection is mirrored into the `?date=` query param so a day is linkable,
 * and is reconciled against the available dates on every refetch (a delete
 * that empties a date must not strand the page on it).
 */

import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { useSearchParams } from "@/lib/navigation";
import { extractApiError, toast } from "@/components/ui/toast.utils";
import { useVersion } from "@/contexts/version/VersionContext";
import { AuthService } from "@/lib/auth/AuthService";
import { httpStatusOf } from "@/types/api";
import type { AuthUser } from "@/types/auth";
import { changelogApi, type ChangelogEntry, type ChangelogPayload, type ReleaseDraft, type ReleaseState, type WhatChangedItem } from "@/features/support/changelog/changelog.api";
import { buildDateGroups, filterDateGroups, type DateGroup } from "@/features/support/changelog/components/shared/changelogMeta";
import type { ChangelogHookText, ChangelogTypeLabels } from "@/features/support/changelog/i18n/en-US";

/** Create / edit form state — all text; parsed to a payload by `buildPayload`. */
export interface ChangelogFormState {
    displayDate: string;
    version: string;
    title: string;
    message: string;
    whatChanged: string;
    type: string;
    authors: string;
    coAuthors: string;
}

/** Keys accepted by `handleFormChange`. */
export type ChangelogFormField = keyof ChangelogFormState;

/** Inline API error shape held in state (output of `extractApiError`). */
export type ChangelogApiError = ReturnType<typeof extractApiError>;

/** Return object of {@link useChangelog}. */
export interface UseChangelogResult {
    entries: ChangelogEntry[];
    loading: boolean;
    user: AuthUser | null;
    isSuperAdmin: boolean;

    dateGroups: DateGroup[];
    filteredDateGroups: DateGroup[];
    totalReleases: number;
    selectedDate: string | null;
    selectDate: (date: string) => void;
    activeGroup: DateGroup | null;
    olderDate: string | null;
    newerDate: string | null;
    dateQuery: string;
    setDateQuery: Dispatch<SetStateAction<string>>;
    navOpen: boolean;
    setNavOpen: Dispatch<SetStateAction<boolean>>;

    createOpen: boolean;
    openCreate: () => void;
    closeCreate: () => void;
    handleCreate: () => Promise<void>;

    editTarget: ChangelogEntry | null;
    openEdit: (entry: ChangelogEntry) => void;
    closeEdit: () => void;
    handleUpdate: () => Promise<void>;

    deleteTarget: ChangelogEntry | null;
    openDelete: (entry: ChangelogEntry) => void;
    closeDelete: () => void;
    handleDelete: () => Promise<void>;

    form: ChangelogFormState;
    handleFormChange: (field: ChangelogFormField, value: string) => void;
    saving: boolean;
    deleting: boolean;

    releaseState: ReleaseState | null;
    openReleaseDraft: (draft: ReleaseDraft | undefined) => void;

    apiError: ChangelogApiError | null;
    setApiError: Dispatch<SetStateAction<ChangelogApiError | null>>;
}

const EMPTY_FORM: ChangelogFormState = {
    displayDate: "",
    version: "",
    title: "",
    message: "",
    whatChanged: "",
    type: "feat",
    authors: "",
    coAuthors: "",
};

/** @returns today's date as YYYY-MM-DD (local) */
function todayStr(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// ── whatChanged textarea helpers ──────────────────────────────────────────────

/**
 * Converts a whatChanged structured array to a textarea-friendly string.
 * Top-level items are plain lines; nested items are indented with 2 spaces.
 *
 */
export function serializeWhatChanged(items: readonly WhatChangedItem[] | null | undefined): string {
    if (!items?.length) return "";
    return items
        .map((item) => {
            const lines: string[] = [item.text ?? ""];
            (item.items ?? []).forEach((nested) => lines.push(`  ${nested}`));
            return lines.join("\n");
        })
        .join("\n");
}

/**
 * Parses a textarea string back into a whatChanged structured array.
 * Lines with 2+ leading spaces are nested under the previous top-level item.
 *
 */
export function parseWhatChanged(text: string | null | undefined): WhatChangedItem[] {
    if (!text?.trim()) return [];
    const lines = text
        .split("\n")
        .map((l) => l.trimEnd())
        .filter((l) => l.trim());
    const result: WhatChangedItem[] = [];
    for (const line of lines) {
        const isNested = /^ {2,}/.test(line);
        const last = result[result.length - 1];
        if (isNested && last) {
            if (!last.items) last.items = [];
            last.items.push(line.trim());
        } else {
            result.push({ text: line.trim() });
        }
    }
    return result;
}

/**
 * State, server data, modals and form logic for the Version History page.
 * @param hookText localized fallback messages for hook feedback
 * @param typeLabels localized changelog-type labels used during date filtering
 * @returns the hook object consumed by the Changelog view and its components
 */
export function useChangelog(hookText: ChangelogHookText, typeLabels: ChangelogTypeLabels): UseChangelogResult {
    const [entries, setEntries] = useState<ChangelogEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<AuthUser | null>(null);
    /** Inline API error — displayed via ApiErrorAlert. */
    const [apiError, setApiError] = useState<ChangelogApiError | null>(null);

    // Survives React Strict Mode's artificial unmount/remount — prevents
    // fetchEntries from firing a second network request on the remount.
    const initFiredRef = useRef(false);

    // Modal state
    const [createOpen, setCreateOpen] = useState(false);
    const [editTarget, setEditTarget] = useState<ChangelogEntry | null>(null); // entry being edited
    const [deleteTarget, setDeleteTarget] = useState<ChangelogEntry | null>(null); // entry pending delete

    // Form state (shared for create / edit)
    const [form, setForm] = useState<ChangelogFormState>(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    // Release-train state (derived server-side; drives the Release Control card
    // and seeds the create form). Null until the SUPER_ADMIN fetch resolves.
    const { refresh: refreshVersionBadge } = useVersion();
    const [releaseState, setReleaseState] = useState<ReleaseState | null>(null);

    // ── Date journey state ────────────────────────────────────────────────────
    const [searchParams, setSearchParams] = useSearchParams();
    const urlDate = searchParams.get("date");
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [dateQuery, setDateQuery] = useState("");
    /** Mobile-only disclosure for the rail; the rail is always open on lg+. */
    const [navOpen, setNavOpen] = useState(false);
    /**
     * A date the NEXT reconcile should jump to once it exists in the refetched
     * list — set by create/update so the admin lands on the entry they just
     * wrote. A ref, not state: the reconcile must see it regardless of whether
     * React batched the refetch and the request together.
     */
    const pendingDateRef = useRef<string | null>(null);

    // ── Auth ─────────────────────────────────────────────────────────────────
    useEffect(() => {
        let cancelled = false;
        (async () => {
            const u = await AuthService.isAuth();
            if (!cancelled) setUser(u || null);
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    const isSuperAdmin = user?.role === "SUPER_ADMIN";

    // ── Fetch ─────────────────────────────────────────────────────────────────
    const fetchEntries = useCallback(async () => {
        setLoading(true);
        try {
            // Authenticated read first — it carries `authors`/`coAuthors`, which
            // the public payload strips. Anonymous visitors 401 here and fall
            // through to the public endpoint, so Version History is readable
            // without a session (it is a public route).
            //
            // Ordered as try-then-fallback rather than branching on
            // AuthService.isAuth() because this fetch fires from its own
            // mount effect, which races the effect that resolves `user` —
            // branching on that state would read `null` on first paint and
            // serve authenticated users the stripped payload.
            //
            // The fallback is deliberately scoped to AUTH failures only. A
            // blanket `catch` would retry the public endpoint after a genuine
            // server fault and then report THAT request's error, masking the
            // real one — the store-unavailable message would be replaced by
            // whatever the second call happened to fail with.
            let res;
            try {
                res = await changelogApi.list();
            } catch (err: unknown) {
                const status = httpStatusOf(err);
                if (status !== 401 && status !== 403) throw err;
                res = await changelogApi.listPublic();
            }
            setEntries(res.data?.data ?? []);
        } catch (err: unknown) {
            setApiError(extractApiError(err, hookText.loadFailed));
        } finally {
            setLoading(false);
        }
    }, [hookText.loadFailed]);

    // Release state is SUPER_ADMIN-only; non-admins never call it. Failures are
    // swallowed so the page still works without the Release Control.
    const fetchReleaseState = useCallback(async () => {
        try {
            const res = await changelogApi.release.current();
            setReleaseState(res.data?.data ?? null);
        } catch {
            setReleaseState(null);
        }
    }, []);

    useEffect(() => {
        if (initFiredRef.current) return;
        initFiredRef.current = true;
        fetchEntries();
    }, [fetchEntries]);

    // Load the release state once the user resolves as SUPER_ADMIN.
    useEffect(() => {
        if (isSuperAdmin) fetchReleaseState();
    }, [isSuperAdmin, fetchReleaseState]);

    // ── Date journey derivation ───────────────────────────────────────────────

    const dateGroups = useMemo(() => buildDateGroups(entries), [entries]);
    const dateKeys = useMemo(() => dateGroups.map((g) => g.date), [dateGroups]);
    const filteredDateGroups = useMemo(() => filterDateGroups(dateGroups, dateQuery, typeLabels), [dateGroups, dateQuery, typeLabels]);

    // Reconcile the selection against whatever dates currently exist. Runs on
    // every list change: first load, after a create/update/delete refetch, and
    // whenever the URL's ?date= changes underneath the page.
    useEffect(() => {
        if (!dateKeys.length) {
            setSelectedDate(null);
            return;
        }
        // The queued jump is consumed HERE, in the effect body — never inside
        // the setSelectedDate updater. Updaters must be pure: React may call
        // one more than once (StrictMode always does, and a concurrent rebase
        // can), and an updater that cleared this ref on its first call saw
        // null on its second and dropped the jump.
        const pending = pendingDateRef.current;
        if (pending && dateKeys.includes(pending)) {
            pendingDateRef.current = null;
            setSelectedDate(pending);
            return;
        }
        // A pending date that is NOT in the list yet is deliberately kept:
        // this effect can run once on the pre-refetch render, and clearing
        // it there would lose the jump when the new list lands.
        setSelectedDate((cur) => {
            if (cur && dateKeys.includes(cur)) return cur;
            if (urlDate && dateKeys.includes(urlDate)) return urlDate;
            return dateKeys[0] ?? null;
        });
    }, [dateKeys, urlDate]);

    /**
     * Jumps the journey to a date. Writes `?date=` so the day is linkable —
     * `replace` so walking the journey does not stack history entries.
     * @param date YYYY-MM-DD
     */
    const selectDate = useCallback(
        (date: string) => {
            pendingDateRef.current = null; // an explicit pick overrides a queued jump
            setSelectedDate(date);
            setNavOpen(false);
            setSearchParams(
                (prev) => {
                    const next = new URLSearchParams(prev);
                    next.set("date", date);
                    return next;
                },
                { replace: true },
            );
        },
        [setSearchParams],
    );

    const activeIndex = selectedDate ? dateKeys.indexOf(selectedDate) : -1;
    const activeGroup = activeIndex >= 0 ? (dateGroups[activeIndex] ?? null) : null;
    // dateGroups is newest-first, so the NEXT index is the OLDER date.
    const olderDate = activeIndex >= 0 ? (dateKeys[activeIndex + 1] ?? null) : null;
    const newerDate = activeIndex > 0 ? (dateKeys[activeIndex - 1] ?? null) : null;

    // ── Create (single write path for content + release markers) ────────────────
    const closeCreate = useCallback(() => {
        setApiError(null);
        setCreateOpen(false);
        setForm(EMPTY_FORM);
    }, []);

    /** Opens the form for a plain in-cycle content build (the next iteration). */
    const openCreate = useCallback(() => {
        setApiError(null);
        const d = releaseState?.drafts?.content;
        setForm({
            ...EMPTY_FORM,
            displayDate: todayStr(),
            version: d?.version ?? "",
            type: d?.type ?? "feat",
        });
        setCreateOpen(true);
    }, [releaseState]);

    /**
     * Opens the form pre-filled from a Release Control draft (promote / cut /
     * open). The admin reviews + edits, then saves via the normal create flow.
     * @param d backend-supplied draft
     */
    const openReleaseDraft = useCallback((d: ReleaseDraft | undefined) => {
        if (!d) return;
        setForm({
            ...EMPTY_FORM,
            displayDate: todayStr(),
            version: d.version,
            type: d.type ?? "release",
            title: d.title ?? "",
            message: d.message ?? "",
        });
        setCreateOpen(true);
    }, []);

    const handleCreate = useCallback(async () => {
        setSaving(true);
        try {
            const payload = buildPayload(form);
            const res = await changelogApi.create(payload);
            toast.success(res.data?.message ?? hookText.createSuccess);
            // Land the journey on the day just written, not wherever it was.
            pendingDateRef.current = payload.displayDate;
            await fetchEntries();
            await fetchReleaseState();
            refreshVersionBadge?.();
            closeCreate();
        } catch (err: unknown) {
            setApiError(extractApiError(err, hookText.createFailed));
        } finally {
            setSaving(false);
        }
    }, [form, fetchEntries, fetchReleaseState, refreshVersionBadge, closeCreate, hookText.createFailed, hookText.createSuccess]);

    // ── Edit ──────────────────────────────────────────────────────────────────
    const openEdit = useCallback((entry: ChangelogEntry) => {
        setApiError(null);
        setEditTarget(entry);
        setForm({
            displayDate: entry.displayDate ?? "",
            version: entry.version ?? "",
            title: entry.title ?? "",
            message: entry.message ?? "",
            whatChanged: serializeWhatChanged(entry.whatChanged ?? []),
            type: entry.type ?? "feat",
            authors: (entry.authors ?? []).join(", "),
            coAuthors: (entry.coAuthors ?? []).join(", "),
        });
    }, []);

    const closeEdit = useCallback(() => {
        setApiError(null);
        setEditTarget(null);
        setForm(EMPTY_FORM);
    }, []);

    const handleUpdate = useCallback(async () => {
        if (!editTarget) return;
        setSaving(true);
        try {
            const payload = buildPayload(form);
            const res = await changelogApi.update(editTarget.id, payload);
            toast.success(res.data?.message ?? hookText.updateSuccess);
            // Follow the entry if its displayDate was moved to another day.
            pendingDateRef.current = payload.displayDate;
            await fetchEntries();
            await fetchReleaseState();
            refreshVersionBadge?.();
            closeEdit();
        } catch (err: unknown) {
            setApiError(extractApiError(err, hookText.updateFailed));
        } finally {
            setSaving(false);
        }
    }, [editTarget, form, fetchEntries, fetchReleaseState, refreshVersionBadge, closeEdit, hookText.updateFailed, hookText.updateSuccess]);

    // ── Delete ────────────────────────────────────────────────────────────────
    const openDelete = useCallback((entry: ChangelogEntry) => {
        setApiError(null);
        setDeleteTarget(entry);
    }, []);
    const closeDelete = useCallback(() => {
        setApiError(null);
        setDeleteTarget(null);
    }, []);

    const handleDelete = useCallback(async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            const res = await changelogApi.delete(deleteTarget.id);
            toast.success(res.data?.message ?? hookText.deleteSuccess);
            await fetchEntries();
            await fetchReleaseState();
            refreshVersionBadge?.();
            closeDelete();
        } catch (err: unknown) {
            setApiError(extractApiError(err, hookText.deleteFailed));
        } finally {
            setDeleting(false);
        }
    }, [deleteTarget, fetchEntries, fetchReleaseState, refreshVersionBadge, closeDelete, hookText.deleteFailed, hookText.deleteSuccess]);

    // ── Form helpers ──────────────────────────────────────────────────────────
    // Stage is no longer chosen here — it is owned by the Release Control and
    // derived from the (pre-filled) version. The version stays freely editable.
    const handleFormChange = useCallback((field: ChangelogFormField, value: string) => {
        setForm((prev) => ({ ...prev, [field]: value }));
    }, []);

    return {
        entries,
        loading,
        user,
        isSuperAdmin,

        // Date journey
        dateGroups,
        filteredDateGroups,
        totalReleases: entries.length,
        selectedDate,
        selectDate,
        activeGroup,
        olderDate,
        newerDate,
        dateQuery,
        setDateQuery,
        navOpen,
        setNavOpen,

        createOpen,
        openCreate,
        closeCreate,
        handleCreate,

        editTarget,
        openEdit,
        closeEdit,
        handleUpdate,

        deleteTarget,
        openDelete,
        closeDelete,
        handleDelete,

        form,
        handleFormChange,
        saving,
        deleting,

        // Release train
        releaseState,
        openReleaseDraft,

        // Inline API error
        apiError,
        setApiError,
    };
}

// ── Internal helpers ──────────────────────────────────────────────────────────

/**
 * Converts form state to a clean API payload.
 * Authors/coAuthors: comma-separated string → trimmed string array.
 * whatChanged: textarea string → structured array.
 *
 */
function buildPayload(form: ChangelogFormState): ChangelogPayload {
    return {
        displayDate: form.displayDate.trim(),
        version: form.version.trim(),
        title: form.title.trim(),
        message: form.message.trim(),
        whatChanged: parseWhatChanged(form.whatChanged),
        type: form.type,
        authors: form.authors
            ? form.authors
                  .split(",")
                  .map((a) => a.trim())
                  .filter(Boolean)
            : [],
        coAuthors: form.coAuthors
            ? form.coAuthors
                  .split(",")
                  .map((a) => a.trim())
                  .filter(Boolean)
            : [],
    };
}
