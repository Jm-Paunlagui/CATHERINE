/**
 * markdownDocCodeNode.test.tsx — MarkdownDoc's `code` override never forwards
 * react-markdown's `node` (the hast AST object) onto the DOM.
 *
 * react-markdown passes `node` to every custom component. Spreading the props
 * straight onto `<code>` puts `node="[object Object]"` on the element and makes
 * React warn about a non-DOM attribute. The override destructures it away; this
 * pins that for both inline code and fenced blocks.
 */
import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi, type MockInstance } from "vitest";

import MarkdownDoc from "@/features/support/devdocs/components/MarkdownDoc";
import devDocsEnglish from "@/features/support/devdocs/i18n/en-US";

const MARKDOWN = ["# Title", "", "Inline `const x = 1` code.", "", "```ts", "const y: number = 2;", "```", "", "```", "plain block", "```"].join("\n");
const mermaidCopy = devDocsEnglish.mermaid;

let errorSpy: MockInstance<(...args: unknown[]) => void> | undefined;
afterEach(() => {
    errorSpy?.mockRestore();
    errorSpy = undefined;
});

describe("MarkdownDoc — <code> carries no `node` attribute", () => {
    it("renders inline and fenced code (precondition)", () => {
        const { container } = render(<MarkdownDoc markdown={MARKDOWN} mermaidCopy={mermaidCopy} />);
        expect(container.querySelectorAll("code").length).toBeGreaterThanOrEqual(3);
    });

    it("no rendered <code> has a `node` attribute", () => {
        const { container } = render(<MarkdownDoc markdown={MARKDOWN} mermaidCopy={mermaidCopy} />);
        const codes = [...container.querySelectorAll("code")];
        expect(codes.length).toBeGreaterThanOrEqual(3);
        for (const code of codes) {
            expect(code.hasAttribute("node")).toBe(false);
        }
        expect(container.innerHTML).not.toContain("[object Object]");
    });

    it("keeps the language class on fenced code (the override still forwards className)", () => {
        const { container } = render(<MarkdownDoc markdown={MARKDOWN} mermaidCopy={mermaidCopy} />);
        const fenced = container.querySelector("pre code");
        expect(fenced?.className ?? "").toMatch(/language-ts/);
    });

    it("React reports no unknown `node` prop on a DOM element", () => {
        errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
        render(<MarkdownDoc markdown={MARKDOWN} mermaidCopy={mermaidCopy} />);
        const nodeWarnings = errorSpy.mock.calls.map((args) => args.map(String).join(" ")).filter((msg) => /\bnode\b/.test(msg) && /attribute|prop/i.test(msg));
        expect(nodeWarnings).toEqual([]);
    });
});

describe("MarkdownDoc — link hrefs", () => {
    it.each([
        ["same-page anchor", "#setup", "#setup"],
        ["same-origin path", "/en/about/help/", "/en/about/help/"],
        ["https", "https://example.com/doc", "https://example.com/doc"],
        ["protocol-relative", "//evil.example/x", "#"],
        ["backslash (percent-encoded by the parser, stays same-origin)", "/\\evil.example/x", "/%5Cevil.example/x"],
        ["javascript scheme", "javascript:alert(1)", "#"],
        ["relative file", "./other.md", "#"],
    ])("%s", (_label, href, expected) => {
        const { container } = render(<MarkdownDoc markdown={`[link](<${href}>)`} mermaidCopy={mermaidCopy} />);
        expect(container.querySelector("a")?.getAttribute("href")).toBe(expected);
    });
});
