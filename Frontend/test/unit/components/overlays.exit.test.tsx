/**
 * overlays.exit.test.tsx — Dropdown, Popover and Select stay mounted (inert, never aria-hidden) while they
 * animate out, then unmount; the Drawer is always mounted and carries data-state + inert instead.
 * Fake timers drive the presence safety timer (POPOVER_EXIT_MS + 50).
 */
import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Select } from "@/components/forms/Select";
import { Drawer } from "@/components/ui/Drawer";
import { Dropdown } from "@/components/ui/Dropdown";
import { Popover } from "@/components/ui/Popover";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

const OPTIONS = [
    { value: "a", label: "Option A" },
    { value: "b", label: "Option B" },
];

const settle = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe("overlay exit", () => {
    beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
    afterEach(() => vi.useRealTimers());

    it("Dropdown: scale-out + inert while exiting, unmounted afterwards", () => {
        renderWithProviders(<Dropdown trigger={<button>menu</button>} items={[{ id: "x", label: "Item X" }]} />);
        fireEvent.click(screen.getByText("menu"));
        const item = screen.getByText("Item X");
        const panel = item.closest("[data-state]") as HTMLElement;
        expect(panel).toHaveAttribute("data-state", "open");
        expect(panel).toHaveClass("animate-scale-in");

        fireEvent.click(item);
        expect(panel).toHaveAttribute("data-state", "closed");
        expect(panel).toHaveAttribute("inert");
        expect(panel).not.toHaveAttribute("aria-hidden");
        expect(panel).toHaveClass("animate-scale-out", "pointer-events-none");
        settle(300);
        expect(screen.queryByText("Item X")).not.toBeInTheDocument();
    });

    it("Dropdown: unmounts on the panel's own animationend", () => {
        renderWithProviders(<Dropdown trigger={<button>menu</button>} items={[{ id: "x", label: "Item X" }]} />);
        fireEvent.click(screen.getByText("menu"));
        const panel = screen.getByText("Item X").closest("[data-state]") as HTMLElement;
        fireEvent.mouseDown(document.body);
        expect(panel).toHaveAttribute("inert");
        fireEvent.animationEnd(panel);
        expect(screen.queryByText("Item X")).not.toBeInTheDocument();
    });

    it("Popover: closing keeps an inert scale-out panel, then unmounts", () => {
        renderWithProviders(<Popover trigger={<button>pop</button>} content="Pop body" title="T" />);
        fireEvent.click(screen.getByText("pop"));
        const panel = screen.getByRole("dialog");
        expect(panel).toHaveClass("animate-scale-in");
        fireEvent.keyDown(document, { key: "Escape" });
        expect(panel).toHaveAttribute("inert");
        expect(panel).not.toHaveAttribute("aria-hidden");
        expect(panel).toHaveClass("animate-scale-out");
        settle(300);
        expect(screen.queryByText("Pop body")).not.toBeInTheDocument();
    });

    it.each([
        ["absolute", false],
        ["fixed (portal)", true],
    ])("Select %s: list stays inert through the exit, then unmounts", (_name, fixed) => {
        renderWithProviders(<Select label="Role" name="role" options={OPTIONS} value="" onChange={() => {}} fixed={fixed} />);
        fireEvent.click(screen.getByLabelText("Role"));
        const list = screen.getByText("Option B").closest("ul[data-state]") as HTMLElement;
        expect(list).toHaveAttribute("data-state", "open");
        fireEvent.click(screen.getByText("Option A"));
        expect(list).toHaveAttribute("data-state", "closed");
        expect(list).toHaveAttribute("inert");
        expect(list).not.toHaveAttribute("aria-hidden");
        expect(list).toHaveClass("animate-scale-out");
        settle(300);
        expect(screen.queryByText("Option B")).not.toBeInTheDocument();
    });

    it("Drawer: data-state follows `open`, inert only while closed, transition-overlay replaces the bounce class", () => {
        const { rerender } = renderWithProviders(
            <Drawer open title="D" onClose={() => {}}>
                body
            </Drawer>,
        );
        const dialog = screen.getByRole("dialog");
        expect(dialog).toHaveAttribute("data-state", "open");
        expect(dialog).not.toHaveAttribute("inert");
        expect(dialog).toHaveClass("transition-overlay");
        expect(dialog).not.toHaveClass("transition-bounce");
        rerender(
            <Drawer open={false} title="D" onClose={() => {}}>
                body
            </Drawer>,
        );
        const closed = screen.getByRole("dialog", { hidden: true });
        expect(closed).toHaveAttribute("data-state", "closed");
        expect(closed).toHaveAttribute("inert");
    });
});
