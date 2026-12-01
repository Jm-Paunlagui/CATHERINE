/**
 * B1-DOCS — the five docs pages are Server Components (`*.page.tsx`): no directive, no ErrorBoundary,
 * and they still render their heading, the "On This Page" rail and (where present) the Tabs island.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";

import CORSSetupPage from "@/features/other/corssetup/CORSSetup.page";
import DatabaseConnectionPage from "@/features/other/databaseconnection/DatabaseConnection.page";
import GettingStartedPage from "@/features/other/gettingstarted/GettingStarted.page";
import MiraOrmPage from "@/features/other/miraorm/MiraOrm.page";
import MoneyPage from "@/features/other/money/Money.page";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(HERE, "../../../src");

interface DocsCase {
    readonly name: string;
    readonly file: string;
    readonly element: () => ReactElement;
    readonly h1: RegExp;
    /** First Tabs label, or null when the page has no Tabs. */
    readonly firstTab: string | null;
}

const CASES: readonly DocsCase[] = [
    { name: "CORSSetup", file: "features/other/corssetup/CORSSetup.page.tsx", element: () => <CORSSetupPage lang="en-US" />, h1: /CORS\s*Setup/, firstTab: null },
    { name: "DatabaseConnection", file: "features/other/databaseconnection/DatabaseConnection.page.tsx", element: () => <DatabaseConnectionPage lang="en-US" />, h1: /Connect\s*CATHERINE\s*to your database/, firstTab: "With Oracle-Mongo-Wrapper" },
    { name: "GettingStarted", file: "features/other/gettingstarted/GettingStarted.page.tsx", element: () => <GettingStartedPage lang="en-US" />, h1: /Set up the\s*CATHERINE\s*Template/, firstTab: "Two terminals" },
    { name: "MiraOrm", file: "features/other/miraorm/MiraOrm.page.tsx", element: () => <MiraOrmPage lang="en-US" />, h1: /Mira\s*ORM/, firstTab: "Window functions" },
    { name: "Money", file: "features/other/money/Money.page.tsx", element: () => <MoneyPage lang="en-US" />, h1: /Money\s*and Currency/, firstTab: null },
];

describe("B1-DOCS docs pages (Server Components)", () => {
    describe.each(CASES)("$name", ({ file, element, h1, firstTab }) => {
        it("renders its h1 and the On This Page rail", () => {
            renderWithProviders(element());
            expect(screen.getByRole("heading", { level: 1, name: h1 })).toBeInTheDocument();
            expect(screen.getByRole("navigation", { name: "On This Page" })).toBeInTheDocument();
        });

        it("renders the Tabs island's first label as a button", () => {
            if (firstTab === null) return;
            renderWithProviders(element());
            expect(screen.getAllByRole("button", { name: firstTab }).length).toBeGreaterThan(0);
        });

        it("has no 'use client' directive, no hooks and no ErrorBoundary", () => {
            const src = fs.readFileSync(path.join(SRC, file), "utf8");
            expect(src).not.toMatch(/^\s*["']use client["']/m);
            expect(src).not.toMatch(/ErrorBoundary/);
            expect(src).not.toMatch(/\buse(State|Effect|Ref|Memo|Callback|Context)\(/);
        });

        it("localises the rail title (de → Auf dieser Seite)", () => {
            renderWithProviders(element(), { locale: "de" });
            expect(screen.getByRole("navigation", { name: "Auf dieser Seite" })).toBeInTheDocument();
        });
    });
});
