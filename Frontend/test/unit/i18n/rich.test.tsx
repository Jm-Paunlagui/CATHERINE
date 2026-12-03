import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { rich } from "@/i18n/rich";

describe("rich", () => {
    it("renders bold and inline-code tokens", () => {
        render(<div data-testid="rich">{rich("Use **bold** and `code`.")}</div>);
        const content = screen.getByTestId("rich");

        expect(content.querySelector("strong")).toHaveTextContent("bold");
        expect(content.querySelector("code")).toHaveTextContent("code");
        expect(content).toHaveTextContent("Use bold and code.");
    });

    it("applies the optional code class", () => {
        render(<div data-testid="rich">{rich("Run `bun test`.", { codeClassName: "font-mono" })}</div>);

        expect(screen.getByTestId("rich").querySelector("code")).toHaveClass("font-mono");
    });

    it("keeps markup-like input as escaped text", () => {
        render(<div data-testid="rich">{rich("<img onerror=x>")}</div>);
        const content = screen.getByTestId("rich");

        expect(content.textContent).toBe("<img onerror=x>");
        expect(content.querySelector("img")).toBeNull();
    });

    it("leaves empty and unmatched delimiters as text", () => {
        render(<div data-testid="rich">{rich("**** `unfinished")}</div>);

        expect(screen.getByTestId("rich").textContent).toBe("**** `unfinished");
    });

    it("does not nest formatting tokens", () => {
        render(<div data-testid="rich">{rich("**bold `literal`**")}</div>);
        const content = screen.getByTestId("rich");

        expect(content.querySelector("strong")?.textContent).toBe("bold `literal`");
        expect(content.querySelector("code")).toBeNull();
    });
});
