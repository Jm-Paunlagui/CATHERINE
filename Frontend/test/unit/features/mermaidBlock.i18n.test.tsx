import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    isDark: false,
    initialize: vi.fn(),
    render: vi.fn(),
}));

vi.mock("@/contexts/theme/useTheme", () => ({
    useTheme: () => ({ isDark: mocks.isDark }),
}));

vi.mock("mermaid", () => ({
    default: {
        initialize: mocks.initialize,
        render: mocks.render,
    },
}));

import MermaidBlock from "@/features/support/devdocs/components/MermaidBlock";
import { getDevDocsText } from "@/features/support/devdocs/i18n";

const copy = getDevDocsText("fr").mermaid;
const source = "flowchart TD\n  A --> B";

describe("MermaidBlock localized UI", () => {
    beforeEach(() => {
        mocks.isDark = false;
        mocks.initialize.mockReset();
        mocks.render.mockReset();
        mocks.render.mockResolvedValue({ svg: "<svg><title>ok</title></svg>" });
    });

    afterEach(() => cleanup());

    it("shows localized pending copy, controls, and initializes Mermaid in strict error-contained mode", async () => {
        const { rerender } = render(<MermaidBlock code={source} copy={copy} />);

        expect(screen.getByText(copy.rendering)).toBeInTheDocument();
        await waitFor(() => expect(screen.getByRole("img", { name: copy.diagram })).toBeInTheDocument());
        expect(screen.getByRole("button", { name: copy.enablePan })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: copy.zoomOut })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: copy.zoomIn })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: copy.resetView })).toBeInTheDocument();
        expect(mocks.initialize).toHaveBeenCalledWith(expect.objectContaining({ securityLevel: "strict", suppressErrorRendering: true, theme: "default" }));

        mocks.isDark = true;
        rerender(<MermaidBlock code={source} copy={copy} />);
        await waitFor(() => expect(mocks.initialize).toHaveBeenLastCalledWith(expect.objectContaining({ theme: "dark", darkMode: true })));
        expect(mocks.render).toHaveBeenCalledTimes(2);
    });

    it("shows localized failure copy and preserves the fenced source instead of leaking the render failure", async () => {
        mocks.render.mockRejectedValueOnce(new Error("invalid mermaid source"));

        render(<MermaidBlock code={source} copy={copy} />);

        expect(await screen.findByText(copy.renderError)).toBeInTheDocument();
        expect(screen.getByText((_text, element) => element?.tagName === "CODE" && element.textContent === source)).toBeInTheDocument();
        expect(mocks.initialize).toHaveBeenCalledWith(expect.objectContaining({ securityLevel: "strict", suppressErrorRendering: true }));
    });
});
