import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import MoneyPage from "@/features/other/money/Money.page";
import { getMoneyText } from "@/features/other/money/i18n";
import { getDictionary } from "@/i18n/dictionaries";
import { formatText } from "@/i18n/format";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

function keyShape(value: unknown): unknown {
    if (value !== null && typeof value === "object") {
        return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, keyShape(child)]));
    }
    return typeof value;
}

describe("Money page locales", () => {
    it("preserves source copy, rich formatting, section IDs, and representative code samples", () => {
        const text = getMoneyText("en");
        expect(text.hero.summary).toBe("CATHERINE ships a money **capability**, not a money feature. You get exact-decimal arithmetic, a currency registry, money-aware row signing, idempotent routes, live streaming, and money-safe export — but no Wallet and no Finance group. This page is the reference for building your own money domain on top, correctly, on day one.");

        const { container } = renderWithProviders(<MoneyPage lang="en" />, { withVersion: false });
        expect(screen.getByRole("heading", { level: 1, name: "Money and Currency" })).toBeInTheDocument();
        expect(container.querySelector("header strong")).toHaveTextContent("capability");
        expect(screen.getByRole("navigation", { name: "On This Page" })).toBeInTheDocument();
        expect(screen.getByRole("heading", { level: 2, name: "Why Not Number" })).toBeInTheDocument();
        expect(container.querySelectorAll("#overview, #why-not-number, #currency-model, #money-table, #signing, #idempotency, #streaming, #export, #accounting, #next")).toHaveLength(10);

        const code = [...container.querySelectorAll("pre code")].map((block) => block.textContent);
        expect(code).toContain(
            `import { Money } from "../utils/money";

// Construct from a STRING (canonical) or a BigInt — never a JS number.
Money.from("0.1").add(Money.from("0.2")).toStorage();  // "0.3000"  (exact)
Money.from(0.1);                                        // throws — a number is
                                                       // already rounded to a double

// Serialises as a STRING everywhere, never a number.
JSON.stringify({ amount: Money.from("1500.5") });      // {"amount":"1500.5000"}`,
        );
        expect(container.textContent).toContain("0.1 + 0.2 === 0.30000000000000004.");
    });

    it.each(["it", "es", "fr", "de"] as const)("renders translated %s copy with the English structure, identifiers and code samples intact", (locale) => {
        const english = getMoneyText("en");
        const text = getMoneyText(locale);
        expect(keyShape(text)).toEqual(keyShape(english));
        expect(text.hero.summary).not.toBe(english.hero.summary);
        expect(text.sections).not.toEqual(english.sections);

        const structure = (lang: "en" | typeof locale) => {
            const { container, unmount } = renderWithProviders(<MoneyPage lang={lang} />, { locale: lang, withVersion: false });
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
        renderWithProviders(<MoneyPage lang={locale} />, { locale, withVersion: false });
        expect(screen.getByRole("heading", { level: 1, name: formatText(text.hero.title, { highlight: text.hero.titleHighlight }) })).toBeInTheDocument();
        expect(screen.getByRole("heading", { level: 2, name: text.currency.title })).toBeInTheDocument();
        expect(screen.getByRole("navigation", { name: dict.docs.onThisPage })).toBeInTheDocument();
        expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toContain(`/${locale}/about/database-connection/`);
    });

    it("keeps the locale registry server-only and warns that German copy needs review", () => {
        const index = readFileSync(path.join(ROOT, "src/features/other/money/i18n/index.ts"), "utf8");
        const german = readFileSync(path.join(ROOT, "src/features/other/money/i18n/de.ts"), "utf8");
        expect(index.trimStart().startsWith('import "server-only";')).toBe(true);
        expect(german.trimStart().startsWith("/** ⚠ Machine-drafted German — needs native review before release. */")).toBe(true);
    });
});
