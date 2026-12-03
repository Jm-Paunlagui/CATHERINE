import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { renderWithProviders } from "@test/helpers/renderWithProviders";
import type { Locale } from "@/i18n/config";
import { ErrorRoutePage } from "@/views/errors/ErrorRoute.page";
import { SignatureMismatch } from "@/views/errors/ClientErrorResponses";
import { getErrorServiceText } from "@/views/errors/i18n";
import { resetErrorPagePayloadCache, stashErrorPagePayload } from "@/utils/storage";
import csrfService from "@/lib/security/CsrfService";

const locales: readonly Locale[] = ["en", "it", "es", "fr", "de"];

beforeEach(() => {
    sessionStorage.clear();
    resetErrorPagePayloadCache();
});

afterEach(() => {
    cleanup();
    csrfService.clearToken();
    sessionStorage.clear();
    resetErrorPagePayloadCache();
});

describe("422 ErrorRoutePage signature-mismatch copy", () => {
    it.each(locales)("%s passes and renders all localized common-cause strings", (locale) => {
        const copy = getErrorServiceText(locale).signatureMismatch;

        renderWithProviders(<ErrorRoutePage code={422} lang={locale} View={SignatureMismatch} />, { locale });

        expect(screen.getByText(copy.commonCausesTitle)).toBeInTheDocument();
        expect(screen.getByText(copy.payloadModified)).toBeInTheDocument();
        expect(screen.getByText(copy.signingKeyMismatch)).toBeInTheDocument();
        expect(screen.getByText(copy.expiredOrReusedToken)).toBeInTheDocument();
        expect(screen.getByText(copy.bodyFieldMismatch)).toBeInTheDocument();
    });

    it("keeps the stashed server title and subtitle above route defaults", () => {
        stashErrorPagePayload({
            code: 422,
            title: "Server signature title",
            message: "Server signature explanation",
            requestId: "signature-422-test",
        });

        renderWithProviders(<ErrorRoutePage code={422} lang="fr" View={SignatureMismatch} />, { locale: "fr" });

        expect(screen.getByText("Server signature title")).toBeInTheDocument();
        expect(screen.getByText("Server signature explanation")).toBeInTheDocument();
    });
});
