/**
 * Reliability — one-shot navigation state must never leak to a later page.
 * ProtectedRoute hands `_serverError` to the error page; a stale copy would
 * render the previous failure's server message on an unrelated visit.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MemoryNavigationProvider, useLocation, useNavigate } from "@/lib/navigation";

function Probe() {
    const { pathname, state } = useLocation();
    const navigate = useNavigate();
    return (
        <>
            <output data-testid="s">{`${pathname}|${JSON.stringify(state)}`}</output>
            <button onClick={() => navigate("/unauthorized", { state: { _serverError: { message: "denied" } } })}>deny</button>
            <button onClick={() => navigate("/home")}>home</button>
            <button onClick={() => navigate("/unauthorized")}>again</button>
        </>
    );
}

describe("navigation state isolation", () => {
    it("state is visible only on its destination and cleared by the next stateless navigation", () => {
        render(
            <MemoryNavigationProvider initialEntries={["/en-US/home/"]}>
                <Probe />
            </MemoryNavigationProvider>,
        );
        const s = () => screen.getByTestId("s").textContent;
        fireEvent.click(screen.getByText("deny"));
        expect(s()).toBe('/unauthorized|{"_serverError":{"message":"denied"}}');
        fireEvent.click(screen.getByText("home"));
        expect(s()).toBe("/home|null");
        fireEvent.click(screen.getByText("again"));
        expect(s()).toBe("/unauthorized|null");
    });

    it("a fresh provider without entry state does not inherit a previous render's state", () => {
        const first = render(
            <MemoryNavigationProvider initialEntries={[{ pathname: "/en-US/unauthorized/", state: { leaked: true } }]}>
                <Probe />
            </MemoryNavigationProvider>,
        );
        first.unmount();
        render(
            <MemoryNavigationProvider initialEntries={["/en-US/unauthorized/"]}>
                <Probe />
            </MemoryNavigationProvider>,
        );
        expect(screen.getByTestId("s").textContent).toBe("/unauthorized|null");
    });
});
