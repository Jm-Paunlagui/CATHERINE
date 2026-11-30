/**
 * LocaleProvider contract: the dictionary arrives as a prop; no bundled fallback.
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider, useDictionary, useLocale, useOptionalDictionary } from "@/i18n/LocaleProvider";

function Probe() {
    const dict = useDictionary();
    return (
        <output data-testid="probe">
            {useLocale()}|{dict.meta.title}
        </output>
    );
}

describe("LocaleProvider", () => {
    it("useDictionary throws without a provider", () => {
        const spy = vi.spyOn(console, "error").mockImplementation(() => {});
        expect(() => render(<Probe />)).toThrow(/no LocaleProvider mounted/);
        spy.mockRestore();
    });

    it("useLocale defaults to en-US and useOptionalDictionary is null without a provider", () => {
        function Bare() {
            return (
                <output data-testid="bare">
                    {useLocale()}|{String(useOptionalDictionary())}
                </output>
            );
        }
        render(<Bare />);
        expect(screen.getByTestId("bare").textContent).toBe("en-US|null");
    });

    it("passes the dict prop through", () => {
        const dict = getDictionary("de");
        render(
            <LocaleProvider locale="de" dict={dict}>
                <Probe />
            </LocaleProvider>,
        );
        expect(screen.getByTestId("probe").textContent).toBe(`de|${dict.meta.title}`);
    });
});
