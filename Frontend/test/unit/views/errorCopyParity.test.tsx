import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { NotFoundScreen } from "@/app/providers/NotFoundScreen";
import { getAllDictionaries } from "@/i18n/dictionaries";
import enUS from "@/i18n/dictionaries/en-US";
import { getErrorServiceText } from "@/views/errors/i18n";
import { ErrorRoutePage } from "@/views/errors/ErrorRoute.page";
import { errorArt } from "@/views/errors/art";
import {
    BadRequest,
    InvalidToken,
    LoginTimeOut,
    PageNotFound,
    ServiceUnavailable,
    SignatureMismatch,
    TooManyRequests,
    Unauthorized,
} from "@/views/errors/ClientErrorResponses";
import { resetErrorPagePayloadCache } from "@/utils/storage";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

const ERROR_PAGES = [
    { code: 400, View: BadRequest },
    { code: 401, View: Unauthorized },
    { code: 404, View: PageNotFound },
    { code: 422, View: SignatureMismatch },
    { code: 429, View: TooManyRequests },
    { code: 440, View: LoginTimeOut },
    { code: 498, View: InvalidToken },
    { code: 523, View: ServiceUnavailable },
] as const;

beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    resetErrorPagePayloadCache();
});

describe("error copy localization", () => {
    it.each(ERROR_PAGES)("keeps $code client defaults aligned with en-US", ({ code, View }) => {
        const copy = enUS.errors[code];
        const serviceText = code === 429 || code === 523 ? getErrorServiceText("en-US") : undefined;
        renderWithProviders(<View serviceText={serviceText} />, { route: "/page-not-found", withVersion: false });

        expect(screen.getByText(copy.title)).toBeInTheDocument();
        expect(screen.getByText(copy.subtitle)).toBeInTheDocument();
        expect(screen.getByText(enUS.errors.caption)).toBeInTheDocument();
        expect(screen.getByRole("link", { name: copy.cta })).toBeInTheDocument();
    });

    it("renders localized German copy through the server route shell", () => {
        const copy = getAllDictionaries().de.errors[404];
        renderWithProviders(<ErrorRoutePage code={404} lang="de" View={PageNotFound} />, {
            route: "/de/page-not-found",
            locale: "de",
            withVersion: false,
        });
        expect(screen.getByText(copy.title)).toBeInTheDocument();
        expect(screen.getByText(copy.subtitle)).toBeInTheDocument();
        expect(screen.getByRole("link", { name: copy.cta })).toBeInTheDocument();
        expect(screen.getByText(getAllDictionaries().de.errors.caption)).toBeInTheDocument();
    });

    it.each([429, 523] as const)("passes German extended copy to the %s server route", (code) => {
        const View = ERROR_PAGES.find((page) => page.code === code)?.View;
        if (!View) throw new Error(`Missing error view ${code}`);
        const serviceCopy = getErrorServiceText("de");
        renderWithProviders(<ErrorRoutePage code={code} lang="de" View={View} />, {
            route: `/de/${code === 429 ? "too-many-requests" : "service-is-currently-unavailable"}`,
            locale: "de",
            withVersion: false,
        });

        const extended = code === 429 ? serviceCopy.tooManyRequests.waiting.title : serviceCopy.serviceUnavailable.kicker;
        expect(screen.getByText(extended)).toBeInTheDocument();
    });

    it("renders server-provided art on the global 404 screen", () => {
        const { container } = renderWithProviders(
            <NotFoundScreen dictionaries={getAllDictionaries()} art={errorArt(404)} />,
            { route: "/de/nope/", locale: "de", withVersion: false },
        );

        expect(container.querySelectorAll('.w-72[aria-hidden="true"]')).toHaveLength(2);
        expect(screen.getByRole("link", { name: getAllDictionaries().de.errors[404].cta })).toBeInTheDocument();
    });

    it("keeps no-prop NotFoundScreen usable by existing client-only callers", () => {
        renderWithProviders(<NotFoundScreen dictionaries={getAllDictionaries()} />, {
            route: "/de/nope/",
            locale: "de",
            withVersion: false,
        });

        expect(screen.getByText(getAllDictionaries().de.errors[404].title)).toBeInTheDocument();
    });
});
