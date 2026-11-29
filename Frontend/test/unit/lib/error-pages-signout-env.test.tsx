/**
 * error-pages-signout-env.test.tsx — F2 fix 2 (CWE-613): 440/498 pages skip signout only in a
 * non-production build that is ALSO flagged NEXT_PUBLIC_ENV=development.
 */

import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import AuthMiddleware from "@/lib/auth/AuthMiddleware";
import csrfMiddleware from "@/lib/security/CsrfMiddleware";
import { renderWithProviders } from "@test/helpers/renderWithProviders";
import { InvalidToken, LoginTimeOut } from "@/views/errors/ClientErrorResponses";

const CASES = [
    { name: "LoginTimeOut", Component: LoginTimeOut },
    { name: "InvalidToken", Component: InvalidToken },
];

let signout: ReturnType<typeof vi.spyOn>;
let clearToken: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
    signout = vi.spyOn(AuthMiddleware, "signout").mockImplementation(() => {});
    clearToken = vi.spyOn(csrfMiddleware, "clearToken");
});

afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
});

describe.each(CASES)("$name signout gating", ({ Component }) => {
    it("skips signout in non-production with NEXT_PUBLIC_ENV=development", () => {
        vi.stubEnv("NODE_ENV", "test");
        vi.stubEnv("NEXT_PUBLIC_ENV", "development");
        renderWithProviders(<Component />);
        expect(signout).not.toHaveBeenCalled();
        expect(clearToken).toHaveBeenCalled();
    });

    it("signs out in production even when NEXT_PUBLIC_ENV=development", () => {
        vi.stubEnv("NODE_ENV", "production");
        vi.stubEnv("NEXT_PUBLIC_ENV", "development");
        renderWithProviders(<Component />);
        expect(signout).toHaveBeenCalledTimes(1);
        expect(clearToken).toHaveBeenCalled();
    });

    it("signs out in non-production when NEXT_PUBLIC_ENV is not development", () => {
        vi.stubEnv("NODE_ENV", "test");
        vi.stubEnv("NEXT_PUBLIC_ENV", "staging");
        renderWithProviders(<Component />);
        expect(signout).toHaveBeenCalledTimes(1);
    });
});
