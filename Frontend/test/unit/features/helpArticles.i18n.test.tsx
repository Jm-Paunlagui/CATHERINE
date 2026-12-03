/**
 * helpArticles.i18n.test.tsx — the localised Help article corpus (features/support/help/i18n).
 *
 * Proves: every locale carries the same categories/articles in the same order (and exactly the IDs the
 * client metadata expects); the English copy is the shipped corpus; highlight phrases really occur in
 * their answer (otherwise the highlight silently vanishes); rich detail is structured data rendered
 * through the HelpFormula components with localised labels — no raw HTML anywhere.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { HELP_CATEGORY_META, mergeHelpCategories } from "@/features/support/help/help.data";
import { CALLOUT_MARK_TOKEN, renderHelpDetail } from "@/features/support/help/helpArticleDetails";
import { getHelpArticles, getHelpText } from "@/features/support/help/i18n";
import { LOCALES } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";

const deRaw = import.meta.glob<string>("/src/features/support/help/i18n/de.ts", { eager: true, query: "?raw", import: "default" })["/src/features/support/help/i18n/de.ts"] ?? "";
const translatedRaw = import.meta.glob<string>("/src/features/support/help/i18n/{it,es,fr}.ts", { eager: true, query: "?raw", import: "default" });
const rendererRaw = import.meta.glob<string>(["/src/features/support/help/helpArticleDetails.tsx", "/src/features/support/help/components/HelpFormula.tsx", "/src/features/support/help/i18n/*.ts"], {
    eager: true,
    query: "?raw",
    import: "default",
});

const idsOf = (locale: (typeof LOCALES)[number]) => getHelpArticles(locale).categories.map((c) => [c.id, c.articles.map((a) => a.id)] as const);

describe("Help corpus — locale / ID parity", () => {
    const metaIds = HELP_CATEGORY_META.map((m) => [m.id, [...m.articleIds]] as const);

    it.each(LOCALES)("%s has exactly the metadata's categories and articles, in order", (locale) => {
        expect(idsOf(locale)).toEqual(metaIds);
        expect(() => mergeHelpCategories(getHelpArticles(locale))).not.toThrow();
    });

    it("ships 16 categories / 53 articles", () => {
        expect(metaIds).toHaveLength(16);
        expect(metaIds.flatMap(([, a]) => a)).toHaveLength(53);
    });

    it("throws (fails the build) when the corpus is missing an article", () => {
        const data = getHelpArticles("en");
        const broken = { categories: data.categories.map((c, i) => (i === 0 ? { ...c, articles: c.articles.slice(1) } : c)) };
        expect(() => mergeHelpCategories(broken)).toThrow(/missing article "account-login\/lockout-policy"/);
        expect(() => mergeHelpCategories({ categories: data.categories.slice(1) })).toThrow(/missing category "account-login"/);
    });

    it("memoises per locale (stable provider value identity)", () => {
        expect(getHelpArticles("de")).toBe(getHelpArticles("de"));
        expect(getHelpArticles("de")).not.toBe(getHelpArticles("en"));
    });

    it.each(["it", "es", "fr"] as const)("%s has localized questions for every article", (locale) => {
        const english = getHelpArticles("en").categories.flatMap((category) => category.articles);
        const translated = getHelpArticles(locale).categories.flatMap((category) => category.articles);
        expect(translated.map((article) => article.id)).toEqual(english.map((article) => article.id));
        translated.forEach((article, index) => {
            expect(article.question, `${locale}:${article.id}`).not.toBe(english[index]?.question);
        });
    });

    it("Italian, Spanish, and French source files are flagged machine-drafted on their first line", () => {
        const markers = { it: "Italian", es: "Spanish", fr: "French" } as const;
        for (const locale of ["it", "es", "fr"] as const) {
            const source = translatedRaw[`/src/features/support/help/i18n/${locale}.ts`];
            expect(source, `${locale}.ts source`).toBeDefined();
            expect(source?.split(/\r?\n/)[0]).toBe(`/** ⚠ Machine-drafted ${markers[locale]} — needs native-speaker review before release. */`);
        }
    });
});

describe("Help corpus — English copy is the shipped corpus", () => {
    const en = getHelpArticles("en");
    const article = (cat: string, id: string) => en.categories.find((c) => c.id === cat)?.articles.find((a) => a.id === id);

    it("keeps question / answer / tags / highlights byte-for-byte", () => {
        const a = article("account-login", "lockout-policy");
        expect(a?.question).toBe("What happens if I enter the wrong password too many times?");
        expect(a?.answer.startsWith("After several failed sign-in attempts your account is temporarily locked. The lockout is progressive — each subsequent cycle")).toBe(true);
        expect(a?.tags).toEqual(["password", "lockout", "login", "locked out", "failed attempts", "blocked", "reset"]);
        expect(a?.answerRender).toEqual({
            chunk: true,
            highlight: [
                { phrase: "your account is temporarily locked", tone: "key" },
                { phrase: "each subsequent cycle shortens the number of tries you are allowed and lengthens the wait", tone: "key" },
                { phrase: "until an administrator resets your password", tone: "bad" },
            ],
        });
        expect(article("money-currency", "display-vs-stored")?.question).toBe("Why might a displayed amount show fewer decimal places than were entered?");
        expect(en.categories[0]?.description).toBe("Passwords, sign-in, sessions, and account security");
    });

    it("keeps the per-article paragraph layout (chunk / perChunk)", () => {
        expect(article("errors-troubleshooting", "what-to-do")?.answerRender).toMatchObject({ chunk: true, perChunk: 2 });
        expect(article("metrics-observability", "golden-signals")?.answerRender).toMatchObject({ chunk: true, perChunk: 2 });
        expect(article("getting-started", "find-help")?.answerRender?.chunk).toBeUndefined();
    });

    it("only the System categories carry a roleGroup", () => {
        for (const locale of LOCALES) {
            const grouped = getHelpArticles(locale)
                .categories.filter((c) => c.roleGroup !== undefined)
                .map((c) => c.id);
            expect(grouped).toEqual(["logging-audit", "metrics-observability", "admin-management"]);
        }
    });
});

describe.each(LOCALES)("Help corpus [%s] — copy integrity", (locale) => {
    const { corpus } = getHelpText(locale);
    const articles = corpus.flatMap((c) => c.articles);

    it("every highlight phrase occurs in its answer", () => {
        for (const a of articles) for (const h of a.highlight) expect(a.answer.includes(h.phrase), `${a.id}: "${h.phrase}"`).toBe(true);
    });

    it("every callout carries exactly one {mark} token and a non-empty mark", () => {
        for (const a of articles) {
            const callout = a.detail?.callout;
            if (!callout) continue;
            expect(callout.text.split(CALLOUT_MARK_TOKEN)).toHaveLength(2);
            expect(callout.mark.trim().length).toBeGreaterThan(0);
        }
    });

    it("renders every rich detail as plain components (no HTML injection surface)", () => {
        const withDetail = articles.filter((a) => a.detail);
        expect(withDetail.map((a) => a.id)).toEqual(["display-vs-stored", "golden-signals"]);
        for (const a of withDetail) {
            const html = renderToStaticMarkup(
                <LocaleProvider locale={locale} dict={getDictionary(locale)}>
                    {renderHelpDetail(a.detail!)}
                </LocaleProvider>,
            );
            expect(html).not.toMatch(/<script|<iframe|on\w+=|javascript:/i);
            if (a.detail?.callout) expect(html).toContain(a.detail.callout.mark);
            if (a.detail?.example) {
                expect(html).toContain(a.detail.example.exampleLabel);
                expect(html).toContain(a.detail.example.resultLabel);
            }
        }
    });
});

describe("Help corpus — localisation + safety", () => {
    it("German detail labels are localised (no hard-coded English 'Example'/'Result')", () => {
        const de = getHelpText("de")
            .corpus.flatMap((c) => c.articles)
            .find((a) => a.id === "display-vs-stored");
        const html = renderToStaticMarkup(
            <LocaleProvider locale="de" dict={getDictionary("de")}>
                {renderHelpDetail(de!.detail!)}
            </LocaleProvider>,
        );
        expect(html).toContain("Beispiel");
        expect(html).toContain("Ergebnis");
        expect(html).not.toMatch(/>Example<|>Result</);
    });

    it("German copy differs from English for every article question", () => {
        const en = getHelpArticles("en").categories.flatMap((c) => c.articles);
        const de = getHelpArticles("de").categories.flatMap((c) => c.articles);
        de.forEach((a, i) => expect(a.question, a.id).not.toBe(en[i]?.question));
    });

    it("de.ts is flagged machine-drafted on its first line", () => {
        expect(deRaw.split(/\r?\n/)[0]).toBe("/** ⚠ Machine-drafted German — needs native review before release. */");
    });

    it("renderer + locale sources contain no raw HTML sink", () => {
        expect(Object.keys(rendererRaw).length).toBeGreaterThanOrEqual(5);
        for (const [file, src] of Object.entries(rendererRaw)) expect(/dangerouslySetInnerHTML\s*=|innerHTML\s*=/.test(src), file).toBe(false);
    });
});
