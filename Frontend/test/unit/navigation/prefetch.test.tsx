/**
 * Link / NavLink intent-based prefetch through the navigation adapter.
 * Intent only (pointer enter, focus, touch start); never on render.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { Link, MemoryNavigationProvider, NavLink, useLocation, useUrlLocale } from "@/lib/navigation";

function Where() {
    return <output data-testid="where">{useLocation().pathname}</output>;
}

function Locale() {
    return <output data-testid="locale">{String(useUrlLocale())}</output>;
}

function harness(ui: ReactNode, { onPrefetch, entries = ["/de/home/"] }: { onPrefetch?: (href: string) => void; entries?: string[] } = {}) {
    return render(
        <LocaleProvider locale="de" dict={getDictionary("de")}>
            <MemoryNavigationProvider initialEntries={entries} onPrefetch={onPrefetch}>
                {ui}
                <Where />
                <Locale />
            </MemoryNavigationProvider>
        </LocaleProvider>,
    );
}

describe("Link prefetch", () => {
    it("prefetches the localized href once on hover", async () => {
        const spy = vi.fn();
        harness(<Link to="/dashboard">Go</Link>, { onPrefetch: spy });
        await userEvent.hover(screen.getByRole("link", { name: "Go" }));
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy).toHaveBeenCalledWith("/de/dashboard/");
    });

    it("prefetches on focus", () => {
        const spy = vi.fn();
        harness(<Link to="/dashboard">Go</Link>, { onPrefetch: spy });
        fireEvent.focus(screen.getByRole("link", { name: "Go" }));
        expect(spy).toHaveBeenCalledWith("/de/dashboard/");
    });

    it("prefetches on touch start", () => {
        const spy = vi.fn();
        harness(<Link to="/dashboard">Go</Link>, { onPrefetch: spy });
        fireEvent.touchStart(screen.getByRole("link", { name: "Go" }));
        expect(spy).toHaveBeenCalledWith("/de/dashboard/");
    });

    it("does nothing with prefetch={false}", async () => {
        const spy = vi.fn();
        harness(
            <Link to="/dashboard" prefetch={false}>
                Go
            </Link>,
            { onPrefetch: spy },
        );
        await userEvent.hover(screen.getByRole("link", { name: "Go" }));
        expect(spy).not.toHaveBeenCalled();
    });

    it("skips external URLs", async () => {
        const spy = vi.fn();
        harness(<Link to="https://example.com">Out</Link>, { onPrefetch: spy });
        await userEvent.hover(screen.getByRole("link", { name: "Out" }));
        expect(spy).not.toHaveBeenCalled();
    });

    it("skips target=_blank", async () => {
        const spy = vi.fn();
        harness(
            <Link to="/dashboard" target="_blank">
                Tab
            </Link>,
            { onPrefetch: spy },
        );
        await userEvent.hover(screen.getByRole("link", { name: "Tab" }));
        expect(spy).not.toHaveBeenCalled();
    });

    it("keeps the query string on the localized href", async () => {
        const spy = vi.fn();
        harness(<Link to="/x?y=1">Q</Link>, { onPrefetch: spy });
        await userEvent.hover(screen.getByRole("link", { name: "Q" }));
        expect(spy).toHaveBeenCalledWith("/de/x/?y=1");
    });

    it("still calls caller onPointerEnter and onFocus", async () => {
        const spy = vi.fn();
        const enter = vi.fn();
        const focus = vi.fn();
        harness(
            <Link to="/dashboard" onPointerEnter={enter} onFocus={focus}>
                Go
            </Link>,
            { onPrefetch: spy },
        );
        const a = screen.getByRole("link", { name: "Go" });
        await userEvent.hover(a);
        fireEvent.focus(a);
        expect(enter).toHaveBeenCalled();
        expect(focus).toHaveBeenCalled();
        expect(spy).toHaveBeenCalled();
    });

    it("does not prefetch anything on render (no viewport prefetch)", () => {
        const spy = vi.fn();
        harness(
            <>
                {Array.from({ length: 50 }, (_, i) => (
                    <Link key={i} to={`/p${i}`}>
                        {`L${i}`}
                    </Link>
                ))}
            </>,
            { onPrefetch: spy },
        );
        expect(spy).not.toHaveBeenCalled();
    });

    it("tolerates an adapter without prefetch and still navigates", async () => {
        harness(<Link to="/dashboard">Go</Link>);
        const a = screen.getByRole("link", { name: "Go" });
        await userEvent.hover(a);
        await userEvent.click(a);
        expect(screen.getByTestId("where").textContent).toBe("/dashboard");
    });

    it("tolerates a throwing prefetch and still navigates", async () => {
        const boom = vi.fn(() => {
            throw new Error("boom");
        });
        harness(<Link to="/dashboard">Go</Link>, { onPrefetch: boom });
        const a = screen.getByRole("link", { name: "Go" });
        await userEvent.hover(a);
        expect(boom).toHaveBeenCalled();
        await userEvent.click(a);
        expect(screen.getByTestId("where").textContent).toBe("/dashboard");
    });
});

describe("NavLink prefetch", () => {
    it("prefetches on hover", async () => {
        const spy = vi.fn();
        harness(<NavLink to="/dashboard">Nav</NavLink>, { onPrefetch: spy });
        await userEvent.hover(screen.getByRole("link", { name: "Nav" }));
        expect(spy).toHaveBeenCalledWith("/de/dashboard/");
    });

    it("respects prefetch={false}", async () => {
        const spy = vi.fn();
        harness(
            <NavLink to="/dashboard" prefetch={false}>
                Nav
            </NavLink>,
            { onPrefetch: spy },
        );
        await userEvent.hover(screen.getByRole("link", { name: "Nav" }));
        expect(spy).not.toHaveBeenCalled();
    });
});

describe("useUrlLocale", () => {
    it("reads the locale segment of the URL", () => {
        harness(null, { entries: ["/de/x/"] });
        expect(screen.getByTestId("locale").textContent).toBe("de");
    });

    it("is null when the URL has no locale segment", () => {
        harness(null, { entries: ["/x/"] });
        expect(screen.getByTestId("locale").textContent).toBe("null");
    });
});
