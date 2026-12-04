/**
 * Regressions for text that was hardcoded, fixed-order or count-blind in some locale.
 */
import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ServerStatusBanner } from "@/components/shared/serverStatus";
import { _resetServerLockForTests } from "@/components/shared/serverStatus/useServerLock";
import CORSSetupPage from "@/features/other/corssetup/CORSSetup.page";
import DatabaseConnectionPage from "@/features/other/databaseconnection/DatabaseConnection.page";
import GettingStartedPage from "@/features/other/gettingstarted/GettingStarted.page";
import MoneyPage from "@/features/other/money/Money.page";
import { getHelpArticles, getHelpText } from "@/features/support/help/i18n";
import { FidelityNoticePanel } from "@/features/systemadmin/datapurge/components/FidelityNoticePanel";
import { PurgeReportPanel } from "@/features/systemadmin/datapurge/components/PurgeReportPanel";
import { PurgeScopeSelector } from "@/features/systemadmin/datapurge/components/PurgeScopeSelector";
import { PurgeStepperModal } from "@/features/systemadmin/datapurge/components/PurgeStepperModal";
import { TamperedRestoreAlert } from "@/features/systemadmin/datapurge/components/TamperedRestoreAlert";
import type { UseDataPurgeResult } from "@/features/systemadmin/datapurge/datapurge.hook";
import { getSystemAdminText } from "@/features/systemadmin/i18n";
import { LOCALES, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { formatText } from "@/i18n/format";
import { fillSlots } from "@/i18n/rich";
import { SERVER_STATUS_KIND as K, _resetServerStatusForTests, reportServerStatus } from "@/utils/serverStatus";
import { http, HttpResponse } from "msw";
import { apiUrl } from "@test/helpers/msw/api";
import { server } from "@test/helpers/msw/server";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

const TRANSLATED = LOCALES.filter((locale) => locale !== "en");
/** Collapses every whitespace run, including the no-break space before the seconds unit. */
const flat = (value: string | null | undefined) => (value ?? "").replace(/\s+/g, " ").trim();

describe("fillSlots", () => {
    it("places nodes in template order and leaves unknown tokens and markup as text", () => {
        const { container } = renderWithProviders(<p data-testid="slots">{fillSlots("{b} <i> {a} {missing}", { a: <em>A</em>, b: "B" })}</p>, { withVersion: false });
        const node = screen.getByTestId("slots");
        expect(node.textContent).toBe("B <i> A {missing}");
        expect(node.querySelector("em")).toHaveTextContent("A");
        expect(container.querySelector("i")).toBeNull();
    });
});

describe("outage banner is localised", () => {
    beforeEach(() => {
        _resetServerStatusForTests();
        server.use(http.get(apiUrl("health/ready"), () => HttpResponse.json({}, { status: 503 })));
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    });
    afterEach(() => {
        cleanup();
        _resetServerLockForTests();
        _resetServerStatusForTests();
        vi.useRealTimers();
    });

    it.each(TRANSLATED)("%s: message, countdown, screen-reader notice and recovery", (locale) => {
        const english = getDictionary("en").serverStatus;
        const copy = getDictionary(locale).serverStatus;
        for (const key of Object.keys(english) as (keyof typeof english)[]) {
            if (key !== "secondsUnit") expect(copy[key]).not.toBe(english[key]);
        }
        renderWithProviders(<ServerStatusBanner />, { locale, withVersion: false });
        act(() => reportServerStatus(K.SHUTDOWN));

        const region = screen.getByTestId("server-status-banner");
        const countdown = screen.getByTestId("server-status-countdown");
        expect(region).toHaveTextContent(copy.restarting);
        expect(countdown).toHaveAttribute("aria-hidden", "true");
        expect(flat(countdown.textContent)).toBe(flat(`· ${formatText(copy.redirectingIn, { countdown: `60${copy.secondsUnit}` })}`));
        expect(flat(region.querySelector(".sr-only")?.textContent)).toBe(copy.noticeMinute);

        act(() => reportServerStatus(K.OK));
        expect(region).toHaveTextContent(copy.recovered);
    });

    it.each(LOCALES)("%s: the Help article quotes the banner text the reader sees", (locale) => {
        // English quotes are the source strings; each translation must follow its own dictionary.
        const copy = getDictionary(locale).serverStatus;
        const article = getHelpArticles(locale)
            .categories.flatMap((category) => category.articles)
            .find((entry) => entry.id === "server-outage-lock");
        const answer = flat(article?.answer);
        expect(answer).toContain(flat(formatText(copy.redirectingIn, { countdown: `57${locale === "en" ? "s" : copy.secondsUnit}` })));
        expect(answer).toContain(copy.recovered);
        expect(flat(article?.question)).toContain(flat(copy.redirectingIn.replace("{countdown}", "")));
        for (const entry of article?.answerRender?.highlight ?? []) expect(article?.answer).toContain(typeof entry === "string" ? entry : entry.phrase);
    });
});

describe("page titles let each locale order the sentence", () => {
    const PAGES = [
        ["Getting Started", GettingStartedPage, { en: "Set up the CATHERINE Template", it: "Configura il template CATHERINE", es: "Configura la plantilla CATHERINE", fr: "Configurer le modèle CATHERINE", de: "Die CATHERINE-Vorlage einrichten" }, "CATHERINE"],
        ["Database Connection", DatabaseConnectionPage, { en: "Connect CATHERINE to your database", it: "Connetti CATHERINE al tuo database", es: "Conecta CATHERINE a tu base de datos", fr: "Connectez CATHERINE à votre base de données", de: "CATHERINE mit Ihrer Datenbank verbinden" }, "CATHERINE"],
        ["CORS Setup", CORSSetupPage, { en: "CORS Setup", it: "Configurazione CORS", es: "Configuración de CORS", fr: "Configuration CORS", de: "CORS-Einrichtung" }, "CORS"],
        ["Money", MoneyPage, { en: "Money and Currency", it: "Denaro e valute", es: "Dinero y monedas", fr: "Montants et devises", de: "Geld und Währung" }, null],
    ] as const;

    const MONEY_HIGHLIGHT: Record<Locale, string> = { en: "Money", it: "Denaro", es: "Dinero", fr: "Montants", de: "Geld" };

    it.each(PAGES.flatMap(([name, Page, titles, product]) => LOCALES.map((locale) => [name, locale, Page, titles[locale], product ?? MONEY_HIGHLIGHT[locale]] as const)))("%s (%s) renders the translated title with the highlighted word", (_name, locale, Page, title, highlight) => {
        renderWithProviders(<Page lang={locale} />, { locale, withVersion: false });
        const heading = screen.getByRole("heading", { level: 1, name: title });
        expect(heading.querySelector("span")).toHaveTextContent(highlight);
    });

    it.each(LOCALES)("%s: exactly one separator between the LAN URL and the sentence after it", (locale) => {
        const { container } = renderWithProviders(<GettingStartedPage lang={locale} />, { locale, withVersion: false });
        const paragraph = [...container.querySelectorAll("p")].find((p) => p.querySelector("code")?.textContent === "http://192.168.0.193:5173");
        const text = paragraph?.textContent ?? "";
        expect(text).toMatch(locale === "it" ? /5173, ovvero / : /5173 [—–] \S/);
        expect(text).not.toMatch(/ {2}/);
    });
});

describe("Help role group is translatable", () => {
    it.each([
        ["en", "System"],
        ["it", "Sistema"],
        ["es", "Sistema"],
        ["fr", "Système"],
        ["de", "System"],
    ] as const)("%s labels the three role-scoped categories %s", (locale, label) => {
        const groups = getHelpText(locale)
            .corpus.filter((category) => ["logging-audit", "metrics-observability", "admin-management"].includes(category.id))
            .map((category) => category.roleGroup);
        expect(groups).toEqual([label, label, label]);
        expect(getHelpArticles(locale).categories.filter((category) => category.roleGroup === label)).toHaveLength(3);
    });
});

describe("count-dependent Data Purge sentences", () => {
    const names = (n: number) => Array.from({ length: n }, (_, i) => `T_${i}`);

    function purgeHook(rows: number, tables: number, extra: Partial<UseDataPurgeResult> = {}): UseDataPurgeResult {
        return {
            purgeModalOpen: true,
            purgeStep: 1,
            previewData: { requestedGroups: ["T_"], autoIncludedGroups: [], tables: names(tables).map((table) => ({ table, group: "T_", rowCount: 5 })), totalRows: rows, confirmPhrase: "PURGE", fidelityNotes: [] },
            closePurgeModal: () => {},
            ...extra,
        } as unknown as UseDataPurgeResult;
    }

    it.each(LOCALES.flatMap((locale) => [1, 2].map((count) => [locale, count] as const)))("%s with count %i", (locale, count) => {
        const text = getSystemAdminText(locale).dataPurge.components;
        const pick = <T,>(one: T, many: T) => (count === 1 ? one : many);
        const body = () => flat(document.body.textContent);
        const show = (ui: Parameters<typeof renderWithProviders>[0]) => {
            cleanup();
            renderWithProviders(ui, { locale, withVersion: false });
        };
        const n = { count };

        show(<TamperedRestoreAlert report={{ tamperedRowsRestoredUnsigned: count, perTable: [] }} text={text.restoreAlert} />);
        expect(body()).toContain(formatText(pick(text.restoreAlert.bodyOne, text.restoreAlert.bodyMany), n));

        show(<PurgeReportPanel mode="restore" report={{ totalResigned: count, perTable: [], tables: [] } as never} text={text.report} />);
        expect(body()).toContain(formatText(pick(text.report.resignedSummaryOne, text.report.resignedSummaryMany), n));

        show(<FidelityNoticePanel tablesGettingNewPks={names(count)} text={text.fidelity} />);
        expect(body()).toContain(flat(pick(text.fidelity.newPrimaryKeyBeforeOne, text.fidelity.newPrimaryKeyBeforeMany)));

        const stepper = text.purgeStepper;
        show(<PurgeStepperModal hook={purgeHook(count, count)} text={text} />);
        expect(body()).toContain(
            formatText(pick(stepper.irreversibleOne, stepper.irreversibleMany), {
                rows: formatText(pick(stepper.rowsOne, stepper.rowsMany), n),
                tables: formatText(pick(stepper.tablesOne, stepper.tablesMany), n),
            }),
        );

        show(<PurgeStepperModal hook={purgeHook(count, count, { purgeStep: 5, executing: true })} text={text} />);
        expect(body()).toContain(formatText(pick(stepper.purgingOne, stepper.purgingMany), n));

        const selector = text.purgeScopeSelector;
        const groups = names(count).map((group) => ({ group, tables: [], totalRows: 0, autoIncludes: [] }));
        show(<PurgeScopeSelector hook={{ scopeCatalogue: { groups }, scopesLoading: false, selectedGroups: names(count), autoIncludedGroupsPreview: [] } as unknown as UseDataPurgeResult} text={selector} />);
        expect(body()).toContain(formatText(pick(selector.selectedOne, selector.selectedMany), n));
        cleanup();
    });

    it.each(LOCALES)("%s keeps no bracketed plural in these sentences", (locale) => {
        const text = getSystemAdminText(locale).dataPurge.components;
        expect(JSON.stringify([text.restoreAlert, text.report, text.fidelity, text.purgeStepper, text.purgeScopeSelector])).not.toMatch(/\((s|es|n|en)\)|riga\/e|tabella\/e|selezionato\/i|\(e\)/);
    });
});
