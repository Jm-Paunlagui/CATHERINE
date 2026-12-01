import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import GettingStartedPage from "@/features/other/gettingstarted/GettingStarted.page";
import { getGettingStartedText } from "@/features/other/gettingstarted/i18n";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

function keyShape(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(keyShape);
    if (value !== null && typeof value === "object") {
        return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, keyShape(child)]));
    }
    return typeof value;
}

describe("Getting Started page locales", () => {
    it("preserves source copy, rich formatting, identifiers and code sample bodies", () => {
        const text = getGettingStartedText("en-US");
        expect(text.hero.summary).toBe(
            "A production-grade full-stack starter with **React 19 + Vite + Tailwind v4** on the frontend and **Node.js + Express 5 + OracleDB** on the backend — complete with JWT auth, RBAC, audit logging, an observability dashboard, admin management, and version history.",
        );

        const { container } = renderWithProviders(<GettingStartedPage lang="en-US" />, { withVersion: false });
        expect(screen.getByRole("heading", { level: 1, name: "Set up the CATHERINE Template" })).toBeInTheDocument();
        expect(container.querySelector("header strong")).toHaveTextContent("React 19 + Vite + Tailwind v4");
        expect(screen.getByRole("heading", { level: 2, name: "Quick Start — Demo Mode" })).toBeInTheDocument();
        expect(screen.getByRole("navigation", { name: "On This Page" })).toBeInTheDocument();

        const blocks = [...container.querySelectorAll("pre code")];
        expect(blocks.map((block) => block.textContent)).toContain(
            `git clone https://github.com/Jm-Paunlagui/CATHERINE.git
cd CATHERINE`,
        );
        expect(blocks.map((block) => block.textContent)).toContain(
            `DB_TYPE=oracle
DB_HOST=localhost
DB_PORT=1521
DB_APP_SERVICE_NAME=XEPDB1
ORACLE_INSTANT_CLIENT=C:\\oracle\\instantclient_23_8

APP_DB_USERNAME=your_schema_user
APP_DB_PASSWORD=your_schema_password

PASSWORD_HASH_MODE=argon2
PORT=2108
HOST=0.0.0.0`,
        );
        expect([...container.querySelectorAll("#overview, #prerequisites, #quick-start, #backend-setup, #secrets, #database, #frontend-setup, #running, #demo-accounts, #features, #troubleshooting")].map((element) => element.id)).toEqual([
            "overview",
            "prerequisites",
            "quick-start",
            "backend-setup",
            "secrets",
            "database",
            "frontend-setup",
            "running",
            "demo-accounts",
            "features",
            "troubleshooting",
        ]);
    });

    it("keeps all locale modules structurally aligned and renders German copy", () => {
        const enUS = getGettingStartedText("en-US");
        const enPH = getGettingStartedText("en-PH");
        const de = getGettingStartedText("de");
        expect(keyShape(enPH)).toEqual(keyShape(enUS));
        expect(keyShape(de)).toEqual(keyShape(enUS));
        expect(enPH).toEqual(enUS);

        renderWithProviders(<GettingStartedPage lang="de" />, { locale: "de", withVersion: false });
        expect(screen.getByRole("heading", { level: 1, name: "Richten Sie das CATHERINE Template ein" })).toBeInTheDocument();
        expect(screen.getByRole("heading", { level: 2, name: "Schnellstart — Demo-Modus" })).toBeInTheDocument();
        expect(screen.getByRole("navigation", { name: "Auf dieser Seite" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /Datenbankverbindung/ })).toHaveAttribute("href", "/de/about/database-connection/");
    });

    it("keeps the locale registry server-only and warns that German copy needs review", () => {
        const index = readFileSync(path.join(ROOT, "src/features/other/gettingstarted/i18n/index.ts"), "utf8");
        const german = readFileSync(path.join(ROOT, "src/features/other/gettingstarted/i18n/de.ts"), "utf8");
        expect(index.trimStart().startsWith('import "server-only";')).toBe(true);
        expect(german.trimStart().startsWith("/** ⚠ Machine-drafted German — needs native review before release. */")).toBe(true);
    });
});
