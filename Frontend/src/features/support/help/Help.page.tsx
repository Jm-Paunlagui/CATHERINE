/**
 * Help.page.tsx — Help Center server shell (no directive, no hooks).
 *
 * Header, footer and skeleton are plain prerendered HTML. The search-param dependent body
 * (`?category`, `?q`, role-scoped articles) is the client `HelpView` island. The local
 * <Suspense> is load-bearing: it is the only Suspense ancestor of `useSearchParams`, so
 * without it the static build fails ("Missing Suspense boundary").
 *
 * Imported only by src/app/[lang]/about/help/page.tsx and tests.
 */

import { Suspense } from "react";

import { ANIMATE_PAGE_ENTER, PAGE_GUTTER } from "@/assets/styles/pre-set-styles";

import { HelpBodySkeleton } from "@/features/support/help/components/HelpBodySkeleton";
import { HelpFooter } from "@/features/support/help/components/HelpFooter";
import { HelpHeader } from "@/features/support/help/components/HelpHeader";
import HelpView from "@/features/support/help/Help.view";
import { HelpArticlesProvider } from "@/features/support/help/helpArticles.context";
import { getHelpArticles, getHelpText } from "@/features/support/help/i18n";
import type { Locale } from "@/i18n/config";

export function HelpPage({ lang }: { lang: Locale }) {
    const t = getHelpText(lang);

    return (
        <div className={ANIMATE_PAGE_ENTER}>
            <div className={`max-w-6xl mx-auto ${PAGE_GUTTER} py-10 font-aumovio space-y-8`}>
                <HelpHeader text={t.header} />
                {/* Server seed: the only route whose payload carries the article corpus (prerendered). Every
                    other route's HelpAssistant lazily loads the static /<lang>/help-articles.json instead. */}
                <HelpArticlesProvider value={getHelpArticles(lang)}>
                    <Suspense fallback={<HelpBodySkeleton />}>
                        <HelpView text={t.body} />
                    </Suspense>
                </HelpArticlesProvider>
                <HelpFooter text={t.footer} />
            </div>
        </div>
    );
}

export default HelpPage;
