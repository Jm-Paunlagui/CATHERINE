import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HelpAssistant from "@/components/shared/HelpAssistant/HelpAssistant";
import { getHelpArticles } from "@/features/support/help/i18n";
import { HelpArticlesProvider } from "@/features/support/help/helpArticles.context";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { MemoryNavigationProvider } from "@/lib/navigation";
import { loginAs } from "@test/helpers/auth";

function renderLauncher(locale: Locale) {
    loginAs("USER");
    return render(
        <LocaleProvider locale={locale} dict={getDictionary(locale)}>
            <MemoryNavigationProvider initialEntries={["/home"]}>
                <HelpArticlesProvider value={getHelpArticles(locale)}>
                    <HelpAssistant />
                </HelpArticlesProvider>
            </MemoryNavigationProvider>
        </LocaleProvider>,
    );
}

describe("Help Assistant launcher localization", () => {
    it("keeps the launcher label and accessible name in English for the English locale", async () => {
        const copy = getDictionary("en").helpAssistant;
        renderLauncher("en");
        const launcher = await screen.findByRole("button", { name: copy.launcherAriaLabel });
        expect(launcher).toHaveTextContent(copy.launcherLabel);
    });

    it.each(["it", "es", "fr", "de"] as const)("localizes the visible and accessible launcher labels in %s", async (locale) => {
        const copy = getDictionary(locale).helpAssistant;
        renderLauncher(locale);
        const launcher = await screen.findByRole("button", { name: copy.launcherAriaLabel });
        expect(launcher).toHaveTextContent(copy.launcherLabel);
    });
});
