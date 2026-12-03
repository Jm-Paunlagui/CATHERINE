import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SearchInput } from "@/components/forms/SearchInput";
import HelpAssistantPanel from "@/components/shared/HelpAssistant/HelpAssistantPanel";
import type { UseHelpAssistantResult } from "@/components/shared/HelpAssistant/useHelpAssistant";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";

function assistant(overrides: Partial<UseHelpAssistantResult> = {}): UseHelpAssistantResult {
    return {
        open: true,
        openAssistant: vi.fn(),
        closeAssistant: vi.fn(),
        toggleAssistant: vi.fn(),
        query: "",
        setQuery: vi.fn(),
        clearQuery: vi.fn(),
        results: [],
        totalMatches: 0,
        capped: false,
        suggestion: null,
        applySuggestion: vi.fn(),
        hasQuery: false,
        isReady: true,
        hidden: false,
        showHint: false,
        dismissHint: vi.fn(),
        expandedArticleId: null,
        toggleArticle: vi.fn(),
        goToHelpCenter: vi.fn(),
        goToArticle: vi.fn(),
        articlesStatus: "ready",
        loadArticles: vi.fn(),
        ...overrides,
    };
}

function renderPanel(locale: Locale, state: UseHelpAssistantResult) {
    return render(
        <LocaleProvider locale={locale} dict={getDictionary(locale)}>
            <HelpAssistantPanel assistant={state} />
        </LocaleProvider>,
    );
}

const englishPrompts = [
    "How do password lockouts work?",
    "What is a session timeout?",
    "How do I read the metrics dashboard?",
    "How does audit logging work?",
];

describe("Help Assistant panel localization", () => {
    it("preserves English copy, order and callbacks", async () => {
        const state = assistant();
        renderPanel("en", state);
        const dialog = screen.getByRole("dialog", { name: "Help Assistant", description: "Ask a question — the matching article appears here." });
        const input = within(dialog).getByPlaceholderText("Search help — e.g. “session timeout”, “logging”, “metrics”…");
        await waitFor(() => expect(input).toHaveFocus());
        expect(within(dialog).getByText("Try asking")).toBeInTheDocument();
        expect(within(dialog).getAllByRole("button").map((button) => button.textContent).filter((text) => englishPrompts.includes(text ?? ""))).toEqual(englishPrompts);
        fireEvent.click(within(dialog).getByRole("button", { name: englishPrompts[0] }));
        expect(state.setQuery).toHaveBeenCalledWith(englishPrompts[0]);
        expect(within(dialog).getByText("to toggle", { exact: false })).toBeInTheDocument();
        fireEvent.click(within(dialog).getByRole("button", { name: "Open full Help Center" }));
        expect(state.goToHelpCenter).toHaveBeenCalledOnce();
        fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
        expect(state.closeAssistant).toHaveBeenCalledOnce();
    });

    it.each(["it", "es", "fr"] as const)("%s renders translated shell assistant labels", (locale) => {
        const dict = getDictionary(locale);
        renderPanel(locale, assistant());
        const dialog = screen.getByRole("dialog", { name: dict.helpAssistant.title, description: dict.helpAssistant.subtitle });
        expect(within(dialog).getByPlaceholderText(dict.helpAssistant.searchPlaceholder)).toBeInTheDocument();
        expect(within(dialog).getByRole("button", { name: dict.common.close })).toBeInTheDocument();
    });

    it("renders German prompts and close labels, preserving prompt and Escape callbacks", () => {
        const state = assistant();
        renderPanel("de", state);
        const dialog = screen.getByRole("dialog", { name: "Hilfeassistent", description: "Stellen Sie eine Frage — der passende Artikel erscheint hier." });
        expect(within(dialog).getByPlaceholderText("Hilfe durchsuchen — z. B. „Sitzung“, „Protokollierung“, „Dashboard“…")).toBeInTheDocument();
        const prompts = ["Warum ist mein Konto gesperrt?", "Sitzung abgelaufen?", "Wie lese ich das Metrik-Dashboard?", "Wie funktionieren Audit und Protokollierung?"];
        expect(within(dialog).getAllByRole("button").map((button) => button.textContent).filter((text) => prompts.includes(text ?? ""))).toEqual(prompts);
        fireEvent.click(within(dialog).getByRole("button", { name: prompts[1] }));
        expect(state.setQuery).toHaveBeenCalledWith(prompts[1]);
        expect(within(dialog).getByRole("button", { name: "Schließen" })).toBeInTheDocument();
        fireEvent.keyDown(document, { key: "Escape" });
        expect(state.closeAssistant).toHaveBeenCalledOnce();
    });

    it.each(["en", "de"] as const)("substitutes counts and capped results in %s", (locale) => {
        const result = {
            article: { id: "one", question: "Test question", answer: "Test answer", tags: [] },
            categoryId: "test",
            categoryLabel: "Test",
            categoryColor: "blue",
        };
        const state = assistant({ query: "test", hasQuery: true, results: [result], totalMatches: 1 });
        const view = renderPanel(locale, state);
        expect(screen.getByText(locale === "de" ? "1 Artikel gefunden" : "1 article found")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Test question" }));
        expect(state.toggleArticle).toHaveBeenCalledWith("one");
        view.rerender(
            <LocaleProvider locale={locale} dict={getDictionary(locale)}>
                <HelpAssistantPanel assistant={{ ...state, totalMatches: 9, capped: true }} />
            </LocaleProvider>,
        );
        expect(screen.getByText(locale === "de" ? "9 Artikel gefunden" : "9 articles found")).toBeInTheDocument();
        expect(screen.getByText(locale === "de" ? "Die ersten 1 von 9 werden angezeigt. Öffnen Sie das vollständige Hilfecenter, um alle zu sehen." : "Showing the top 1 of 9. Open the full Help Center to see them all.")).toBeInTheDocument();
    });

    it.each(["en", "de"] as const)("renders query and interactive suggestion as text in %s", (locale) => {
        const query = " <img src=x onerror=alert(1)> ";
        const state = assistant({ query, hasQuery: true, suggestion: "password" });
        const view = renderPanel(locale, state);
        const expected = locale === "de" ? "Leider konnte ich nichts für „<img src=x onerror=alert(1)>“ finden" : "Sorry, I couldn’t find anything for “<img src=x onerror=alert(1)>”";
        expect(screen.getByText(expected)).toBeInTheDocument();
        expect(screen.getByRole("dialog").querySelector("img")).toBeNull();
        expect(screen.getByRole("button", { name: "password" }).parentElement).toHaveTextContent(locale === "de" ? "Meinten Sie password?" : "Did you mean password?");
        fireEvent.click(screen.getByRole("button", { name: "password" }));
        expect(state.applySuggestion).toHaveBeenCalledOnce();
        fireEvent.click(screen.getByRole("button", { name: locale === "de" ? "Hilfecenter durchsuchen" : "Browse Help Center" }));
        expect(state.goToHelpCenter).toHaveBeenCalledOnce();
        fireEvent.click(screen.getAllByRole("button", { name: locale === "de" ? "Suche löschen" : "Clear search" })[1]!);
        expect(state.clearQuery).toHaveBeenCalledOnce();
        view.rerender(
            <LocaleProvider locale={locale} dict={getDictionary(locale)}>
                <HelpAssistantPanel assistant={{ ...state, suggestion: null }} />
            </LocaleProvider>,
        );
        expect(screen.getByText(locale === "de" ? "Versuchen Sie ein kürzeres Stichwort oder durchsuchen Sie das vollständige Hilfecenter." : "Try a shorter keyword, or browse everything in the full Help Center.")).toBeInTheDocument();
        fireEvent.click(screen.getAllByRole("button", { name: locale === "de" ? "Suche löschen" : "Clear search" })[0]!);
        expect(state.setQuery).toHaveBeenCalledWith("");
    });

    it.each(["en", "de"] as const)("keeps localized loading and retry states in %s", (locale) => {
        const state = assistant({ query: "test", hasQuery: true, articlesStatus: "loading" });
        const dict = getDictionary(locale);
        const view = renderPanel(locale, state);
        expect(screen.getByText(dict.helpAssistant.loading)).toBeInTheDocument();
        view.rerender(
            <LocaleProvider locale={locale} dict={dict}>
                <HelpAssistantPanel assistant={{ ...state, articlesStatus: "error" }} />
            </LocaleProvider>,
        );
        expect(screen.getByRole("alert")).toHaveTextContent(dict.helpAssistant.loadError);
        fireEvent.click(screen.getByRole("button", { name: dict.common.retry }));
        expect(state.loadArticles).toHaveBeenCalledOnce();
    });

    it("defaults the standalone SearchInput clear label to English", () => {
        const onChange = vi.fn();
        render(
            <LocaleProvider locale="en" dict={getDictionary("en")}>
                <SearchInput value="test" onChange={onChange} />
            </LocaleProvider>,
        );
        fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
        expect(onChange).toHaveBeenCalledWith("");
    });

    it.each(["en", "de"] as const)("keeps exactly one suggestion placeholder in %s", (locale) => {
        expect(getDictionary(locale).helpAssistant.suggestion.split("{suggestion}")).toHaveLength(2);
    });
});
