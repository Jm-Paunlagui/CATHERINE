/**
 * help.types.ts — client-safe types for the Help Center article corpus.
 *
 * Three layers of shape:
 *   1. COPY   — what a locale file (`i18n/{en-US,en-PH,de}.ts`) holds: plain strings only
 *               (questions, answers, tags, highlight phrases, structured detail text). No JSX.
 *   2. DATA   — what the server loader (`i18n/index.ts → getHelpArticles`) returns: the copy for ONE
 *               locale with answer render options attached. Pure JSON (no `ReactNode`), so the same
 *               value is the static `/<lang>/help-articles.json` body AND the seed prop the Help
 *               Center route passes to `HelpArticlesProvider`.
 *   3. ASSEMBLED — `HelpCategory`/`HelpArticle` in `help.data.tsx`: DATA merged with client-only
 *               metadata (icon, colour, role rule, article order) and the rich detail rendered
 *               to a `ReactNode` by `renderHelpDetail`.
 *
 * This module is type-only at runtime (no values), so any file may import it.
 *
 * @module help.types
 */

import type { AnswerRenderOptions } from "@/features/support/help/components/HelpFormula";

// ── IDs ───────────────────────────────────────────────────────────────────────

/** Every Help category slug (used in `?category=`). Order lives in `help.data.tsx`. */
export type HelpCategoryId =
    | "account-login"
    | "getting-started"
    | "appearance"
    | "version-history"
    | "money-currency"
    | "dashboard-home"
    | "errors-troubleshooting"
    | "database-connection"
    | "mira-orm"
    | "caching"
    | "cors-setup"
    | "request-lifecycle"
    | "boot-config-build"
    | "logging-audit"
    | "metrics-observability"
    | "admin-management";

/** Every Help article slug (globally unique — the launcher keys results on it). */
export type HelpArticleId =
    // account-login
    | "lockout-policy"
    | "lockout-escalation"
    | "session-timeout"
    | "credentials-safe"
    | "wrong-password-message"
    // getting-started
    | "what-is-this"
    | "landing-pages"
    | "find-help"
    // appearance
    | "dark-mode"
    | "accent-palette"
    | "layout-transparency"
    | "personalize-stored"
    // version-history
    | "where-changelog"
    | "version-badge"
    // money-currency
    | "money-exact"
    | "display-vs-stored"
    | "money-inert"
    // dashboard-home
    | "home-vs-dashboard"
    | "security-demo"
    | "dashboard-shortcuts"
    // errors-troubleshooting
    | "full-page-vs-inline"
    | "error-envelope"
    | "what-to-do"
    | "server-outage-lock"
    // database-connection
    | "how-db-works"
    | "no-raw-sql"
    | "demo-mode"
    // mira-orm
    | "what-is-mira"
    | "lazy-cursor"
    | "advanced-unused"
    // caching
    | "how-cache-works"
    | "cache-invalidation"
    | "cache-stampede"
    // cors-setup
    | "what-is-cors"
    | "configure-cors"
    // request-lifecycle
    | "middleware-chain"
    | "order-matters"
    | "error-catch-all"
    // boot-config-build
    | "boot-guard"
    | "clustering"
    | "pkg-build"
    // logging-audit
    | "two-records"
    | "request-id-trace"
    | "redaction"
    | "browse-logs"
    // metrics-observability
    | "how-metrics-work"
    | "golden-signals"
    | "alerts"
    | "frontend-telemetry"
    // admin-management
    | "roles"
    | "tamper-evident"
    | "safety-guards"
    | "provisioning";

// ── Copy (locale files) ───────────────────────────────────────────────────────

/** Semantic tone of an answer highlight chip. */
export type HelpHighlightTone = "key" | "good" | "bad";

/** One author-chosen phrase to highlight; `phrase` must occur verbatim in the answer. */
export interface HelpHighlightCopy {
    phrase: string;
    tone: HelpHighlightTone;
}

/** DefList accent colours (see `DEFLIST_ACCENT` in HelpFormula). */
export type HelpDefListColor = "orange" | "blue" | "green" | "red" | "purple" | "grey";

/** WorkedExample badge variants (see `WorkedExample` in HelpFormula). */
export type HelpExampleVariant = "success" | "danger" | "warn" | "info" | "blue" | "green" | "red" | "purple" | "orange" | "grey";

/**
 * Structured rich-detail copy. Each block is optional; the renderer emits present blocks in the
 * fixed order formula → defList → example → callout (the order every article uses).
 */
export interface HelpDetailCopy {
    formula?: { label: string; text: string };
    defList?: { label: string; items: Array<{ name: string; desc: string; color: HelpDefListColor }> };
    example?: {
        title: string;
        variant: HelpExampleVariant;
        steps: Array<{ label: string; value: string }>;
        result: string;
        /** Localised badge text (en-US "Example"). */
        exampleLabel: string;
        /** Localised result-row label (en-US "Result"). */
        resultLabel: string;
    };
    /** `text` holds exactly one `{mark}` token, replaced by `mark` rendered as a neutral highlight. */
    callout?: { variant: "info" | "warn" | "success"; text: string; mark: string };
}

/** One article as a locale file holds it. */
export interface HelpArticleCopy {
    id: HelpArticleId;
    question: string;
    /** Plain-language answer (no evidence, no code). */
    answer: string;
    /** Phrases to highlight inside `answer`. */
    highlight: HelpHighlightCopy[];
    /** Search keywords. */
    tags: string[];
    detail?: HelpDetailCopy;
}

/** One category as a locale file holds it. */
export interface HelpCategoryCopy {
    id: HelpCategoryId;
    label: string;
    description: string;
    /** Nav divider label for a `roles`-scoped category. */
    roleGroup?: string;
    articles: HelpArticleCopy[];
}

/** The ordered article corpus of one locale. */
export type HelpCorpusCopy = HelpCategoryCopy[];

// ── Data (server loader → static JSON / seed prop → client store) ────────────

/** One localised article. JSON-serialisable (static file + RSC prop). */
export interface HelpArticleData {
    /** Unique slug. */
    id: string;
    question: string;
    /** Plain-English answer (no evidence, no code). */
    answer: string;
    /** Chunking / highlighting options for the answer body. */
    answerRender?: AnswerRenderOptions;
    /** Optional structured rich content; rendered client-side by `renderHelpDetail`. */
    detail?: HelpDetailCopy;
    /** Search keywords. */
    tags: string[];
}

/** One localised category (text only — icon/colour/role rule live client-side). */
export interface HelpCategoryData {
    id: string;
    label: string;
    description: string;
    roleGroup?: string;
    articles: HelpArticleData[];
}

/** What `getHelpArticles(locale)` returns, `/<lang>/help-articles.json` serves, and the client store caches. */
export interface HelpArticlesData {
    categories: HelpCategoryData[];
}

/** Load state of one locale's corpus on the client. */
export type HelpArticlesStatus = "idle" | "loading" | "ready" | "error";
