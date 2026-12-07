/**
 * modal.extra.test.jsx — Modal branches not exercised by modal.test.jsx:
 * the backdrop blur (overlay-owned, #root is never touched) and `bodyClassName` forwarding.
 */
import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";

import { Modal } from "@/components/ui/Modal";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

describe("Modal — backdrop blur", () => {
    it("blurs through the overlay's own backdrop filter and never touches #root", () => {
        const root = document.createElement("div");
        root.id = "root";
        document.body.appendChild(root);
        const { rerender } = renderWithProviders(
            <Modal open onClose={() => {}} title="T">
                <p>Body</p>
            </Modal>,
        );
        expect(screen.getByRole("dialog")).toHaveClass("backdrop-blur-sm");
        expect(root.classList.contains("blur-sm")).toBe(false);

        rerender(
            <Modal open={false} onClose={() => {}} title="T">
                <p>Body</p>
            </Modal>,
        );
        expect(root.classList.contains("blur-sm")).toBe(false);

        root.remove();
    });

    it("renders without any #root element", () => {
        expect(document.getElementById("root")).toBeNull();
        renderWithProviders(
            <Modal open onClose={() => {}} title="T">
                <p>Body</p>
            </Modal>,
        );
        expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
});

describe("Modal — bodyClassName forwarding", () => {
    it("appends the caller's custom class onto the scrollable body wrapper", () => {
        renderWithProviders(
            <Modal open onClose={() => {}} title="T" bodyClassName="my-custom-body-marker">
                <p>Body</p>
            </Modal>,
        );
        expect(screen.getByText("Body").parentElement).toHaveClass("my-custom-body-marker");
    });
});

describe("Modal — body and header variants", () => {
    it("default body keeps the exact base classes", () => {
        renderWithProviders(
            <Modal open onClose={() => {}} title="T">
                <p>Body</p>
            </Modal>,
        );
        const body = screen.getByText("Body").parentElement;
        expect(body).toHaveClass("px-6", "py-5", "overflow-y-auto", "max-h-[70vh]", "hide-scrollbar");
    });

    it('bodyVariant="flush" drops the base classes and still appends bodyClassName', () => {
        renderWithProviders(
            <Modal open onClose={() => {}} title="T" bodyVariant="flush" bodyClassName="my-flush-marker">
                <p>Body</p>
            </Modal>,
        );
        const body = screen.getByText("Body").parentElement;
        expect(body).toHaveClass("my-flush-marker");
        expect(body).not.toHaveClass("px-6");
        expect(body).not.toHaveClass("max-h-[70vh]");
        expect(body).not.toHaveClass("hide-scrollbar");
    });

    it('headerVariant="section" renders titleIcon and headerAside outside the accessible name', () => {
        renderWithProviders(
            <Modal open onClose={() => {}} title="Section title" headerVariant="section" titleIcon={<i data-testid="ico" />} headerAside={<span>3 active</span>}>
                <p>Body</p>
            </Modal>,
        );
        expect(screen.getByRole("dialog", { name: "Section title" })).toBeInTheDocument();
        expect(screen.getByTestId("ico")).toBeInTheDocument();
        expect(screen.getByText("3 active")).toBeInTheDocument();
        expect(screen.getByRole("heading", { level: 2 })).toHaveClass("text-[13px]");
    });
});
