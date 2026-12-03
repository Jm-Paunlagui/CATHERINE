/**
 * Global 404 — a stashed protocol-relative returnTo must never become the home link
 * (CWE-601 open redirect).
 */
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NotFoundScreen } from "@/app/providers/NotFoundScreen";
import { stashErrorPagePayload } from "@/utils/storage";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

describe("global 404 home link", () => {
    it("ignores a protocol-relative returnTo", () => {
        stashErrorPagePayload({ code: 404, title: null, message: null, requestId: null, returnTo: "//evil.example/x" });
        renderWithProviders(<NotFoundScreen />, { initialEntries: ["/de/nope/"] });
        const href = screen.getByRole("link", { name: /Beam me home/ }).getAttribute("href") ?? "";
        expect(href.startsWith("/de/")).toBe(true);
        expect(href).not.toContain("evil.example");
        expect(href.startsWith("//")).toBe(false);
    });
});
