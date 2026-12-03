/**
 * hard.test.ts — locale-aware hard navigation helpers (`@/lib/navigation/hard`).
 *
 * These run outside React (HttpClient interceptors, CsrfGate, recovery timers),
 * so the only input is `window.location`. Two ways it is driven here:
 *
 *   - reads (`currentLocale`, `currentAppPath`, `localizeHref`): a same-origin
 *     `history.replaceState` sets the real jsdom pathname — nothing is stubbed;
 *   - writes (`hardReplace`, `hardAssign`): jsdom cannot perform a full-document
 *     navigation, and `window.location` is [Unforgeable], so the whole object is
 *     redefined with `replace` / `assign` spies (the same seam the reliability
 *     suite uses) and restored afterwards.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_LOCALE } from "@/i18n/config";
import { currentAppPath, currentAppPathWithSearch, currentLocale, hardAssign, hardReplace, localizeHref } from "@/lib/navigation/hard";

const REAL_LOCATION = window.location;
const START_URL = `${window.location.pathname}${window.location.search}`;

/** Point the real jsdom location at `url` (same origin). */
function at(url: string): void {
    window.history.replaceState(null, "", url);
}

/** Replace `window.location` with a spy-able stand-in at `pathname`. */
function stubLocation(pathname: string, search = "") {
    const replace = vi.fn<(url: string) => void>();
    const assign = vi.fn<(url: string) => void>();
    Object.defineProperty(window, "location", { value: { pathname, search, replace, assign }, writable: true, configurable: true });
    return { replace, assign };
}

afterEach(() => {
    Object.defineProperty(window, "location", { value: REAL_LOCATION, writable: true, configurable: true });
    at(START_URL);
});

describe("currentLocale", () => {
    it("falls back to the default locale when the URL has no locale segment", () => {
        at("/dashboard");
        expect(currentLocale()).toBe(DEFAULT_LOCALE);
    });

    it.each(["en-US", "en-PH", "de"] as const)("reads %s from the first path segment", (locale) => {
        at(`/${locale}/dashboard/`);
        expect(currentLocale()).toBe(locale);
    });

    it("does not treat a non-locale first segment as a locale", () => {
        at("/fr/dashboard/");
        expect(currentLocale()).toBe(DEFAULT_LOCALE);
    });
});

describe("currentAppPath", () => {
    it("strips the locale and the trailing slash", () => {
        at("/de/system/data-purge/");
        expect(currentAppPath()).toBe("/system/data-purge");
    });

    it("returns the path unchanged (minus trailing slash) when there is no locale", () => {
        at("/system/data-purge/");
        expect(currentAppPath()).toBe("/system/data-purge");
    });

    it("maps the bare locale root to '/'", () => {
        at("/en-PH/");
        expect(currentAppPath()).toBe("/");
    });

    it("never yields a protocol-relative path from a doubled slash (CWE-601)", () => {
        at("/de//evil.example/x/");
        expect(currentAppPath().startsWith("//")).toBe(false);
    });

    it("currentAppPathWithSearch keeps the query string", () => {
        at("/de/dashboard/?tab=2");
        expect(currentAppPathWithSearch()).toBe("/dashboard?tab=2");
    });
});

describe("localizeHref", () => {
    it("adds no prefix when the current URL has no locale", () => {
        at("/dashboard");
        expect(localizeHref("/too-many-requests")).toBe("/too-many-requests");
        expect(localizeHref("/dashboard?tab=2")).toBe("/dashboard?tab=2");
    });

    it("prefixes the current locale when the URL has one", () => {
        at("/de/dashboard/");
        expect(localizeHref("/too-many-requests")).toBe("/de/too-many-requests/");
        expect(localizeHref("/dashboard?tab=2")).toBe("/de/dashboard/?tab=2");
        expect(localizeHref("/")).toBe("/de/");
    });

    it("follows the locale of the CURRENT document, not a fixed default", () => {
        at("/en-PH/home/");
        expect(localizeHref("/login-timeout")).toBe("/en-PH/login-timeout/");
    });

    it("leaves absolute and protocol-relative URLs alone even under a locale", () => {
        at("/de/home/");
        expect(localizeHref("https://example.com/x")).toBe("https://example.com/x");
        expect(localizeHref("//evil.example/x")).toBe("//evil.example/x");
    });
});

describe("hardReplace / hardAssign", () => {
    it("hardReplace replaces with the bare app path when the URL has no locale", () => {
        const { replace, assign } = stubLocation("/dashboard");
        hardReplace("/login-timeout");
        expect(replace).toHaveBeenCalledTimes(1);
        expect(replace).toHaveBeenCalledWith("/login-timeout");
        expect(assign).not.toHaveBeenCalled();
    });

    it("hardReplace keeps the user in their locale", () => {
        const { replace } = stubLocation("/de/dashboard/");
        hardReplace("/service-is-currently-unavailable");
        expect(replace).toHaveBeenCalledWith("/de/service-is-currently-unavailable/");
    });

    it("hardAssign pushes (assign, not replace) the localized path", () => {
        const { replace, assign } = stubLocation("/en-PH/home/");
        hardAssign("/auth");
        expect(assign).toHaveBeenCalledWith("/en-PH/auth/");
        expect(replace).not.toHaveBeenCalled();
    });
});
