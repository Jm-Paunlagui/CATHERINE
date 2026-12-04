import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import DatabaseConnectionPage from "@/features/other/databaseconnection/DatabaseConnection.page";
import { getDatabaseConnectionText } from "@/features/other/databaseconnection/i18n";
import { getDictionary } from "@/i18n/dictionaries";
import { formatText } from "@/i18n/format";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

describe("Database Connection page locales", () => {
    it("preserves source copy, rich formatting and code sample bodies", () => {
        const text = getDatabaseConnectionText("en");
        expect(text.hero.summary).toBe("The backend has a small, pluggable data layer: a **connection registry**, a lazy **pool-managing adapter**, and an optional **MongoDB-style ORM** (the Oracle-Mongo-Wrapper). The example ships **one** connection — but you can register as many as you need.");

        const { container } = renderWithProviders(<DatabaseConnectionPage lang="en" />, { withVersion: false });
        expect(screen.getByRole("heading", { level: 1, name: "Connect CATHERINE to your database" })).toBeInTheDocument();
        expect(container.querySelector("header strong")).toHaveTextContent("connection registry");
        expect(container.querySelector("header code")).toHaveTextContent(".env");

        const blocks = [...container.querySelectorAll("pre code")];
        expect(blocks.map((block) => block.textContent)).toContain(
            `# Engine — "oracle" is the only adapter wired today
DB_TYPE=oracle

# Shared host/port + the appDb service name
DB_HOST=localhost
DB_PORT=1521
DB_APP_SERVICE_NAME=XEPDB1

# appDb credentials (the one connection a fresh template needs)
APP_DB_USERNAME=your_schema_user
APP_DB_PASSWORD=your_schema_password

# Optional per-connection pool sizing (code default 5 / 20; 2 / 10 recommended)
APP_POOL_MIN=2
APP_POOL_MAX=10

# Required for Thick mode — unzipped Oracle Instant Client folder
ORACLE_INSTANT_CLIENT=C:\\oracle\\instantclient_23_8

# ── To add a SECOND connection, give it its own vars, e.g.: ──
# RPT_DB_USERNAME=reporting_user
# RPT_DB_PASSWORD=reporting_pass
# RPT_DB_HOST=localhost
# RPT_DB_PORT=1521
# RPT_DB_SERVICE_NAME=XEPDB1`,
        );
        expect([...container.querySelectorAll("#overview, #env-setup, #database-js, #adapter, #querying, #transactions, #orm-optional, #roadmap, #next")].map((element) => element.id)).toEqual(["overview", "env-setup", "database-js", "adapter", "querying", "transactions", "orm-optional", "roadmap", "next"]);
    });

    it("renders translated German headings, rail labels and visible copy", () => {
        const text = getDatabaseConnectionText("de");
        const dict = getDictionary("de");
        renderWithProviders(<DatabaseConnectionPage lang="de" />, { locale: "de", withVersion: false });

        expect(screen.getByRole("heading", { level: 1, name: formatText(text.hero.title, { product: "CATHERINE" }) })).toBeInTheDocument();
        expect(screen.getByRole("heading", { level: 2, name: text.registry.title })).toBeInTheDocument();
        expect(screen.getByRole("navigation", { name: dict.docs.onThisPage })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: new RegExp(text.next.items.gettingStarted.label) })).toHaveAttribute("href", "/de/about/getting-started/");
    });
});
