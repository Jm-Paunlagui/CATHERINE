/**
 * Reliability — back() must not re-serve one-shot navigation state (CWE-200),
 * while StrictMode double-render still sees the state on its own navigation.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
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
            <button onClick={() => navigate(-1)}>back</button>
        </>
    );
}

const mount = (strict = false) => {
    const tree = (
        <MemoryNavigationProvider initialEntries={["/en-US/home/"]}>
            <Probe />
        </MemoryNavigationProvider>
    );
    return render(strict ? <StrictMode>{tree}</StrictMode> : tree);
};
const s = () => screen.getByTestId("s").textContent;

describe("navigation state vs back()", () => {
    it("back() after a stateful navigation shows null state", () => {
        mount();
        fireEvent.click(screen.getByText("deny"));
        expect(s()).toBe('/unauthorized|{"_serverError":{"message":"denied"}}');
        fireEvent.click(screen.getByText("back"));
        expect(s()).toBe("/home|null");
    });

    it("state is not resurrected by navigating back onto the same destination later", () => {
        mount();
        fireEvent.click(screen.getByText("deny"));
        fireEvent.click(screen.getByText("home"));
        fireEvent.click(screen.getByText("back"));
        // Back to /unauthorized entry: state was consumed by the later navigations.
        expect(s()).toBe("/unauthorized|null");
    });

    it("StrictMode double render still sees state for its own navigation", () => {
        mount(true);
        act(() => {
            fireEvent.click(screen.getByText("deny"));
        });
        expect(s()).toBe('/unauthorized|{"_serverError":{"message":"denied"}}');
        // Repeated reads (re-render) are stable: reading never clears.
        expect(s()).toBe('/unauthorized|{"_serverError":{"message":"denied"}}');
        fireEvent.click(screen.getByText("back"));
        expect(s()).toBe("/home|null");
    });
});
