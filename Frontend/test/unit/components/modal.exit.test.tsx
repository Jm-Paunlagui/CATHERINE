/**
 * Modal exit — closing keeps the dialog mounted (inert, not aria-hidden) while it plays the exit
 * animation, then removes it. Behaviour keyed on `open` (scroll lock, Escape) releases immediately.
 */
import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Modal } from "@/components/ui/Modal";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

const tree = (open: boolean, onClose: () => void = () => {}) => (
    <Modal open={open} onClose={onClose} title="T">
        <p>Body</p>
    </Modal>
);

describe("Modal exit", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("stays mounted, inert and not aria-hidden during the exit, then unmounts", () => {
        const { rerender } = renderWithProviders(tree(true));
        rerender(tree(false));
        const dialog = screen.getByRole("dialog", { hidden: true });
        expect(dialog).toHaveAttribute("inert");
        expect(dialog).toHaveAttribute("data-state", "closed");
        expect(dialog).not.toHaveAttribute("aria-hidden");
        expect(dialog.firstElementChild).toHaveClass("animate-dialog-out");
        act(() => void vi.advanceTimersByTime(300));
        expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument();
    });

    it("unmounts on the panel's own animationend", () => {
        const { rerender } = renderWithProviders(tree(true));
        rerender(tree(false));
        const panel = screen.getByRole("dialog", { hidden: true }).firstElementChild as HTMLElement;
        fireEvent.animationEnd(panel);
        expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument();
    });

    it("releases scroll lock and Escape as soon as `open` turns false", () => {
        const onClose = vi.fn();
        const { rerender } = renderWithProviders(tree(true, onClose));
        expect(document.body.style.overflow).toBe("hidden");
        rerender(tree(false, onClose));
        expect(document.body.style.overflow).toBe("");
        fireEvent.keyDown(document, { key: "Escape" });
        expect(onClose).not.toHaveBeenCalled();
    });

    it("ignores a backdrop click while exiting", () => {
        const onClose = vi.fn();
        const { rerender } = renderWithProviders(tree(true, onClose));
        rerender(tree(false, onClose));
        fireEvent.click(screen.getByRole("dialog", { hidden: true }));
        expect(onClose).not.toHaveBeenCalled();
    });
});
