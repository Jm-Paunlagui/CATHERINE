/**
 * @/lib/navigation — locale-aware routing shim over the navigation adapter.
 * Reads are locale-free; writes add the active locale.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, expectTypeOf, it } from "vitest";

import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { Link, MemoryNavigationProvider, Navigate, NavLink, useInRouterContext, useLocation, useNavigate, useSearchParams, type AppPath, type MemoryEntry } from "@/lib/navigation";

function Where() {
    const { pathname, state } = useLocation();
    const qs = useSearchParams()[0].toString();
    const search = qs ? `?${qs}` : "";
    return <output data-testid="where">{`${pathname}${search}|${JSON.stringify(state)}`}</output>;
}

function wrap(ui: ReactNode, { locale = "de", entries = ["/de/home/"] }: { locale?: Locale; entries?: MemoryEntry[] } = {}) {
    return render(
        <LocaleProvider locale={locale} dict={getDictionary(locale)}>
            <MemoryNavigationProvider initialEntries={entries}>
                {ui}
                <Where />
            </MemoryNavigationProvider>
        </LocaleProvider>,
    );
}

const where = () => screen.getByTestId("where").textContent;

describe("typed app routes", () => {
    it("accepts generated locale-free paths and rejects unknown paths", () => {
        expectTypeOf<"/system/data-integrity">().toExtend<AppPath>();
        expectTypeOf<"/about/help?section=setup">().toExtend<AppPath>();
        expectTypeOf<"/not-a-real-route">().not.toExtend<AppPath>();
    });
});

describe("useLocation", () => {
    it("strips the locale and the trailing slash", () => {
        wrap(null, { entries: ["/de/system/data-purge/?page=3"] });
        expect(where()).toBe("/system/data-purge?page=3|null");
    });

    it("carries entry state like react-router", () => {
        wrap(null, { entries: [{ pathname: "/de/unauthorized/", state: { _serverError: { message: "x" } } }] });
        expect(where()).toBe('/unauthorized|{"_serverError":{"message":"x"}}');
    });
});

describe("Link / NavLink", () => {
    it("Link renders a locale-prefixed href and navigates client-side on a plain click", () => {
        wrap(<Link to="/system/data-integrity">Go</Link>);
        const a = screen.getByRole("link", { name: "Go" });
        expect(a).toHaveAttribute("href", "/de/system/data-integrity/");
        fireEvent.click(a);
        expect(where()).toBe("/system/data-integrity|null");
    });

    it("modifier and middle clicks keep native behaviour (new tab), no client navigation", () => {
        wrap(<Link to="/system/data-integrity">Go</Link>);
        const a = screen.getByRole("link", { name: "Go" });
        fireEvent.click(a, { metaKey: true });
        fireEvent.click(a, { ctrlKey: true });
        fireEvent.click(a, { button: 1 });
        expect(where()).toBe("/home|null");
    });

    it("external hrefs are not intercepted or prefixed", () => {
        wrap(<Link to="https://example.com/x">Ext</Link>);
        expect(screen.getByRole("link", { name: "Ext" })).toHaveAttribute("href", "https://example.com/x");
    });

    it("NavLink marks the active route (prefix match unless `end`) with aria-current", () => {
        wrap(
            <>
                <NavLink to="/about/help" className={({ isActive }) => (isActive ? "on" : "off")}>
                    Sys
                </NavLink>
                <NavLink to="/about/help" end>
                    SysExact
                </NavLink>
                <NavLink to="/home">Home</NavLink>
            </>,
            { entries: ["/de/about/help/nested/"] },
        );
        expect(screen.getByRole("link", { name: "Sys" })).toHaveClass("on");
        expect(screen.getByRole("link", { name: "Sys" })).toHaveAttribute("aria-current", "page");
        expect(screen.getByRole("link", { name: "SysExact" })).not.toHaveAttribute("aria-current");
        expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
    });
});

describe("useNavigate / Navigate / useSearchParams", () => {
    function Nav() {
        const navigate = useNavigate();
        const [params, setParams] = useSearchParams();
        return (
            <>
                <button onClick={() => navigate("/about/help", { state: { from: "x" } })}>push</button>
                <button onClick={() => navigate(-1)}>back</button>
                <button onClick={() => setParams((p) => (p.set("q", "a b"), p), { replace: true })}>q</button>
                <span data-testid="q">{params.get("q") ?? ""}</span>
            </>
        );
    }

    it("navigate pushes the localised path with one-shot state; navigate(-1) goes back", () => {
        wrap(<Nav />);
        fireEvent.click(screen.getByText("push"));
        expect(where()).toBe('/about/help|{"from":"x"}');
        fireEvent.click(screen.getByText("back"));
        expect(where()).toBe("/home|null");
    });

    it("setSearchParams keeps the locale and path, encodes values", () => {
        wrap(<Nav />, { entries: ["/de/about/help/"] });
        fireEvent.click(screen.getByText("q"));
        expect(where()).toBe("/about/help?q=a+b|null");
        expect(screen.getByTestId("q")).toHaveTextContent("a b");
    });

    it("<Navigate> redirects after commit", async () => {
        wrap(<Navigate to="/home" replace />, { entries: ["/de/"] });
        await act(async () => {});
        expect(where()).toBe("/home|null");
    });

    it("useInRouterContext reflects whether a provider is mounted", () => {
        function Probe() {
            return <span data-testid="in">{String(useInRouterContext())}</span>;
        }
        const { unmount } = render(<Probe />);
        expect(screen.getByTestId("in")).toHaveTextContent("false");
        unmount();
        wrap(<Probe />);
        expect(screen.getByTestId("in")).toHaveTextContent("true");
    });
});
