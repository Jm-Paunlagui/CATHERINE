/**
 * helpArticles.lazy.test.tsx — option-B delivery of the Help article corpus.
 *
 * The corpus is NOT in the shell payload: the global HelpAssistant lazily fetches the static
 * `/<lang>/help-articles.json`; only the Help Center route seeds the provider on the server.
 *
 * Covers:
 *   - store: fetch success → `ready` with assembled categories (detail rendered to React elements)
 *   - store: in-flight dedupe + no refetch once ready + per-locale isolation
 *   - store: concurrent callers of a failing load share one request, never reject; next call retries
 *   - store: snapshot identity stability + subscribe/unsubscribe (useSyncExternalStore contract)
 *   - store: HTTP error / malformed payload / missing article ID → `error`; retry recovers
 *   - provider: seeded mode never fetches, is `ready` on first render, primes the cache
 *   - HelpAssistant: launcher works before data; typed query shows the localised loading state,
 *     then articles; on failure the localised error + retry recovers
 */

import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse, delay } from "msw";
import { isValidElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import HelpAssistant from "@/components/shared/HelpAssistant/HelpAssistant";
import { HELP_CATEGORY_META } from "@/features/support/help/help.data";
import { getHelpArticles } from "@/features/support/help/i18n";
import { HelpArticlesProvider, useHelpArticles } from "@/features/support/help/helpArticles.context";
import { getHelpArticlesSnapshot, helpArticlesUrl, loadHelpArticles, resetHelpArticlesStore, subscribeHelpArticles } from "@/features/support/help/helpArticles.store";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { invalidateCache } from "@/hooks/useRequest";
import { MemoryNavigationProvider } from "@/lib/navigation";
import { loginAs } from "@test/helpers/auth";
import { server } from "@test/helpers/msw/server";

const FAB_LABEL = "Open Help Assistant (Ctrl+K)";

/** Register a corpus handler; returns the per-path request log. */
function serveCorpus(respond: (lang: string) => Response | Promise<Response> = (lang) => HttpResponse.json(getHelpArticles(lang as Locale))) {
    const hits: string[] = [];
    server.use(
        http.get("*/:lang/help-articles.json", ({ params, request }) => {
            hits.push(new URL(request.url).pathname);
            return respond(String(params.lang));
        }),
    );
    return hits;
}

function lazyWrapper(locale: Locale) {
    return function Wrapper({ children }: { children: ReactNode }) {
        return (
            <LocaleProvider locale={locale} dict={getDictionary(locale)}>
                <HelpArticlesProvider>{children}</HelpArticlesProvider>
            </LocaleProvider>
        );
    };
}

beforeEach(() => {
    resetHelpArticlesStore();
    invalidateCache();
});

afterEach(() => {
    resetHelpArticlesStore();
    document.body.style.overflow = "";
    document.getElementById("root")?.classList.remove("blur-sm");
});

describe("helpArticles.store — lazy per-locale cache", () => {
    it("builds a same-origin per-locale URL", () => {
        expect(helpArticlesUrl("en")).toBe("/en/help-articles.json");
        expect(helpArticlesUrl("de")).toBe("/de/help-articles.json");
    });

    it("fetches once, then serves assembled categories with rendered detail", async () => {
        const hits = serveCorpus();
        expect(getHelpArticlesSnapshot("en").status).toBe("idle");

        const pending = loadHelpArticles("en");
        expect(getHelpArticlesSnapshot("en").status).toBe("loading");
        await pending;

        const snap = getHelpArticlesSnapshot("en");
        expect(snap.status).toBe("ready");
        expect(snap.categories.map((c) => c.id)).toEqual(HELP_CATEGORY_META.map((m) => m.id));
        const withDetail = snap.categories.flatMap((c) => c.articles).filter((a) => a.detail !== undefined);
        expect(withDetail.length).toBeGreaterThan(0);
        for (const a of withDetail) expect(isValidElement(a.detail)).toBe(true);
        expect(hits).toEqual(["/en/help-articles.json"]);
    });

    it("dedupes concurrent loads and never refetches a ready locale", async () => {
        const hits = serveCorpus(async (lang) => {
            await delay(20);
            return HttpResponse.json(getHelpArticles(lang as Locale));
        });
        const a = loadHelpArticles("en");
        const b = loadHelpArticles("en");
        expect(b).toBe(a);
        await Promise.all([a, b]);
        await loadHelpArticles("en");
        expect(hits).toHaveLength(1);
    });

    it("caches each locale separately (no cross-locale leak)", async () => {
        const hits = serveCorpus();
        await loadHelpArticles("de");
        expect(getHelpArticlesSnapshot("de").status).toBe("ready");
        expect(getHelpArticlesSnapshot("en").status).toBe("idle");
        const deLabel = getHelpArticlesSnapshot("de").categories.find((c) => c.id === "account-login")?.label;
        expect(deLabel).toBe(getHelpArticles("de").categories.find((c) => c.id === "account-login")?.label);
        expect(deLabel).not.toBe(getHelpArticles("en").categories.find((c) => c.id === "account-login")?.label);
        expect(hits).toEqual(["/de/help-articles.json"]);
    });

    it("reports an HTTP failure as error, and a later load retries", async () => {
        serveCorpus(() => HttpResponse.json({ status: "error" }, { status: 500 }));
        await loadHelpArticles("en");
        expect(getHelpArticlesSnapshot("en")).toMatchObject({ status: "error", categories: [] });

        const hits = serveCorpus();
        await loadHelpArticles("en");
        expect(getHelpArticlesSnapshot("en").status).toBe("ready");
        expect(hits).toHaveLength(1);
    });

    it("rejects a payload without a categories array", async () => {
        serveCorpus(() => HttpResponse.json({ categories: "nope" }));
        await loadHelpArticles("en");
        expect(getHelpArticlesSnapshot("en").status).toBe("error");
    });

    it("rejects a stale payload that is missing an article ID", async () => {
        serveCorpus(() => {
            const data = structuredClone(getHelpArticles("en"));
            data.categories[0]!.articles.pop();
            return HttpResponse.json(data);
        });
        await loadHelpArticles("en");
        expect(getHelpArticlesSnapshot("en").status).toBe("error");
    });

    it("treats a network failure as error", async () => {
        serveCorpus(() => HttpResponse.error());
        await loadHelpArticles("en");
        expect(getHelpArticlesSnapshot("en").status).toBe("error");
    });

    it("concurrent callers of a failing load share one request and all resolve; the next call retries", async () => {
        const failing = serveCorpus(async () => {
            await delay(20);
            return HttpResponse.json({ status: "error" }, { status: 503 });
        });
        const results = await Promise.allSettled([loadHelpArticles("de"), loadHelpArticles("de"), loadHelpArticles("de")]);
        expect(results.map((r) => r.status)).toEqual(["fulfilled", "fulfilled", "fulfilled"]);
        expect(failing).toHaveLength(1);
        expect(getHelpArticlesSnapshot("de").status).toBe("error");

        const retry = serveCorpus();
        await Promise.all([loadHelpArticles("de"), loadHelpArticles("de")]);
        expect(retry).toEqual(["/de/help-articles.json"]);
        expect(getHelpArticlesSnapshot("de").status).toBe("ready");
    });

    it("snapshots are identity-stable between changes; listeners fire per transition until unsubscribed", async () => {
        serveCorpus();
        const idle = getHelpArticlesSnapshot("en");
        expect(getHelpArticlesSnapshot("en")).toBe(idle);

        const seen: string[] = [];
        const unsubscribe = subscribeHelpArticles(() => seen.push(getHelpArticlesSnapshot("en").status));
        await loadHelpArticles("en");
        expect(seen).toEqual(["loading", "ready"]);

        const ready = getHelpArticlesSnapshot("en");
        expect(getHelpArticlesSnapshot("en")).toBe(ready);
        expect(Object.isFrozen(ready)).toBe(true);

        unsubscribe();
        await loadHelpArticles("de");
        expect(seen).toEqual(["loading", "ready"]);
        expect(getHelpArticlesSnapshot("en")).toBe(ready);
    });
});

describe("HelpArticlesProvider", () => {
    it("lazy mode starts idle and loads on demand", async () => {
        const hits = serveCorpus();
        const { result } = renderHook(() => useHelpArticles(), { wrapper: lazyWrapper("en") });
        expect(result.current.status).toBe("idle");
        expect(result.current.categories).toHaveLength(0);
        expect(hits).toHaveLength(0);

        act(() => result.current.load());
        await waitFor(() => expect(result.current.status).toBe("ready"));
        expect(result.current.categories).toHaveLength(HELP_CATEGORY_META.length);
        expect(hits).toHaveLength(1);
    });

    it("seeded mode is ready on first render, never fetches, and primes the cache", async () => {
        const hits = serveCorpus();
        const seed = getHelpArticles("en");
        const { result } = renderHook(() => useHelpArticles(), {
            wrapper: ({ children }) => (
                <LocaleProvider locale="en" dict={getDictionary("en")}>
                    <HelpArticlesProvider value={seed}>{children}</HelpArticlesProvider>
                </LocaleProvider>
            ),
        });
        expect(result.current.status).toBe("ready");
        expect(result.current.categories).toHaveLength(HELP_CATEGORY_META.length);
        act(() => result.current.load());
        await waitFor(() => expect(getHelpArticlesSnapshot("en").status).toBe("ready"));
        expect(hits).toHaveLength(0);
    });

    it("throws outside a provider (wiring bug)", () => {
        expect(() => renderHook(() => useHelpArticles())).toThrow(/HelpArticlesProvider/);
    });
});

describe("<HelpAssistant /> with the lazy corpus", () => {
    function renderAssistant(locale: Locale = "en") {
        loginAs("USER");
        return render(
            <LocaleProvider locale={locale} dict={getDictionary(locale)}>
                <MemoryNavigationProvider initialEntries={["/home"]}>
                    <HelpArticlesProvider>
                        <div id="root">
                            <HelpAssistant />
                        </div>
                    </HelpArticlesProvider>
                </MemoryNavigationProvider>
            </LocaleProvider>,
        );
    }

    // The panel is a lazy next/dynamic chunk: it appears asynchronously after the open.
    async function typeQuery(value: string) {
        const dialog = await screen.findByRole("dialog", {}, { timeout: 5000 });
        const input = await waitFor(() => {
            const el = dialog.querySelector("input");
            if (!el) throw new Error("search input missing");
            return el;
        });
        fireEvent.change(input, { target: { value } });
    }

    it("renders the launcher before any data and loads on first open", async () => {
        let release!: () => void;
        const responseReady = new Promise<void>((resolve) => {
            release = resolve;
        });
        const hits = serveCorpus(async (lang) => {
            await responseReady;
            return HttpResponse.json(getHelpArticles(lang as Locale));
        });
        renderAssistant();
        const fab = await screen.findByRole("button", { name: FAB_LABEL });
        expect(hits).toHaveLength(0);

        try {
            fireEvent.click(fab);
            await typeQuery("session timeout");
            expect(await screen.findByText(getDictionary("en").helpAssistant.loading)).toBeInTheDocument();
        } finally {
            release();
        }
        expect(await screen.findByText(/articles? found/, {}, { timeout: 3000 })).toBeInTheDocument();
        expect(screen.queryByText(getDictionary("en").helpAssistant.loading)).toBeNull();
        expect(hits).toEqual(["/en/help-articles.json"]);
    });

    it("prefetches on launcher hover", async () => {
        const hits = serveCorpus();
        renderAssistant();
        fireEvent.mouseEnter(await screen.findByRole("button", { name: FAB_LABEL }));
        await waitFor(() => expect(getHelpArticlesSnapshot("en").status).toBe("ready"));
        expect(hits).toHaveLength(1);
    });

    it("shows the localised error and recovers on retry (de)", async () => {
        serveCorpus(() => HttpResponse.json({ status: "error" }, { status: 503 }));
        const de = getDictionary("de");
        renderAssistant("de");
        fireEvent.click(await screen.findByRole("button", { name: de.helpAssistant.launcherAriaLabel }));
        await typeQuery("Passwort");
        expect(await screen.findByText(de.helpAssistant.loadError)).toBeInTheDocument();

        const hits = serveCorpus();
        fireEvent.click(screen.getByRole("button", { name: de.common.retry }));
        await waitFor(() => expect(screen.queryByText(de.helpAssistant.loadError)).toBeNull());
        const found = [de.helpAssistant.resultOne, de.helpAssistant.resultMany].map((template) => template.replace("{count}", "\\d+")).join("|");
        expect(await screen.findByText(new RegExp(found), {}, { timeout: 3000 })).toBeInTheDocument();
        expect(hits).toEqual(["/de/help-articles.json"]);
    });
});
