import "server-only";

import type { AnswerRenderOptions } from "@/features/support/help/components/HelpFormula";
import type { HelpArticleId, HelpArticlesData, HelpCorpusCopy } from "@/features/support/help/help.types";
import type { Locale } from "@/i18n/config";

import de from "./de";
import enUS, { type HelpText } from "./en-US";
import es from "./es";
import fr from "./fr";
import it from "./it";

const TEXT: Readonly<Record<Locale, HelpText>> = { en: enUS, it, es, fr, de };

export type { HelpText };

/** Help Center text for a locale. Server-only: islands receive slices as props. O(1). */
export function getHelpText(locale: Locale): HelpText {
    return TEXT[locale];
}

/**
 * Answer paragraph layout per article. Locale-independent presentation (not copy), so it lives
 * here rather than in every locale file. Articles absent from this table render as one paragraph.
 */
const ANSWER_LAYOUT: Readonly<Partial<Record<HelpArticleId, Pick<AnswerRenderOptions, "chunk" | "perChunk">>>> = {
    "lockout-policy": { chunk: true },
    "lockout-escalation": { chunk: true },
    "session-timeout": { chunk: true },
    "credentials-safe": { chunk: true },
    "what-is-this": { chunk: true },
    "landing-pages": { chunk: true },
    "accent-palette": { chunk: true },
    "version-badge": { chunk: true },
    "money-exact": { chunk: true },
    "display-vs-stored": { chunk: true },
    "home-vs-dashboard": { chunk: true },
    "dashboard-shortcuts": { chunk: true },
    "full-page-vs-inline": { chunk: true },
    "error-envelope": { chunk: true },
    "what-to-do": { chunk: true, perChunk: 2 },
    "server-outage-lock": { chunk: true },
    "how-db-works": { chunk: true },
    "no-raw-sql": { chunk: true },
    "what-is-mira": { chunk: true },
    "lazy-cursor": { chunk: true },
    "how-cache-works": { chunk: true },
    "cache-invalidation": { chunk: true },
    "what-is-cors": { chunk: true },
    "middleware-chain": { chunk: true },
    "order-matters": { chunk: true },
    "boot-guard": { chunk: true },
    clustering: { chunk: true },
    "pkg-build": { chunk: true },
    "two-records": { chunk: true },
    "request-id-trace": { chunk: true },
    redaction: { chunk: true },
    "browse-logs": { chunk: true },
    "how-metrics-work": { chunk: true },
    "golden-signals": { chunk: true, perChunk: 2 },
    alerts: { chunk: true },
    "frontend-telemetry": { chunk: true },
    roles: { chunk: true },
    "tamper-evident": { chunk: true },
    "safety-guards": { chunk: true },
    provisioning: { chunk: true },
};

/** Materialise one locale's corpus: attach answer layout + highlights. Pure JSON. O(total copy). */
function assemble(corpus: HelpCorpusCopy): HelpArticlesData {
    return {
        categories: corpus.map(({ id, label, description, roleGroup, articles }) => ({
            id,
            label,
            description,
            ...(roleGroup !== undefined ? { roleGroup } : {}),
            articles: articles.map(({ id: articleId, question, answer, highlight, tags, detail }) => ({
                id: articleId,
                question,
                answer,
                answerRender: { ...ANSWER_LAYOUT[articleId], highlight: highlight.map(({ phrase, tone }) => ({ phrase, tone })) },
                ...(detail !== undefined ? { detail } : {}),
                tags: [...tags],
            })),
        })),
    };
}

const ARTICLES = new Map<Locale, HelpArticlesData>();

/**
 * Localised Help article corpus for ONE locale. Server-only. Two consumers:
 *   - `app/[lang]/help-articles.json/route.ts` → static `/<lang>/help-articles.json` (lazy client load);
 *   - the Help Center route (`Help.page.tsx`) → seed prop for `HelpArticlesProvider`.
 * No other route carries the corpus. Memoised per locale (build renders many pages).
 * Complexity: O(total copy) on first call per locale, O(1) after.
 *
 * @param locale — validated route locale
 * @returns ordered categories with localised text, tags, highlights and structured detail (JSON-safe)
 */
export function getHelpArticles(locale: Locale): HelpArticlesData {
    let data = ARTICLES.get(locale);
    if (!data) {
        data = assemble(TEXT[locale].corpus);
        ARTICLES.set(locale, data);
    }
    return data;
}
