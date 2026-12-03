/**
 * helpAssistantSearch.test.jsx — the Help Assistant's "feels like a chatbot"
 * search intelligence: synonym expansion, typo tolerance, and the "did you
 * mean?" recovery on a zero-match query.
 *
 * WHY THESE TESTS EXIST
 * ─────────────────────
 * The launcher is a DETERMINISTIC lookup dressed up as a chatbot — no model,
 * so its intelligence lives entirely in the ranking code. These behaviours are
 * the difference between "sorry, nothing found" and a helpful assistant:
 *   1. a synonym ("dark") surfaces the appearance article via its "theme" tag,
 *   2. a small typo ("passwrd") still surfaces the "password" article,
 *   3. a garbled-but-close word ("passwrod") yields a "did you mean?"
 *      suggestion instead of a dead end.
 *
 * TEMPLATE NOTE: every example query is retuned to CATHERINE's
 * tier-0 corpus vocabulary. Domain articles (cards, balances) do not ship
 * with the template.
 *
 * HARNESS
 * ───────
 * Network is mocked ONLY at the MSW boundary via loginAs() — AuthService/
 * HttpClient are never stubbed. We log in as USER (tier 0) so the visible corpus
 * is the stable, public, general-tier set. The hook is exercised through
 * renderHook under a MemoryNavigationProvider (it calls useNavigate/useLocation). Query is
 * driven with act(); results are awaited with waitFor because the resolved role
 * (and therefore the visible corpus) settles one tick after mount.
 */

import { act, renderHook, waitFor } from "@testing-library/react";
import { MemoryNavigationProvider } from "@/lib/navigation";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it } from "vitest";

import { useHelpAssistant } from "@/components/shared/HelpAssistant/useHelpAssistant";
import { getHelpArticles } from "@/features/support/help/i18n";
import { HelpArticlesProvider } from "@/features/support/help/helpArticles.context";
import type { Locale } from "@/i18n/config";
import { loginAs } from "@test/helpers/auth";
import { invalidateCache } from "@/hooks/useRequest";
import { getDictionary } from "@/i18n/dictionaries";

/** Navigation + the locale's server-loaded Help corpus (what AppShell provides in the app). */
const wrapperFor = (locale: Locale) =>
    function wrapper({ children }: { children: ReactNode }) {
        return (
            <MemoryNavigationProvider>
                <HelpArticlesProvider value={getHelpArticles(locale)}>{children}</HelpArticlesProvider>
            </MemoryNavigationProvider>
        );
    };

/** Render the hook logged in as a tier-0 USER and wait until the role resolves. */
async function renderReady(locale: Locale = "en-US") {
    loginAs("USER");
    const view = renderHook(() => useHelpAssistant(), { wrapper: wrapperFor(locale) });
    await waitFor(() => expect(view.result.current.isReady).toBe(true));
    return view;
}

describe("Help Assistant search — chatbot-like intelligence", function () {
    beforeEach(function () {
        // AuthService.isAuth() caches auth/me for 5 min via the useRequest
        // singleton; a prior test's cached user would otherwise leak in.
        invalidateCache();
    });

    it("surfaces the dark-mode appearance article for the SYNONYM 'dark'", async function () {
        const { result } = await renderReady();
        act(() => result.current.setQuery("dark"));
        await waitFor(() => expect(result.current.results.length).toBeGreaterThan(0));

        const questions = result.current.results.map((r) => r.article.question.toLowerCase());
        // "dark" is a curated alias of "theme"/"appearance"; the appearance
        // articles surface (the dark-mode article is the strongest hit).
        expect(questions.some((q) => q.includes("light and dark mode"))).toBe(true);
    });

    it("tolerates a small TYPO — 'passwrd' recovers straight into results via fuzzy match", async function () {
        const { result } = await renderReady();
        // 'passwrd' is ONE edit from 'password' (a real corpus tag), within the
        // strict article-match tolerance, so it recovers directly into results
        // with no dead end and no suggestion needed.
        act(() => result.current.setQuery("passwrd"));
        await waitFor(() => expect(result.current.results.length).toBeGreaterThan(0));

        const blob = result.current.results
            .map((r) => `${r.article.question} ${r.article.tags.join(" ")}`)
            .join(" ")
            .toLowerCase();
        expect(blob).toContain("password");
        expect(result.current.suggestion).toBeNull();
    });

    it("offers a 'did you mean?' suggestion when a word is too garbled to match any article", async function () {
        const { result } = await renderReady();
        // 'passwrod' is TWO edits from 'password' — beyond the strict article
        // tolerance (1), so no article scores > 0 → a true zero-match. But the
        // more-lenient suggestion tolerance (2) still recognises it as a
        // near-miss of a real term, so the recovery suggestion fires.
        act(() => result.current.setQuery("passwrod"));
        await waitFor(() => expect(result.current.suggestion).toBe("password"));
        expect(result.current.results).toEqual([]);
    });

    it("applySuggestion() rewrites the query to the correction and recovers results", async function () {
        const { result } = await renderReady();
        act(() => result.current.setQuery("passwrod"));
        await waitFor(() => expect(result.current.suggestion).toBe("password"));

        act(() => result.current.applySuggestion());
        expect(result.current.query).toBe("password");
        await waitFor(() => expect(result.current.results.length).toBeGreaterThan(0));
    });

    it("returns NOTHING and no suggestion for a genuinely off-topic query", async function () {
        const { result } = await renderReady();
        act(() => result.current.setQuery("purple giraffe"));
        // No exact match, no fuzzy match, and nothing in the corpus is one edit
        // from either word — so results stay empty and no misleading guess is made.
        await waitFor(() => expect(result.current.hasQuery).toBe(true));
        expect(result.current.results).toEqual([]);
        expect(result.current.suggestion).toBeNull();
    });

    it("searches the ACTIVE locale's corpus — German direct terms hit German articles", async function () {
        // The synonym/typo engine is English-curated; a localised corpus only promises direct-term hits.
        const { result } = await renderReady("de");
        act(() => result.current.setQuery("Passwort"));
        await waitFor(() => expect(result.current.results.length).toBeGreaterThan(0));
        const questions = result.current.results.map((r) => r.article.question);
        expect(questions).toContain("Was passiert, wenn ich zu oft ein falsches Passwort eingebe?");
        // …and no English copy leaks into the German launcher.
        expect(questions.some((q) => q.includes("password"))).toBe(false);
    });

    it("German starter prompts reach their intended role-visible categories", async function () {
        loginAs("SUPER_ADMIN");
        const { result } = renderHook(() => useHelpAssistant(), { wrapper: wrapperFor("de") });
        await waitFor(() => expect(result.current.isReady).toBe(true));
        const prompts = getDictionary("de").helpAssistant.starterPrompts;
        for (const [prompt, category] of [
            [prompts.lockouts, "account-login"],
            [prompts.session, "account-login"],
            [prompts.metrics, "metrics-observability"],
            [prompts.audit, "logging-audit"],
        ]) {
            act(() => result.current.setQuery(prompt!));
            await waitFor(() => expect(result.current.results.some((item) => item.categoryId === category), `${prompt}: ${result.current.results.map((item) => item.categoryId).join(", ")}`).toBe(true));
        }
    });

    it("German starter results respect USER role visibility", async function () {
        const { result } = await renderReady("de");
        const prompts = getDictionary("de").helpAssistant.starterPrompts;
        for (const prompt of Object.values(prompts)) {
            act(() => result.current.setQuery(prompt));
            expect(result.current.results.every((item) => item.categoryId !== "metrics-observability" && item.categoryId !== "logging-audit")).toBe(true);
        }
        for (const prompt of [prompts.lockouts, prompts.session]) {
            act(() => result.current.setQuery(prompt));
            expect(result.current.results.some((item) => item.categoryId === "account-login")).toBe(true);
        }
    });
});
