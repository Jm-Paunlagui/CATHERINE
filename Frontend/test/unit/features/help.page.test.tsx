/**
 * B1-HELP — the Help Center server shell renders localized header + footer as plain markup,
 * keeps the load-bearing local <Suspense>, and carries no client directive.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HelpPage from "@/features/support/help/Help.page";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

const PAGE_FILE = path.resolve(__dirname, "../../../src/features/support/help/Help.page.tsx");

describe("Help.page (server shell)", () => {
    it("renders the German header and footer", () => {
        renderWithProviders(<HelpPage lang="de" />, { route: "/about/help", locale: "de" });
        const h1 = screen.getByRole("heading", { level: 1 });
        expect(h1.textContent).toBe("Hilfecenter");
        expect(h1.querySelector("span")?.textContent).toBe("center");
        expect(screen.getByText("Finden Sie Antworten auf häufige Fragen zu CATHERINE")).toBeInTheDocument();
        expect(screen.getByText("Sie finden nicht, wonach Sie suchen?")).toBeInTheDocument();
    });

    it("renders the English header and footer", () => {
        renderWithProviders(<HelpPage lang="en-US" />, { route: "/about/help" });
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Help Center");
        expect(screen.getByText("Find answers to common questions about CATHERINE")).toBeInTheDocument();
        expect(screen.getByText("Can't find what you're looking for?")).toBeInTheDocument();
    });

    it("static: has a local <Suspense> and no client directive", () => {
        const src = readFileSync(PAGE_FILE, "utf8");
        expect(src).toContain("<Suspense");
        expect(src).not.toMatch(/^\s*["']use client["']/m);
    });
});
