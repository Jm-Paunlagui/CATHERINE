/**
 * help.data.tsx — client-only metadata for the Help Center corpus + the merger that joins it with
 * the server-fed localised copy.
 *
 * WHAT THIS FILE DOES
 * ───────────────────
 * The article TEXT (questions, answers, tags, highlights, structured detail) is localised and lives in
 * `i18n/{en-US,en-PH,de}.ts`. The server emits ONE locale's copy as static `/<lang>/help-articles.json`
 * (lazily fetched by the Help Assistant) and seeds the Help Center route directly; both reach this
 * module through `HelpArticlesProvider`. This file holds what is NOT copy and cannot be JSON
 * (icon components are functions): per category its icon, colour, visibility rule, and the
 * canonical article order. `mergeHelpCategories` joins the two by ID, so neither side can
 * silently reorder or drop an article, and renders the structured detail to JSX.
 *
 * HOW ROLE FILTERING WORKS
 * ────────────────────────
 * Two visibility models, checked in priority order (identical in both hooks):
 *   1. `roles` — an exact allow-list. Authoritative when present: a category is
 *      visible iff the user is signed in AND their role is in the list.
 *   2. `minRole` — the tier ladder. Visible iff the user's tier is at least
 *      the category's minRole tier. Tiers:
 *         null / USER            → tier 0 (general only)
 *         ADMIN                  → tier 1 (general + admin)
 *         SUPER_ADMIN            → tier 2 (everything)
 *
 * A tier is a LADDER, so it cannot express "signed-in-only, exactly this role".
 * The three System categories (logging, metrics, admin management) therefore
 * carry an explicit `roles` allow-list INSTEAD of a tier, and a localised `roleGroup`
 * label so their own nav divider never gets stamped over another role-scoped
 * feature's rows — see HelpCategoryNav.tsx's `categoryGroup()`.
 *
 * Role gating is a UX convenience only (CWE-863 is enforced server-side); the corpus is
 * public, non-sensitive help text, so the full locale corpus is shipped and filtered here.
 *
 * @module help.data
 */

import {
    LuChartColumn,
    LuCoins,
    LuDatabase,
    LuDatabaseBackup,
    LuGitBranch,
    LuHistory,
    LuLayoutDashboard,
    LuNetwork,
    LuPalette,
    LuRocket,
    LuScrollText,
    LuSettings,
    LuShieldCheck,
    LuTriangleAlert,
    LuUserCog,
} from "react-icons/lu";
import type { ReactNode } from "react";
import type { IconType } from "react-icons";

import { renderHelpDetail } from "@/features/support/help/helpArticleDetails";
import type { HelpArticleData, HelpArticleId, HelpArticlesData, HelpCategoryData, HelpCategoryId } from "@/features/support/help/help.types";
import type { Role } from "@/types/auth";

// ── Role tier mapping ─────────────────────────────────────────────────────────

/**
 * Tier per role. Keys include the literal strings "null" / "undefined" so an
 * anonymous visitor (`ROLE_TIERS[String(role)]`) resolves to tier 0.
 */
export const ROLE_TIERS: Readonly<Record<string, number>> = { null: 0, undefined: 0, USER: 0, ADMIN: 1, SUPER_ADMIN: 2 };

// ── Types ─────────────────────────────────────────────────────────────────────

/** Colour keys a category may use (badge / timeline dot). */
export type HelpCategoryColor = "blue" | "orange" | "yellow" | "grey" | "purple" | "turquoise" | "red";

/** Tier-ladder minimum role. `null` = visible to everyone, including anonymous. */
export type HelpMinRole = Extract<Role, "ADMIN" | "SUPER_ADMIN"> | null;

/** One assembled Q&A article (localised copy + rendered detail). */
export interface HelpArticle extends Omit<HelpArticleData, "detail"> {
    /** Rich content (formulas, tables, examples), rendered from the structured copy. */
    detail?: ReactNode;
}

/** Client-only metadata for one category; text comes from the localised data. */
export interface HelpCategoryMeta {
    /** Unique slug (used in URL `?category=`). */
    id: HelpCategoryId;
    icon: IconType;
    color: HelpCategoryColor;
    /** Minimum role tier to see this category (ignored when `roles` is set). */
    minRole?: HelpMinRole;
    /** Exact role allow-list; authoritative when present. */
    roles?: Role[];
    /** Canonical article order. */
    articleIds: readonly HelpArticleId[];
}

/** One assembled help category: metadata + localised text + ordered articles. */
export interface HelpCategory extends Omit<HelpCategoryMeta, "articleIds">, Omit<HelpCategoryData, "id" | "articles"> {
    articles: HelpArticle[];
}

// ── Category metadata (canonical order) ──────────────────────────────────────

export const HELP_CATEGORY_META: readonly HelpCategoryMeta[] = [
    // ══════════════════════════════════════════════════════════════════════════
    // TIER 0 — General (visible to everyone, including unauthenticated)
    // ══════════════════════════════════════════════════════════════════════════
    { id: "account-login", icon: LuShieldCheck, color: "blue", minRole: null, articleIds: ["lockout-policy", "lockout-escalation", "session-timeout", "credentials-safe", "wrong-password-message"] },
    { id: "getting-started", icon: LuRocket, color: "orange", minRole: null, articleIds: ["what-is-this", "landing-pages", "find-help"] },
    { id: "appearance", icon: LuPalette, color: "purple", minRole: null, articleIds: ["dark-mode", "accent-palette", "layout-transparency", "personalize-stored"] },
    { id: "version-history", icon: LuHistory, color: "grey", minRole: null, articleIds: ["where-changelog", "version-badge"] },
    { id: "money-currency", icon: LuCoins, color: "yellow", minRole: null, articleIds: ["money-exact", "display-vs-stored", "money-inert"] },
    { id: "dashboard-home", icon: LuLayoutDashboard, color: "blue", minRole: null, articleIds: ["home-vs-dashboard", "security-demo", "dashboard-shortcuts"] },
    { id: "errors-troubleshooting", icon: LuTriangleAlert, color: "red", minRole: null, articleIds: ["full-page-vs-inline", "error-envelope", "what-to-do", "server-outage-lock"] },

    // ══════════════════════════════════════════════════════════════════════════
    // TIER 1 — Admin (visible to ADMIN and above)
    // ══════════════════════════════════════════════════════════════════════════
    { id: "database-connection", icon: LuDatabase, color: "turquoise", minRole: "ADMIN", articleIds: ["how-db-works", "no-raw-sql", "demo-mode"] },
    { id: "mira-orm", icon: LuGitBranch, color: "purple", minRole: "ADMIN", articleIds: ["what-is-mira", "lazy-cursor", "advanced-unused"] },
    { id: "caching", icon: LuDatabaseBackup, color: "orange", minRole: "ADMIN", articleIds: ["how-cache-works", "cache-invalidation", "cache-stampede"] },
    { id: "cors-setup", icon: LuNetwork, color: "grey", minRole: "ADMIN", articleIds: ["what-is-cors", "configure-cors"] },
    { id: "request-lifecycle", icon: LuScrollText, color: "blue", minRole: "ADMIN", articleIds: ["middleware-chain", "order-matters", "error-catch-all"] },

    // ══════════════════════════════════════════════════════════════════════════
    // TIER 2 — Super Admin (visible to SUPER_ADMIN via minRole)
    // ══════════════════════════════════════════════════════════════════════════
    { id: "boot-config-build", icon: LuSettings, color: "grey", minRole: "SUPER_ADMIN", articleIds: ["boot-guard", "clustering", "pkg-build"] },

    // ══════════════════════════════════════════════════════════════════════════
    // ROLE-SCOPED — System (SUPER_ADMIN only, grouped under a localised "System" divider)
    // ══════════════════════════════════════════════════════════════════════════
    { id: "logging-audit", icon: LuScrollText, color: "purple", roles: ["SUPER_ADMIN"], articleIds: ["two-records", "request-id-trace", "redaction", "browse-logs"] },
    { id: "metrics-observability", icon: LuChartColumn, color: "turquoise", roles: ["SUPER_ADMIN"], articleIds: ["how-metrics-work", "golden-signals", "alerts", "frontend-telemetry"] },
    { id: "admin-management", icon: LuUserCog, color: "orange", roles: ["SUPER_ADMIN"], articleIds: ["roles", "tamper-evident", "safety-guards", "provisioning"] },
];

// ── Merger ────────────────────────────────────────────────────────────────────

/**
 * Join server-fed localised copy with the client metadata, in the metadata's canonical order.
 *
 * Throws when a category or article ID is missing from `data` — a missing translation must fail the
 * build (prerender) and tests loudly rather than silently hide help. Extra IDs in `data` are ignored.
 * Pure; callers memoise on `data` identity. O(C + A) time and space (C categories, A articles).
 *
 * @param data — one locale's `HelpArticlesData` (from `getHelpArticles` via `HelpArticlesProvider`)
 * @returns assembled categories with icon/colour/role rule and ordered articles
 */
export function mergeHelpCategories(data: HelpArticlesData): HelpCategory[] {
    const byCategory = new Map(data.categories.map((cat) => [cat.id, cat]));
    return HELP_CATEGORY_META.map(({ articleIds, ...meta }) => {
        const copy = byCategory.get(meta.id);
        if (!copy) throw new Error(`Help corpus is missing category "${meta.id}"`);
        const byArticle = new Map(copy.articles.map((a) => [a.id, a]));
        const articles = articleIds.map((articleId): HelpArticle => {
            const article = byArticle.get(articleId);
            if (!article) throw new Error(`Help corpus is missing article "${meta.id}/${articleId}"`);
            const { detail, ...rest } = article;
            return detail !== undefined ? { ...rest, detail: renderHelpDetail(detail) } : rest;
        });
        return {
            ...meta,
            label: copy.label,
            description: copy.description,
            ...(copy.roleGroup !== undefined ? { roleGroup: copy.roleGroup } : {}),
            articles,
        };
    });
}
