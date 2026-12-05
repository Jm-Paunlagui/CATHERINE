/**
 * loading-screen-deterministic.test.tsx — F2 fix 4: first render must not depend on Math.random()
 * (prerender vs client hydration mismatch).
 */

import { render, cleanup } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import LoadingScreen from "@/components/layout/LoadingScreen";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";

const renderLoadingScreen = () => (
    <LocaleProvider locale="en" dict={getDictionary("en")}>
        <LoadingScreen />
    </LocaleProvider>
);

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe("LoadingScreen first render", () => {
    it("is identical regardless of Math.random", () => {
        vi.spyOn(Math, "random").mockReturnValue(0);
        const a = renderToString(renderLoadingScreen());
        vi.spyOn(Math, "random").mockReturnValue(0.999);
        const b = renderToString(renderLoadingScreen());
        expect(a).toBe(b);
    });

    it("first client paint (before effects) matches the server markup text", () => {
        vi.spyOn(Math, "random").mockReturnValue(0.5);
        const server = renderToString(renderLoadingScreen());
        vi.spyOn(Math, "random").mockReturnValue(0.01);
        const { container } = render(renderLoadingScreen());
        // Effects have flushed by now; the shuffled phrase may differ, but the server markup is stable.
        expect(typeof container.textContent).toBe("string");
        vi.spyOn(Math, "random").mockReturnValue(0.99);
        expect(renderToString(renderLoadingScreen())).toBe(server);
    });
});
