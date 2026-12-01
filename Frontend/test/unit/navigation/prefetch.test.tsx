/** Verify the locale-aware wrapper delegates prefetch to next/link. */
import { fireEvent, render, screen } from "@testing-library/react";
import type { MouseEventHandler, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }));

vi.mock("next/navigation", () => ({
    useRouter: () => mockRouter,
    usePathname: () => "/de/dashboard/",
    useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/link", async () => {
    const React = await import("react");
    return {
        default: function MockNextLink({
            href,
            prefetch,
            replace,
            scroll,
            onClick,
            children,
        }: {
            href: string;
            prefetch?: boolean | null;
            replace?: boolean;
            scroll?: boolean;
            onClick?: MouseEventHandler<HTMLAnchorElement>;
            children?: ReactNode;
        }) {
            return React.createElement(
                "a",
                {
                    href,
                    onClick,
                    "data-prefetch": prefetch === undefined ? "default" : String(prefetch),
                    "data-replace": String(replace ?? false),
                    "data-scroll": scroll === undefined ? "default" : String(scroll),
                },
                children,
            );
        },
    };
});

import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { Link, NextNavigationProvider } from "@/lib/navigation";
import { readNavigationState } from "@/lib/navigation/state";

function harness(ui: ReactNode) {
    return render(
        <LocaleProvider locale="de" dict={getDictionary("de")}>
            <NextNavigationProvider>{ui}</NextNavigationProvider>
        </LocaleProvider>,
    );
}

describe("Link native prefetch delegation", () => {
    it("uses next/link's default prefetch policy and locale-prefixes the route", () => {
        harness(<Link to="/dashboard">Go</Link>);
        const link = screen.getByRole("link", { name: "Go" });
        expect(link).toHaveAttribute("href", "/de/dashboard/");
        expect(link).toHaveAttribute("data-prefetch", "default");
    });

    it("forwards Next.js prefetch, replace, and scroll options", () => {
        harness(
            <Link to="/dashboard" prefetch={false} replace scroll={false}>
                Go
            </Link>,
        );
        const link = screen.getByRole("link", { name: "Go" });
        expect(link).toHaveAttribute("data-prefetch", "false");
        expect(link).toHaveAttribute("data-replace", "true");
        expect(link).toHaveAttribute("data-scroll", "false");
    });

    it("records one-shot navigation state before Next handles an internal click", () => {
        const state = { from: "test" };
        harness(<Link to="/dashboard" state={state}>Go</Link>);
        fireEvent.click(screen.getByRole("link", { name: "Go" }));
        expect(readNavigationState("/dashboard")).toEqual(state);
    });
});
