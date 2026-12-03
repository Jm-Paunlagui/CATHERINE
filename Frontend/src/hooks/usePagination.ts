/**
 * usePagination.ts — Client-side pagination state.
 *
 * Usage:
 *   const { page, pageSize, totalPages, paginatedItems,
 *           goNext, goPrev, goToPage, setPageSize,
 *           isFirstPage, isLastPage, startIndex, endIndex } =
 *       usePagination({ items: users, defaultPageSize: 25 });
 */

import { useCallback, useMemo, useState } from "react";

/** Options for {@link usePagination}. */
export interface UsePaginationOptions<T> {
    items?: readonly T[];
    defaultPage?: number;
    defaultPageSize?: number;
}

/** Return value of {@link usePagination}. */
export interface UsePaginationResult<T> {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    paginatedItems: T[];
    goToPage: (n: number) => void;
    goNext: () => void;
    goPrev: () => void;
    setPageSize: (size: number) => void;
    isFirstPage: boolean;
    isLastPage: boolean;
    startIndex: number;
    endIndex: number;
}

export function usePagination<T = unknown>({ items = [], defaultPage = 1, defaultPageSize = 25 }: UsePaginationOptions<T> = {}): UsePaginationResult<T> {
    const [page, setPage] = useState(defaultPage);
    const [pageSize, setPageSizeState] = useState(defaultPageSize);

    const totalItems = items.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(page, totalPages);

    const paginatedItems = useMemo(() => {
        const start = (safePage - 1) * pageSize;
        return items.slice(start, start + pageSize);
    }, [items, safePage, pageSize]);

    const goToPage = useCallback((n: number) => setPage(Math.min(Math.max(1, n), totalPages)), [totalPages]);

    const goNext = useCallback(() => goToPage(safePage + 1), [goToPage, safePage]);
    const goPrev = useCallback(() => goToPage(safePage - 1), [goToPage, safePage]);

    const setPageSize = useCallback((size: number) => {
        setPageSizeState(size);
        setPage(1);
    }, []);

    return {
        page: safePage,
        pageSize,
        totalItems,
        totalPages,
        paginatedItems,
        goToPage,
        goNext,
        goPrev,
        setPageSize,
        isFirstPage: safePage === 1,
        isLastPage: safePage === totalPages,
        startIndex: totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1,
        endIndex: Math.min(safePage * pageSize, totalItems),
    };
}

export default usePagination;
