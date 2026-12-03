import { readFileSync } from "node:fs";
import path from "node:path";

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ChangelogPage from "@/features/support/changelog/Changelog.page";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

const PAGE_FILE = path.resolve(__dirname, "../../../src/features/support/changelog/Changelog.page.tsx");

describe("Changelog.page (server shell)", () => {
    it("renders the German heading without signed-out access to admin controls", async () => {
        renderWithProviders(<ChangelogPage lang="de" />, {
            route: "/about/changelog",
            locale: "de",
            withVersion: false,
        });

        const heading = await screen.findByRole("heading", { level: 1 });
        expect(heading.textContent).toBe("Versionsverlauf");
        expect(screen.queryByRole("button", { name: "Neuer Eintrag" })).not.toBeInTheDocument();
        expect(screen.queryByText("Release-Steuerung")).not.toBeInTheDocument();
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("static: has a local Suspense boundary and no client directive", () => {
        const source = readFileSync(PAGE_FILE, "utf8");
        expect(source).toContain("<Suspense");
        expect(source).not.toMatch(/^\s*["']use client["']/m);
    });
});
