/**
 * Changelog.page.tsx — Version History server shell (no directive, no hooks).
 *
 * The heading is plain prerendered HTML (the Suspense fallback). The search-param dependent body
 * (`?date`, SUPER_ADMIN controls, API data) is the client `ChangelogView` island, so no SUPER_ADMIN
 * control is ever rendered here. The local <Suspense> is load-bearing: it is the only Suspense
 * ancestor of `useSearchParams`, so without it the static build fails ("Missing Suspense boundary").
 *
 * Imported only by src/app/[lang]/about/changelog/page.tsx and tests.
 */

import { Suspense } from "react";

import { ANIMATE_PAGE_ENTER } from "@/assets/styles/pre-set-styles";

import ChangelogView from "@/features/support/changelog/Changelog.view";
import { ChangelogFallback } from "@/features/support/changelog/components/ChangelogFallback";
import { getChangelogText } from "@/features/support/changelog/i18n";
import type { Locale } from "@/i18n/config";

export function ChangelogPage({ lang }: { lang: Locale }) {
    const t = getChangelogText(lang);

    return (
        <div className={ANIMATE_PAGE_ENTER}>
            <Suspense fallback={<ChangelogFallback text={t.heading} />}>
                <ChangelogView text={t} hookText={t.hook} typeLabels={t.typeLabels} />
            </Suspense>
        </div>
    );
}

export default ChangelogPage;
