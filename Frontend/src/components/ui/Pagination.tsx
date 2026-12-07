/**
 * Pagination — Page navigation + optional per-page selector.
 *
 * Props:
 *   page             — current page (1-indexed)
 *   totalPages       — total number of pages
 *   onChange         — (page: number) => void
 *   siblingCount     — pages shown on each side of current (default 1)
 *   showEnds         — boolean (first/last page buttons)
 *   size             — 'sm'|'md'|'lg'
 *   variant          — 'default'|'rounded'
 *   pageSize         — current page size value (optional)
 *   pageSizeOptions  — number[] (optional)
 *   onPageSizeChange — (size: number) => void (optional)
 */

import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { TRANSITION_COLORS } from "@/assets/styles/pre-set-styles";
import { useDictionary } from "@/i18n/LocaleProvider";

type PageItem = number | typeof ELLIPSIS_START | typeof ELLIPSIS_END;

function buildRange(start: number, end: number): number[] {
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

// Two distinct gap markers: the page list is de-duplicated with a Set (page 1
// or the last page can also fall inside the sibling window), and one shared
// "..." string collapsed BOTH gaps into one — mid-range the list read
// "1 … 999 1000 1001 2279" with no marker before the last page.
const ELLIPSIS_START = "ellipsis-start";
const ELLIPSIS_END = "ellipsis-end";
const isEllipsis = (p: unknown): p is typeof ELLIPSIS_START | typeof ELLIPSIS_END => p === ELLIPSIS_START || p === ELLIPSIS_END;

function getPages(current: number, total: number, sibling = 1): PageItem[] {
    const range = sibling + 5;
    if (total <= range) return buildRange(1, total);
    const left = Math.max(current - sibling, 1);
    const right = Math.min(current + sibling, total);
    const pages: PageItem[] = [1];
    if (left > 2) pages.push(ELLIPSIS_START);
    pages.push(...buildRange(left, right));
    if (right < total - 1) pages.push(ELLIPSIS_END);
    pages.push(total);
    return [...new Set(pages)];
}

// min-w, not w: a fixed square clipped any page number past 3 digits. The
// minimum keeps 1–2 digit pages and the chevrons square; the padding lets a
// long number (e.g. 1,000,000,000) widen its own button instead of overflowing.
const SZ = {
    sm: { btn: "min-w-7 h-7 px-1.5 text-xs", sel: "h-7 text-xs" },
    md: { btn: "min-w-8 h-8 px-2 text-sm", sel: "h-8 text-sm" },
    lg: { btn: "min-w-10 h-10 px-2.5 text-base", sel: "h-10 text-base" },
};

const DEFAULT_CLS = "bg-(--bg-surface) dark:bg-(--bg-surface-2) border-(--btn-neutral-border) text-black/70 dark:text-white/70 hover:border-orange-400 hover:text-(--accent-foreground) dark:hover:border-orange-400";
const ACTIVE_CLS = "bg-orange-400 text-(--on-accent-text) border-orange-400 shadow-lg shadow-orange-400/30";
const GHOST_CLS = "bg-transparent border-transparent text-grey-400 cursor-default pointer-events-none";

// ─── Custom per-page dropdown ─────────────────────────────────────────────────

interface PageSizeSelectProps {
    value?: number;
    options: number[];
    onChange: (size: number) => void;
    selSz: string;
    radius: string;
}

function PageSizeSelect({ value, options, onChange, selSz, radius }: PageSizeSelectProps) {
    const dict = useDictionary();
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => {
            if (!ref.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("mousedown", onDown);
        return () => document.removeEventListener("mousedown", onDown);
    }, [open]);

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-label={dict.sharedControls.pageSize}
                className={`relative hit-area flex items-center gap-2 pl-2.5 pr-2 cursor-pointer font-aumovio-bold shrink-0
                    border ${TRANSITION_COLORS} ${selSz} ${radius} ${DEFAULT_CLS}
                    ${open ? "border-orange-400 text-(--accent-foreground)" : ""}`}
            >
                <span>{value?.toLocaleString()}</span>
                <ChevronDownIcon className={`w-3 h-3 shrink-0 ${TRANSITION_COLORS} ${open ? "rotate-180 text-(--accent-foreground)" : ""}`} />
            </button>

            {open && (
                <ul
                    className="absolute bottom-full mb-1.5 left-0 z-50 min-w-full max-h-52 overflow-y-auto overflow-x-hidden
                        bg-(--bg-surface) dark:bg-(--bg-surface-2) border border-grey-200 dark:border-grey-700
                        rounded-surface shadow-xl shadow-black/10 dark:shadow-black/40 py-1 font-aumovio
                        [&::-webkit-scrollbar]:hidden"
                    style={{ scrollbarWidth: "none" }}
                >
                    {options.map((n) => (
                        <li
                            key={n}
                            onClick={() => {
                                onChange(n);
                                setOpen(false);
                            }}
                            className={`flex items-center px-3 py-2 cursor-pointer font-aumovio-bold ${TRANSITION_COLORS}
                                ${n === value ? "bg-orange-400 text-(--on-accent-text)" : "text-black/70 dark:text-white/70 hover:bg-orange-400/10 dark:hover:bg-orange-400/10 hover:text-(--accent-foreground)"}`}
                        >
                            {n.toLocaleString()}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export interface PaginationProps {
    /** Current page (1-indexed). */
    page: number;
    totalPages: number;
    onChange?: (page: number) => void;
    /** Pages shown on each side of current. */
    siblingCount?: number;
    /** Show the numbered page buttons. */
    showEnds?: boolean;
    size?: keyof typeof SZ;
    variant?: "default" | "rounded";
    pageSize?: number;
    pageSizeOptions?: number[];
    onPageSizeChange?: (size: number) => void;
}

export function Pagination({ page, totalPages, onChange, siblingCount = 1, showEnds = true, size = "md", variant = "default", pageSize, pageSizeOptions, onPageSizeChange }: PaginationProps) {
    const dict = useDictionary();
    const hasNav = totalPages > 1;
    const hasPerPage = (pageSizeOptions?.length ?? 0) > 0 && onPageSizeChange != null;

    if (!hasNav && !hasPerPage) return null;

    const { btn: btnSz, sel: selSz } = SZ[size] ?? SZ.md;
    const radius = variant === "rounded" ? "rounded-full" : "rounded-control";
    const shared = `border font-aumovio-bold shrink-0 ${TRANSITION_COLORS} ${radius}`;
    const pages = hasNav ? getPages(page, totalPages, siblingCount) : [];

    const btn = (label: string | number, target: number, disabled: boolean, icon: ReactNode) => (
        <button
            key={String(label)}
            onClick={() => !disabled && onChange?.(target)}
            disabled={disabled}
            aria-label={typeof label === "string" && !isEllipsis(label) ? label : undefined}
            aria-current={label === page ? "page" : undefined}
            className={`relative hit-area flex items-center justify-center whitespace-nowrap tabular-nums ${shared} ${btnSz}
                ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}
                ${label === page ? ACTIVE_CLS : isEllipsis(label) ? GHOST_CLS : DEFAULT_CLS}`}
        >
            {icon ?? (isEllipsis(label) ? "..." : typeof label === "number" ? label.toLocaleString() : label)}
        </button>
    );

    return (
        <nav aria-label={dict.sharedControls.pageNavigation} className="flex flex-wrap items-center gap-1 font-aumovio">
            {hasPerPage && pageSizeOptions && onPageSizeChange && (
                <>
                    <PageSizeSelect value={pageSize} options={pageSizeOptions} onChange={onPageSizeChange} selSz={selSz} radius={radius} />
                    {hasNav && <span className="w-px h-4 bg-grey-200 dark:bg-grey-700 mx-1 shrink-0" />}
                </>
            )}
            {hasNav && (
                <>
                    {btn(dict.sharedControls.previousPage, page - 1, page <= 1, <ChevronLeftIcon className="w-4 h-4" />)}
                    {showEnds && pages.map((p) => btn(p, typeof p === "number" ? p : page, isEllipsis(p), null))}
                    {btn(dict.sharedControls.nextPage, page + 1, page >= totalPages, <ChevronRightIcon className="w-4 h-4" />)}
                </>
            )}
        </nav>
    );
}

export default Pagination;
