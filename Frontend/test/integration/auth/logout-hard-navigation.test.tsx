/**
 * Integration — the Logout page calls the real logout endpoint (MSW), signs out
 * and finishes with a HARD navigation to /auth so every module singleton resets.
 */
import { screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import LogoutView from "@/features/auth/Logout.view";
import { getAuthText } from "@/features/auth/i18n";
import AuthService from "@/lib/auth/AuthService";
import { loginAs } from "@test/helpers/auth";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

const hardReplace = vi.hoisted(() => vi.fn());
vi.mock("@/lib/navigation/hard", async (orig) => ({ ...(await orig<typeof import("@/lib/navigation/hard")>()), hardReplace }));

afterEach(() => hardReplace.mockClear());

describe("Logout view", () => {
    it("clears the session hint and ends with hardReplace('/auth')", async () => {
        loginAs();
        const text = getAuthText("en-US");
        renderWithProviders(<LogoutView text={text.logout} hookText={text.hook} />, { route: "/user/logout" });
        expect(screen.getByText(/signing out/i)).toBeInTheDocument();

        await waitFor(() => expect(hardReplace).toHaveBeenCalledWith("/auth"));
        expect(hardReplace).toHaveBeenCalledTimes(1);
        expect(localStorage.getItem("user_session")).toBeNull();
        expect(await AuthService.isAuth()).toBe(false);
    });
});
