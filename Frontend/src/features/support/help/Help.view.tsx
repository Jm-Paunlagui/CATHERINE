"use client";

/**
 * Help.view.tsx — Help Center body (client island).
 *
 * A searchable, categorised Q&A body with role-based content visibility.
 * Two-panel layout with a right rail for category navigation and a main
 * panel for articles. Header, footer and the <Suspense> boundary live in the
 * server shell (Help.page.tsx).
 *
 * Public route — accessible without authentication. Unauthenticated visitors
 * see only general categories. Authenticated users see categories up to
 * their role level (ADMIN → admin categories, SUPER_ADMIN → everything).
 */

import { ErrorBoundary } from "@/components/feedback/ErrorBoundary";

import { HelpArticlePanel } from "@/features/support/help/components/HelpArticlePanel";
import { HelpCategoryNav } from "@/features/support/help/components/HelpCategoryNav";
import { useHelp } from "@/features/support/help/help.hook";
import type { HelpText } from "@/features/support/help/i18n/en-US";

export interface HelpViewProps {
    text: HelpText["body"];
}

/** Search-param dependent body (`?category`, `?q`): client-rendered under the shell's <Suspense> (CSR bailout). */
function HelpBody({ text }: HelpViewProps) {
    const hook = useHelp();

    return (
        /* DOM order is nav-then-panel so the mobile stack reads       */
        /* "browse categories, then read"; flex-row-reverse flips it   */
        /* to panel-left on desktop.                                   */
        <div className="flex flex-col lg:flex-row-reverse lg:items-start gap-4 lg:gap-8">
            <HelpCategoryNav hook={hook} text={text.nav} />
            <div className="flex-1 min-w-0">
                <HelpArticlePanel hook={hook} text={text.panel} />
            </div>
        </div>
    );
}

// ── Export ────────────────────────────────────────────────────────────────────

export default function HelpView({ text }: HelpViewProps) {
    return (
        <ErrorBoundary>
            <HelpBody text={text} />
        </ErrorBoundary>
    );
}
