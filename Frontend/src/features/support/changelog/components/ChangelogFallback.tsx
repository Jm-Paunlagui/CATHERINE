import Skeleton from "@/components/ui/Skeleton";

import { ChangelogHeading } from "@/features/support/changelog/components/ChangelogHeading";
import type { ChangelogText } from "@/features/support/changelog/i18n/en-US";
import { PAGE_GUTTER } from "@/assets/styles/pre-set-styles";

/** Prerendered fallback: static heading + skeleton until the search-param dependent content hydrates. Server-compatible. */
export function ChangelogFallback({ text }: { text: ChangelogText["heading"] }) {
    return (
        <div className={`${PAGE_GUTTER} py-4 md:py-6 font-aumovio space-y-8`} aria-busy="true">
            <ChangelogHeading text={text} />
            <Skeleton variant="list" lines={5} />
        </div>
    );
}

export default ChangelogFallback;
