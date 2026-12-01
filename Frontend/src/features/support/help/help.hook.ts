/**
 * help.hook.js — State, search, category filter, and URL sync for the Help Center.
 *
 * No API layer — the localised corpus is server-seeded into `HelpArticlesProvider` by the Help
 * Center route (prerendered, no fetch, no loading state for content). Role-based visibility is resolved from
 * the user object returned by AuthService.isAuth().
 *
 * URL sync:
 *   ?category=account-login  ↔  selectedCategoryId
 *   ?q=search+term           ↔  searchQuery (set by SearchInput's debounce)
 *
 * @module help.hook
 */

import { useCallback, useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { useSearchParams } from "@/lib/navigation";
import { AuthService } from "@/lib/auth/AuthService";
import { ROLE_TIERS, type HelpCategory } from "@/features/support/help/help.data";
import { useHelpArticles } from "@/features/support/help/helpArticles.context";
import type { AuthUser } from "@/types/auth";
import { articleMatches, buildVocabulary, expandSynonyms, findSuggestion, tokenize } from "@/features/support/help/helpSearch";
import { reportHelpMiss } from "@/features/support/help/helpTelemetry";

/** Idle time (ms) after the query settles before a zero-result is reported. */
const MISS_REPORT_DEBOUNCE_MS = 1200;

/** Return object of {@link useHelp}. */
export interface UseHelpResult {
    // Auth
    user: AuthUser | null;
    isLoading: boolean;
    userTier: number;

    // Categories
    visibleCategories: HelpCategory[];
    filteredCategories: HelpCategory[];
    totalArticleCount: number;

    // Search
    searchQuery: string;
    setSearchQuery: (q: string) => void;
    matchCount: number;
    categoryMatchCounts: Record<string, number>;
    suggestion: string | null;
    applySuggestion: () => void;

    // Selection
    selectedCategoryId: string | null;
    selectCategory: (id: string | null) => void;
    expandedArticleId: string | null;
    toggleArticle: (id: string) => void;

    // Mobile nav
    navOpen: boolean;
    setNavOpen: Dispatch<SetStateAction<boolean>>;

    // Actions
    clearFilters: () => void;
}

/**
 * Help Center state: role-filtered categories, search, URL sync.
 * @returns Help Center state and actions
 */
export function useHelp(): UseHelpResult {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // ── URL sync ──────────────────────────────────────────────────────────────
    const [searchParams, setSearchParams] = useSearchParams();
    const urlCategory = searchParams.get("category");
    const urlQuery = searchParams.get("q") ?? "";

    // ── Input state ───────────────────────────────────────────────────────────
    const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(urlCategory);
    const [searchQuery, setSearchQuery] = useState(urlQuery);
    const [expandedArticleId, setExpandedArticleId] = useState<string | null>(null);

    /** Mobile-only disclosure for the category rail. */
    const [navOpen, setNavOpen] = useState(false);

    // ── Auth ──────────────────────────────────────────────────────────────────
    useEffect(() => {
        let cancelled = false;
        (async () => {
            const u = await AuthService.isAuth();
            if (!cancelled) {
                setUser(u || null);
                setIsLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    const userTier = ROLE_TIERS[String(user?.role)] ?? 0;
    const userRole = user?.role ?? null;

    // ── Corpus: server-seeded on the Help Center route (HelpArticlesProvider value) ──
    // Merged once per locale inside the provider. O(C + A).
    const { categories: allCategories } = useHelpArticles();

    // ── Derived: visible categories ───────────────────────────────────────────
    // Two visibility models, in priority order:
    //   1. `roles` — an exact allow-list. Authoritative when present, because a
    //      numeric tier cannot express "signed-in-only, exactly this role":
    //      several roles share tier 0 (see help.data.jsx header).
    //   2. `minRole` — the tier ladder, for everything else.
    const visibleCategories = useMemo(() => {
        return allCategories.filter((cat) => {
            if (Array.isArray(cat.roles)) return userRole != null && cat.roles.includes(userRole);
            const catTier = ROLE_TIERS[String(cat.minRole)] ?? 0;
            return userTier >= catTier;
        });
    }, [allCategories, userTier, userRole]);

    // ── Derived: filtered articles ────────────────────────────────────────────
    const query = searchQuery.trim().toLowerCase();

    // Tokenize + synonym-expand ONCE per query (not per article). The shared
    // engine gives the Help Center the same intelligence as the launcher:
    // curated synonyms ("logs" → "logging") and bounded typo tolerance.
    // `null` short-circuits the no-query path so browsing shows everything.
    const searchTokens = useMemo(() => (query ? expandSynonyms(tokenize(query)) : null), [query]);

    // Deduped corpus word set, rebuilt only on role change. Fuels the
    // "did you mean?" suggestion on the zero-match path. O(1) membership.
    const corpusVocabulary = useMemo(() => buildVocabulary(visibleCategories), [visibleCategories]);

    const { filteredCategories, matchCount, categoryMatchCounts } = useMemo(() => {
        const counts: Record<string, number> = {};

        const filtered = visibleCategories
            .map((cat): HelpCategory | null => {
                // Category filter
                if (selectedCategoryId && cat.id !== selectedCategoryId) {
                    counts[cat.id] = 0;
                    return null;
                }

                // Search filter — shared engine (synonyms + fuzzy) via articleMatches
                const articles = searchTokens ? cat.articles.filter((a) => articleMatches(a, searchTokens)) : cat.articles;

                counts[cat.id] = articles.length;

                if (articles.length === 0) return null;
                return { ...cat, articles };
            })
            .filter((cat): cat is HelpCategory => cat !== null);

        // Summed from the kept categories rather than accumulated inside the
        // map callback — identical value (a dropped category contributes 0),
        // without a render-phase reassignment (react-hooks/immutability).
        const total = filtered.reduce((sum, cat) => sum + cat.articles.length, 0);

        return { filteredCategories: filtered, matchCount: total, categoryMatchCounts: counts };
    }, [visibleCategories, selectedCategoryId, searchTokens]);

    // Count for the "All Categories" option in the rail
    const totalArticleCount = useMemo(() => {
        if (!searchTokens) return visibleCategories.reduce((sum, cat) => sum + cat.articles.length, 0);
        // When searching, count matches across all visible categories (ignoring category filter)
        return visibleCategories.reduce((sum, cat) => {
            return sum + cat.articles.filter((a) => articleMatches(a, searchTokens)).length;
        }, 0);
    }, [visibleCategories, searchTokens]);

    // ── Derived: "did you mean?" suggestion ─────────────────────────────────────
    // Only computed on the zero-match path — the closest real corpus word to
    // what the user typed, so the empty state offers a recovery instead of a
    // dead end. Mirrors the launcher's behavior exactly.
    const suggestion = useMemo(() => {
        if (!query || matchCount > 0) return null;
        return findSuggestion(tokenize(query), corpusVocabulary);
    }, [query, matchCount, corpusVocabulary]);

    // ── Zero-result telemetry (data-driven synonym growth) ──────────────
    // Report a miss ONLY after the query has settled (debounced), so a user
    // typing "loggin" reports the finished word once — not every keystroke.
    // Fire-and-forget + per-session dedupe live in reportHelpMiss. Guarded by
    // matchCount === 0 so a search that DID find something is never reported.
    useEffect(() => {
        if (!query || matchCount > 0) return undefined;
        const t = setTimeout(() => reportHelpMiss(query, "center"), MISS_REPORT_DEBOUNCE_MS);
        return () => clearTimeout(t);
    }, [query, matchCount]);

    // ── URL sync (state → URL) ────────────────────────────────────────────────
    useEffect(() => {
        setSearchParams(
            (prev) => {
                const next = new URLSearchParams(prev);
                if (selectedCategoryId) next.set("category", selectedCategoryId);
                else next.delete("category");
                if (searchQuery.trim()) next.set("q", searchQuery.trim());
                else next.delete("q");
                return next;
            },
            { replace: true },
        );
    }, [selectedCategoryId, searchQuery, setSearchParams]);

    // ── Actions ───────────────────────────────────────────────────────────────

    const selectCategory = useCallback((id: string | null) => {
        setSelectedCategoryId(id);
        setExpandedArticleId(null);
        setNavOpen(false);
    }, []);

    const handleSearch = useCallback((q: string) => {
        setSearchQuery(q);
        setExpandedArticleId(null);
    }, []);

    /**
     * Replace the current query with the suggested word and clear any category
     * filter so the recovered search spans the whole visible corpus. Wired to
     * the "Did you mean X?" button in the empty state.
     */
    const applySuggestion = useCallback(() => {
        if (!suggestion) return;
        setSearchQuery(suggestion);
        setSelectedCategoryId(null);
        setExpandedArticleId(null);
    }, [suggestion]);

    const toggleArticle = useCallback((id: string) => {
        setExpandedArticleId((prev) => (prev === id ? null : id));
    }, []);

    const clearFilters = useCallback(() => {
        setSelectedCategoryId(null);
        setSearchQuery("");
        setExpandedArticleId(null);
    }, []);

    return {
        // Auth
        user,
        isLoading,
        userTier,

        // Categories
        visibleCategories,
        filteredCategories,
        totalArticleCount,

        // Search
        searchQuery,
        setSearchQuery: handleSearch,
        matchCount,
        categoryMatchCounts,
        suggestion,
        applySuggestion,

        // Selection
        selectedCategoryId,
        selectCategory,
        expandedArticleId,
        toggleArticle,

        // Mobile nav
        navOpen,
        setNavOpen,

        // Actions
        clearFilters,
    };
}
