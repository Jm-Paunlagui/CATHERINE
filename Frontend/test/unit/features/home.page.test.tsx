/**
 * Sample home page: renders each locale's copy.
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomePage from "@/features/home/Home.page";
import { getHomeText } from "@/features/home/i18n";
import { LOCALES } from "@/i18n/config";

describe("sample home page", () => {
    it.each(LOCALES)("renders the %s copy", (locale) => {
        const text = getHomeText(locale);
        render(<HomePage lang={locale} />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(text.title);
        expect(screen.getByText(text.lead)).toBeInTheDocument();
        expect(screen.getByText(text.hint)).toBeInTheDocument();
    });

    it.each(LOCALES.filter((l) => l !== "en"))("%s is translated", (locale) => {
        expect(getHomeText(locale).lead).not.toBe(getHomeText("en").lead);
    });
});
