import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import CodeBlock from "@/components/shared/DocsPage/CodeBlock";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";

describe("CodeBlock localized copy action", () => {
    const clipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, "clipboard");

    afterEach(() => {
        vi.useRealTimers();
        if (clipboardDescriptor) Object.defineProperty(navigator, "clipboard", clipboardDescriptor);
        else Reflect.deleteProperty(navigator, "clipboard");
    });

    it("uses locale-provided labels and resets after a successful clipboard write", async () => {
        vi.useFakeTimers();
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
        const dictionary = getDictionary("fr");

        render(
            <LocaleProvider locale="fr" dict={dictionary}>
                <CodeBlock>{`  const answer = 42;  `}</CodeBlock>
            </LocaleProvider>,
        );

        const button = screen.getByRole("button", { name: dictionary.docs.copy });
        expect(button).toHaveTextContent(dictionary.docs.copy);

        await act(async () => {
            fireEvent.click(button);
            await Promise.resolve();
        });
        expect(writeText).toHaveBeenCalledWith("const answer = 42;");
        expect(button).toHaveTextContent(dictionary.docs.copied);
        expect(button).toHaveAccessibleName(dictionary.docs.copy);

        act(() => {
            vi.advanceTimersByTime(2000);
        });
        expect(button).toHaveTextContent(dictionary.docs.copy);
    });
});
