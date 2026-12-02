/**
 * return-to → typed Link: a stashed "where was the user" value only reaches an <a href> through
 * `sanitizeReturnTo` (SafeReturnTo brand), and the locale-aware Link must keep whatever passes
 * same-origin and under the active locale.
 *
 * CWE-601 (open redirect), CWE-20 (control characters / length), CWE-22-style dot-segment smuggling
 * into blocked routes.
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { Link, MemoryNavigationProvider } from "@/lib/navigation";
import { RETURN_TO_MAX_LENGTH, sanitizeReturnTo } from "@/utils/returnTo";

const ORIGIN = "https://app.example";

const HOSTILE: ReadonlyArray<[string, unknown]> = [
    ["protocol-relative", "//evil.com/x"],
    ["slash-backslash", "/\\evil.com"],
    ["backslash pair", "\\\\evil.com"],
    ["absolute URL", "https://evil.com/x"],
    ["javascript: URL", "javascript:alert(1)"],
    ["tab in path", "/dash\tboard"],
    ["NUL in path", "/dashboard\u0000"],
    ["DEL in path", "/dashboard\u007f"],
    ["malformed escape", "/%E0%A4%A"],
    ["too long", `/${"a".repeat(RETURN_TO_MAX_LENGTH)}`],
    ["empty", ""],
    ["non-string", { toString: () => "/dashboard" }],
    ["auth (case-folded)", "/AUTH"],
    ["auth (percent-encoded)", "/%61uth/login"],
    ["auth via dot segments", "/dashboard/../auth"],
    ["logout via ./", "/./user/logout"],
    ["error page via encoded dots", "/home/%2e%2e/too-many-requests"],
    ["error page sub-path", "/service-is-currently-unavailable/x"],
];

const ACCEPTED = ["/dashboard", "/system/data-purge?page=3#top", "/about/help?category=a%2Fb", "/dashboard/..//evil.com", "/home/%2f%2fevil.com"];

function renderLink(to: NonNullable<ReturnType<typeof sanitizeReturnTo>>) {
    render(
        <LocaleProvider locale="de" dict={getDictionary("de")}>
            <MemoryNavigationProvider initialEntries={["/de/home/"]}>
                <Link to={to}>back</Link>
            </MemoryNavigationProvider>
        </LocaleProvider>,
    );
    return screen.getByRole("link", { name: "back" }).getAttribute("href") ?? "";
}

describe("sanitizeReturnTo rejects hostile stashes", () => {
    it.each(HOSTILE)("%s → null", (_label, value) => {
        expect(sanitizeReturnTo(value)).toBeNull();
    });

    it("accepts the longest allowed value and nothing longer", () => {
        const max = `/${"a".repeat(RETURN_TO_MAX_LENGTH - 1)}`;
        expect(sanitizeReturnTo(max)).toBe(max);
        expect(sanitizeReturnTo(`${max}a`)).toBeNull();
    });
});

describe("typed Link keeps every accepted return-to same-origin under the active locale", () => {
    it.each(ACCEPTED)("%s", (value) => {
        const safe = sanitizeReturnTo(value);
        expect(safe).toBe(value);
        if (safe === null) return;

        const href = renderLink(safe);
        expect(href.startsWith("/de/")).toBe(true);
        expect(href.startsWith("//")).toBe(false);
        const resolved = new URL(href, ORIGIN);
        expect(resolved.origin).toBe(ORIGIN);
        expect(resolved.pathname.startsWith("/de/")).toBe(true);
    });
});
