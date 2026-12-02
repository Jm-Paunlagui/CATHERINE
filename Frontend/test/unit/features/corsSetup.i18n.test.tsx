import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import CORSSetupPage from "@/features/other/corssetup/CORSSetup.page";
import { getCORSSetupText } from "@/features/other/corssetup/i18n";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

describe("CORS Setup page locales", () => {
    it("preserves source copy, formatted phrases and code sample bodies", () => {
        const text = getCORSSetupText("en-US");
        expect(text.hero.summary).toBe("CATHERINE binds to **all network interfaces** by default — so you reach it at your machine's **LAN IP**, not `localhost`. This page shows how to wire the frontend, the API base URL, and the backend's `CORS_ORIGINS` so the browser is allowed to talk to the API.");

        const { container } = renderWithProviders(<CORSSetupPage lang="en-US" />, { withVersion: false });
        expect(screen.getByRole("heading", { level: 1, name: "CORS Setup" })).toBeInTheDocument();
        expect(container.querySelector("header strong")).toHaveTextContent("all network interfaces");
        expect(container.querySelector("header code")).toHaveTextContent("localhost");

        const blocks = [...container.querySelectorAll("pre code")];
        expect(blocks.map((block) => block.textContent)).toContain("HOST=0.0.0.0   # bind all interfaces — reachable at your LAN IP\nPORT=2108");
        expect(blocks.map((block) => block.textContent)).toContain("▲ Next.js 16.4.6 (Turbopack)\n- Local:         http://localhost:5173\n- Network:       http://192.168.0.193:5173   ←  your LAN IP");
        expect(blocks.some((block) => block.textContent?.includes('allowedDevOrigins: ["192.168.0.193"]'))).toBe(true);
        expect(blocks.map((block) => block.textContent)).toContain("NEXT_PUBLIC_API_BASE_URL=http://192.168.0.193:2108/api/v1/");
        expect(container.textContent).not.toMatch(/Vite|VITE_|vite\.config/);
        expect([...container.querySelectorAll("#overview, #lan-ip, #find-ip, #configure, #how-it-works, #allowed, #production, #troubleshooting, #next")].map((element) => element.id)).toEqual(["overview", "lan-ip", "find-ip", "configure", "how-it-works", "allowed", "production", "troubleshooting", "next"]);
    });

    it("renders translated German headings, rail labels and visible copy", () => {
        renderWithProviders(<CORSSetupPage lang="de" />, { locale: "de", withVersion: false });

        expect(screen.getByRole("heading", { level: 1, name: "CORS Einrichtung" })).toBeInTheDocument();
        expect(screen.getByRole("heading", { level: 2, name: "Verwenden Sie Ihre LAN-IP statt localhost" })).toBeInTheDocument();
        expect(screen.getByRole("navigation", { name: "Auf dieser Seite" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /Erste Schritte/ })).toHaveAttribute("href", "/de/about/getting-started/");
    });

    it("keeps the locale registry server-only", () => {
        const index = readFileSync(path.join(ROOT, "src/features/other/corssetup/i18n/index.ts"), "utf8");
        expect(index.trimStart().startsWith('import "server-only";')).toBe(true);
    });
});
