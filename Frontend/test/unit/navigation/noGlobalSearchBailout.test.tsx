/**
 * A1/D1 — the provider must not read search params (no global CSR bailout).
 * Next's `useSearchParams` CSR-bails the nearest <Suspense> during static prerender, so only the
 * `@/lib/navigation` `useSearchParams()` hook may call it; NextNavigationProvider + useLocation must not.
 */
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const nextSearchParams = vi.fn(() => new URLSearchParams("a=1"));

vi.mock("next/navigation", () => ({
    usePathname: () => "/de/about/help/",
    useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
    useSearchParams: () => nextSearchParams(),
}));

import { LocaleProvider } from "@/i18n/LocaleProvider";
import { getDictionary } from "@/i18n/dictionaries";
import { MemoryNavigationProvider, NextNavigationProvider, useLocation, useSearchParams } from "@/lib/navigation";
import type { ReactNode } from "react";

function Loc() {
    const { pathname, readSearch } = useLocation();
    return <output data-testid="loc">{`${pathname}|${readSearch()}`}</output>;
}

function Reactive() {
    const [params] = useSearchParams();
    return <output data-testid="reactive">{params.toString()}</output>;
}

const withLocale = (ui: ReactNode) => (
    <LocaleProvider locale="de" dict={getDictionary("de")}>
        {ui}
    </LocaleProvider>
);

beforeEach(() => {
    nextSearchParams.mockClear();
    window.history.replaceState(null, "", "/de/about/help/?a=1");
});

afterEach(() => {
    window.history.replaceState(null, "", "/");
});

describe("NextNavigationProvider", () => {
    it("never calls next/navigation useSearchParams for provider + useLocation", () => {
        render(
            withLocale(
                <NextNavigationProvider>
                    <Loc />
                </NextNavigationProvider>,
            ),
        );
        expect(nextSearchParams).not.toHaveBeenCalled();
        expect(screen.getByTestId("loc").textContent).toBe("/about/help|?a=1");
    });

    it("readSearch() returns an empty string without a query", () => {
        window.history.replaceState(null, "", "/de/about/help/");
        render(
            withLocale(
                <NextNavigationProvider>
                    <Loc />
                </NextNavigationProvider>,
            ),
        );
        expect(screen.getByTestId("loc").textContent).toBe("/about/help|");
    });

    it("only the reactive useSearchParams() hook reaches next/navigation", () => {
        render(
            withLocale(
                <NextNavigationProvider>
                    <Reactive />
                </NextNavigationProvider>,
            ),
        );
        expect(nextSearchParams).toHaveBeenCalled();
        expect(screen.getByTestId("reactive").textContent).toBe("a=1");
    });
});

describe("MemoryNavigationProvider", () => {
    it("serves the reactive query and readSearch() from the memory entry", () => {
        render(
            withLocale(
                <MemoryNavigationProvider initialEntries={["/de/about/help/?category=x"]}>
                    <Loc />
                    <Reactive />
                </MemoryNavigationProvider>,
            ),
        );
        expect(screen.getByTestId("loc").textContent).toBe("/about/help|?category=x");
        expect(screen.getByTestId("reactive").textContent).toBe("category=x");
    });
});
