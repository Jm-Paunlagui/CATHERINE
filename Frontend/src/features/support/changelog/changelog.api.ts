/**
 * changelog.api.js
 *
 * HTTP calls for the Version History / Changelog feature.
 * All requests are routed through HttpClient (CSRF auto-injected).
 */

import type { AxiosResponse } from "axios";

import httpClient from "@/lib/http/HttpClient";
import type { StageId } from "@/config/appVersion";
import type { ApiSuccess } from "@/types/api";

/** Entry type keys accepted by the backend. */
export type ChangelogType = "breaking" | "feat" | "fix" | "patch" | "perf" | "refactor" | "security" | "test" | "docs" | "chore" | "release";

/** One "What Changed" bullet, optionally with nested sub-bullets. */
export interface WhatChangedItem {
    text: string;
    items?: string[];
}

/** One changelog entry. `authors`/`coAuthors` are stripped from the public payload. */
export interface ChangelogEntry {
    id: string;
    displayDate: string;
    version: string;
    title: string;
    message: string;
    whatChanged?: WhatChangedItem[];
    type: ChangelogType | string;
    authors?: string[];
    coAuthors?: string[];
}

/** Body for create / update. */
export interface ChangelogPayload {
    displayDate: string;
    version: string;
    title: string;
    message: string;
    whatChanged: WhatChangedItem[];
    type: string;
    authors: string[];
    coAuthors: string[];
}

/** Backend-supplied pre-fill for the create form. */
export interface ReleaseDraft {
    version: string;
    type: string;
    title?: string;
    message?: string;
}

export type ReleaseBump = "patch" | "minor" | "major";

/** Release-train state from `GET changelog/release/current` (SUPER_ADMIN only). */
export interface ReleaseState {
    hasTarget: boolean;
    version: string;
    core?: string;
    stage: StageId | null;
    drafts?: {
        content?: ReleaseDraft;
        promote?: ReleaseDraft;
        cut?: ReleaseDraft;
        open?: Record<ReleaseBump, ReleaseDraft>;
    };
}

type Res<T> = Promise<AxiosResponse<ApiSuccess<T>>>;

export const changelogApi = {
    /** Authenticated read — includes `authors` / `coAuthors`. */
    list: (): Res<ChangelogEntry[]> => httpClient.get<ApiSuccess<ChangelogEntry[]>>("changelog"),

    /**
     * Unauthenticated read. Same entries as `list`, minus `authors` /
     * `coAuthors` (stripped server-side). Used by the public Version History
     * page and by VersionContext, which must resolve the real version for
     * anonymous visitors — `list` 401s for them, and the badge would otherwise
     * fall back to the build-time package.json version.
     */
    listPublic: (): Res<ChangelogEntry[]> => httpClient.get<ApiSuccess<ChangelogEntry[]>>("changelog/public"),

    /**
     * Unauthenticated read of the NEWEST public entry only — `data` is exactly
     * `listPublic`'s `data[0]` (or null when empty). What VersionContext reads:
     * the full list is ~540 KB to resolve one field.
     */
    latestPublic: (): Res<ChangelogEntry | null> => httpClient.get<ApiSuccess<ChangelogEntry | null>>("changelog/public/latest"),

    /** Creates an entry (single write path for content builds and release markers). */
    create: (data: ChangelogPayload): Res<ChangelogEntry> => httpClient.post<ApiSuccess<ChangelogEntry>>("changelog", data),

    /** Updates entry `id`. */
    update: (id: string, data: ChangelogPayload): Res<ChangelogEntry> => httpClient.put<ApiSuccess<ChangelogEntry>>(`changelog/${id}`, data),

    /** Deletes entry `id`. */
    delete: (id: string): Res<null> => httpClient.delete<ApiSuccess<null>>(`changelog/${id}`),

    /**
     * Release-train state (SUPER_ADMIN only). Read-only — returns the in-flight
     * target, allowed actions, and the `drafts` the create form is seeded with.
     * Transitions are written through `create` (single write path).
     */
    release: {
        current: (): Res<ReleaseState | null> => httpClient.get<ApiSuccess<ReleaseState | null>>("changelog/release/current"),
    },
};
