/**
 * helpArticleDetails.tsx — maps structured rich-detail COPY to the Help Center's formula components.
 *
 * Pure renderer: no hooks, no API, no locale imports, no raw HTML. Client-safe: `mergeHelpCategories`
 * (help.data.tsx) calls it while assembling the corpus, whether that corpus came from the Help Center's
 * server seed or the lazily fetched `/<lang>/help-articles.json`; `HelpArticleCard` renders the result.
 *
 * Blocks render in the fixed order formula → defList → example → callout.
 *
 * Security: CWE-79 — every string becomes a React text node; there is no HTML parsing and no
 * `dangerouslySetInnerHTML`. The callout's single `{mark}` token is split with `String.split`, never
 * interpreted as markup. Complexity: O(total detail text length).
 *
 * @module helpArticleDetails
 */

import type { ReactNode } from "react";

import { Callout, DefList, Formula, Mark, WorkedExample } from "@/features/support/help/components/HelpFormula";
import type { HelpDetailCopy } from "@/features/support/help/help.types";

/** The token a callout's `text` carries exactly once; replaced by its `mark` phrase. */
export const CALLOUT_MARK_TOKEN = "{mark}";

/**
 * Split callout text around its `{mark}` token and drop the neutral highlight in between.
 * A missing token renders the plain text followed by nothing (tests forbid that shape).
 */
function calloutBody(text: string, mark: string): ReactNode {
    const [before = "", ...rest] = text.split(CALLOUT_MARK_TOKEN);
    if (rest.length === 0) return text;
    return (
        <>
            {before}
            <Mark tone="plain">{mark}</Mark>
            {rest.join(CALLOUT_MARK_TOKEN)}
        </>
    );
}

/**
 * Render one article's structured detail copy as the Help Center rich-detail tree.
 *
 * @param detail — the article's `detail` copy from a locale file
 * @returns the JSX tree (`Formula` / `DefList` / `WorkedExample` / `Callout`)
 */
export function renderHelpDetail(detail: HelpDetailCopy): ReactNode {
    const { formula, defList, example, callout } = detail;
    return (
        <>
            {formula && <Formula label={formula.label}>{formula.text}</Formula>}
            {defList && <DefList label={defList.label} items={defList.items} />}
            {example && <WorkedExample title={example.title} variant={example.variant} steps={example.steps} result={example.result} exampleLabel={example.exampleLabel} resultLabel={example.resultLabel} />}
            {callout && <Callout variant={callout.variant}>{calloutBody(callout.text, callout.mark)}</Callout>}
        </>
    );
}
