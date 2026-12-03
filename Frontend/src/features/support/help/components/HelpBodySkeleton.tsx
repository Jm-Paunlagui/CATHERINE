import Skeleton from "@/components/ui/Skeleton";

/** Shown in the prerendered HTML until the search-param-dependent body hydrates. Server-compatible. */
export function HelpBodySkeleton() {
    return (
        <div className="flex flex-col lg:flex-row-reverse lg:items-start gap-4 lg:gap-8" aria-busy="true">
            <div className="lg:w-72 shrink-0">
                <Skeleton variant="list" lines={4} />
            </div>
            <div className="flex-1 min-w-0">
                <Skeleton variant="text" lines={6} />
            </div>
        </div>
    );
}

export default HelpBodySkeleton;
