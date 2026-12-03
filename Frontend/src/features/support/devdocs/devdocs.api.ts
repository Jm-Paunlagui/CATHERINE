/**
 * devdocs.api.ts — HTTP calls for the developer documentation viewer.
 *
 * Every call goes through `httpClient`, which carries the session. That is not
 * incidental: the corpus is ADMIN / SUPER_ADMIN only and the server is the
 * thing enforcing it. There is no static copy of these documents anywhere in
 * this bundle, and adding one would defeat the gate — a file in `public/` is
 * served with no auth check at all.
 *
 * The server sends `Cache-Control: private, no-store` on all three responses,
 * so nothing here should add its own caching beyond the in-memory `useRequest`
 * entry that lives for the session.
 */

import type { AxiosResponse } from "axios";

import httpClient from "@/lib/http/HttpClient";
import type { ApiSuccess } from "@/types/api";

/** Document age relative to the code it describes. */
export type DevDocFreshness = "CURRENT" | "SUSPECT" | "UNKNOWN";

/** Index metadata for one document (no body). */
export interface DevDocMeta {
    /** `section/name` manifest key. */
    id: string;
    title: string;
    freshness?: DevDocFreshness;
    docCommittedAt?: string | null;
    sourceCommittedAt?: string | null;
}

/** One section of the documentation tree. */
export interface DevDocSection {
    name: string;
    docs?: DevDocMeta[];
}

/** Payload of `GET dev-docs/tree`. */
export interface DevDocTree {
    sections?: DevDocSection[];
}

/** Payload of `GET dev-docs/doc/:section/:name`. */
export interface DevDocContent extends DevDocMeta {
    markdown: string;
}

/** One search hit. */
export interface DevDocSearchHit {
    id: string;
    title: string;
    heading?: string | null;
    line: number;
    snippet: string;
}

/** Payload of `GET dev-docs/search`. */
export interface DevDocSearchResult {
    results?: DevDocSearchHit[];
    total?: number;
    truncated?: boolean;
}

export const devDocsApi = {
    /**
     * Fetch the section index. Metadata only — no document bodies, so this
     * stays small regardless of how large the corpus grows.
     */
    getTree: (): Promise<AxiosResponse<ApiSuccess<DevDocTree>>> => httpClient.get<ApiSuccess<DevDocTree>>("dev-docs/tree"),

    /**
     * Fetch one document's raw markdown.
     *
     * The id is `section/name` and is split across two path segments because
     * that is the shape the route takes. It is a server-side manifest key, not
     * a path — an unknown id is a 404 before the server touches its filesystem.
     *
     * @param id - e.g. "System Admin/data-purge-documentation"
     */
    getDoc: (id: string): Promise<AxiosResponse<ApiSuccess<DevDocContent>>> => {
        const [section = "", name = ""] = String(id ?? "").split("/");
        return httpClient.get<ApiSuccess<DevDocContent>>(`dev-docs/doc/${encodeURIComponent(section)}/${encodeURIComponent(name)}`);
    },

    /**
     * Literal substring search across the corpus. Server-side by design: the
     * alternative is shipping 1.3 MB of admin-only text to the browser to grep
     * it there, which would put the whole corpus in every admin's memory and
     * cache regardless of what they opened.
     *
     * @param q - at least 2 characters, or the server returns 400
     */
    search: (q: string): Promise<AxiosResponse<ApiSuccess<DevDocSearchResult>>> => httpClient.get<ApiSuccess<DevDocSearchResult>>("dev-docs/search", { params: { q } }),
};

export default devDocsApi;
