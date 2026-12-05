import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import GettingStartedPage from "@/features/other/gettingstarted/GettingStarted.page";
import { getGettingStartedText } from "@/features/other/gettingstarted/i18n";
import { getDictionary } from "@/i18n/dictionaries";
import { formatText } from "@/i18n/format";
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
        const text = getGettingStartedText("en");
        expect(text.hero.summary).toBe("A production-grade full-stack starter with **Next.js App Router + React 19 + TypeScript + Tailwind v4** on the frontend (static export served by IIS) and **Bun + Express 5 + TypeScript + OracleDB** on the backend — complete with JWT auth, RBAC, audit logging, an observability dashboard, admin management, and version history.");
        expect(JSON.stringify(text)).not.toMatch(/Vite|VITE_/);

        const { container } = renderWithProviders(<GettingStartedPage lang="en" />, { withVersion: false });
        expect(screen.getByRole("heading", { level: 1, name: "Set up the CATHERINE Template" })).toBeInTheDocument();
        expect(container.querySelector("header strong")).toHaveTextContent("Next.js App Router + React 19 + TypeScript + Tailwind v4");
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
        expect([...container.querySelectorAll("#overview, #prerequisites, #quick-start, #backend-setup, #secrets, #database, #frontend-setup, #running, #demo-accounts, #features, #troubleshooting")].map((element) => element.id)).toEqual(["overview", "prerequisites", "quick-start", "backend-setup", "secrets", "database", "frontend-setup", "running", "demo-accounts", "features", "troubleshooting"]);
    });

    it.each(["it", "es", "fr", "de"] as const)("renders translated %s copy with the English structure, identifiers and code samples intact", (locale) => {
        const english = getGettingStartedText("en");
        const text = getGettingStartedText(locale);
        expect(keyShape(text)).toEqual(keyShape(english));
        expect(text.hero.summary).not.toBe(english.hero.summary);
        expect(text.sections).not.toEqual(english.sections);

        const structure = (lang: "en" | typeof locale) => {
            const { container, unmount } = renderWithProviders(<GettingStartedPage lang={lang} />, { locale: lang, withVersion: false });
            const result = {
                code: [...container.querySelectorAll("pre code")].map((block) => block.textContent),
                sectionIds: [...container.querySelectorAll("section[id]")].map((section) => section.id),
                links: [...container.querySelectorAll("a[href]")].map((link) => link.getAttribute("href")!.replace(new RegExp(`^/${lang}/`), "/")),
            };
            unmount();
            return result;
        };
        const source = structure("en");
        expect(source.code.length).toBeGreaterThan(0);
        expect(source.sectionIds.length).toBeGreaterThan(0);
        expect(structure(locale)).toEqual(source);

        const dict = getDictionary(locale);
        renderWithProviders(<GettingStartedPage lang={locale} />, { locale, withVersion: false });
        expect(screen.getByRole("heading", { level: 1, name: formatText(text.hero.title, { product: "CATHERINE" }) })).toBeInTheDocument();
        expect(screen.getByRole("heading", { level: 2, name: text.quickStart.title })).toBeInTheDocument();
        expect(screen.getByRole("navigation", { name: dict.docs.onThisPage })).toBeInTheDocument();
        expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toContain(`/${locale}/about/database-connection/`);
    });

    it("keeps the locale registry server-only and warns that German copy needs review", () => {
        const index = readFileSync(path.join(ROOT, "src/features/other/gettingstarted/i18n/index.ts"), "utf8");
        const german = readFileSync(path.join(ROOT, "src/features/other/gettingstarted/i18n/de.ts"), "utf8");
        expect(index.trimStart().startsWith('import "server-only";')).toBe(true);
        expect(german.trimStart().startsWith("/** ⚠ Machine-drafted German — needs native review before release. */")).toBe(true);
    });
});
