import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import MiraOrmPage from "@/features/other/miraorm/MiraOrm.page";
import { getMiraOrmText } from "@/features/other/miraorm/i18n";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

function keyShape(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(keyShape);
    if (value !== null && typeof value === "object") {
        return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, keyShape(child)]));
    }
    return typeof value;
}

describe("Mira ORM page locales", () => {
    it("preserves source copy, rich formatting, method identifiers, sample bodies and section IDs", () => {
        const text = getMiraOrmText("en");
        expect(text.hero.summary).toBe("Mira is CATHERINE's built-in **MongoDB-style Oracle ORM** — the `oracle-mongo-wrapper`. You write familiar JavaScript; Mira generates parameterised Oracle SQL. Same query model from a one-line `findOne` all the way to recursive CTEs and window functions.");

        const { container } = renderWithProviders(<MiraOrmPage lang="en" />, { withVersion: false });
        expect(screen.getByRole("heading", { level: 1, name: "Mira ORM" })).toBeInTheDocument();
        expect(container.querySelector("header strong")).toHaveTextContent("MongoDB-style Oracle ORM");
        expect(container.querySelector("header code")).toHaveTextContent("oracle-mongo-wrapper");
        expect(screen.getByRole("navigation", { name: "On This Page" })).toBeInTheDocument();

        const code = [...container.querySelectorAll("pre code")].map((block) => block.textContent);
        expect(code).toContain(
            `import { createDb, OracleCollection } from "../config/db";
const db = createDb("appDb");
const users = new OracleCollection("T_USERS_DEV", db);
const admin = await users.findOne({ USERNAME: "admin" }); // → bound WHERE clause`,
        );
        expect(code).toContain(
            `await orders.aggregate([
  {
    $addFields: {
      rank: { $window: { fn: "RANK", partitionBy: "region", orderBy: { amount: -1 } } },
      runningTotal: {
        $window: { fn: "SUM", field: "amount", partitionBy: "customerId", orderBy: { date: 1 } },
      },
    },
  },
]);`,
        );
        expect(container.querySelectorAll("#overview, #why, #capabilities, #crud, #query, #aggregation, #transactions, #advanced, #schema, #orm-vs-sql, #best-practices, #debugging, #testing, #next")).toHaveLength(14);
        expect(screen.getAllByText(".toArray()", { selector: "code" }).length).toBeGreaterThan(0);
        expect(screen.getByText("ORA-01789", { selector: "code" })).toBeInTheDocument();
    });

    it("serves English feature copy for new locales and renders German copy", () => {
        const english = getMiraOrmText("en");
        const de = getMiraOrmText("de");
        for (const locale of ["it", "es", "fr"] as const) {
            const text = getMiraOrmText(locale);
            expect(keyShape(text)).toEqual(keyShape(english));
            expect(text).toEqual(english);
        }
        expect(keyShape(de)).toEqual(keyShape(english));

        renderWithProviders(<MiraOrmPage lang="de" />, { locale: "de", withVersion: false });
        expect(screen.getByRole("heading", { level: 1, name: "Mira ORM" })).toBeInTheDocument();
        expect(screen.getByRole("heading", { level: 2, name: "Warum ich Mira verwende" })).toBeInTheDocument();
        expect(screen.getByRole("navigation", { name: "Auf dieser Seite" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /Datenbankverbindung/ })).toHaveAttribute("href", "/de/about/database-connection/");
    });
});
