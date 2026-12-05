import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EmailFailureModal } from "@/components/shared/EmailFailureModal/EmailFailureModal";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { formatText } from "@/i18n/format";

function renderModal(locale: Locale, props: React.ComponentProps<typeof EmailFailureModal>) {
    return render(
        <LocaleProvider locale={locale} dict={getDictionary(locale)}>
            <EmailFailureModal {...props} />
        </LocaleProvider>,
    );
}

describe("Email failure modal localization and behavior", () => {
    it("preserves empty and nonempty recipient states, singular/plural counts, and caller data", () => {
        const copy = getDictionary("en").emailFailure;
        const onDismiss = vi.fn();
        const { rerender } = renderModal("en", { open: true, onDismiss });
        expect(screen.getByText(copy.emptyState)).toBeInTheDocument();

        rerender(
            <LocaleProvider locale="en" dict={getDictionary("en")}>
                <EmailFailureModal
                    open
                    onDismiss={onDismiss}
                    smtpCause="SMTP rejected message"
                    requestId="req-123"
                    items={[
                        { subject: "First subject", recipient: "one@example.test", cause: "Recipient-specific cause", emailPayload: { subject: "Payload subject", accountName: "Ada" } },
                        { subject: "Second subject", recipient: "two@example.test", emailPayload: { referenceCode: "REF-42" } },
                    ]}
                />
            </LocaleProvider>,
        );
        expect(screen.getByText(formatText(copy.recipientCountMany, { count: 2 }))).toBeInTheDocument();
        expect(screen.getByText("First subject")).toBeInTheDocument();
        expect(screen.getByText("Second subject")).toBeInTheDocument();
        expect(screen.getByText("Ada")).toBeInTheDocument();
        expect(screen.getByText("REF-42")).toBeInTheDocument();
        expect(screen.getByText("Recipient-specific cause")).toBeInTheDocument();
        expect(screen.getByText(formatText(copy.warning, { cause: "SMTP rejected message" }))).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Request ID: req-123" })).toBeInTheDocument();

        rerender(
            <LocaleProvider locale="en" dict={getDictionary("en")}>
                <EmailFailureModal open onDismiss={onDismiss} items={[{ recipient: "only@example.test" }]} />
            </LocaleProvider>,
        );
        expect(screen.getByText(formatText(copy.recipientCountOne, { count: 1 }))).toBeInTheDocument();
    });

    it("localizes modal copy, does not dismiss from Escape/backdrop, and dismisses only on confirmation", () => {
        const onDismiss = vi.fn();
        renderModal("de", { open: true, onDismiss });
        const copy = getDictionary("de").emailFailure;
        expect(screen.getByRole("heading", { name: copy.heading })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: copy.confirmButton })).toBeInTheDocument();
        expect(onDismiss).not.toHaveBeenCalled();

        fireEvent.keyDown(document, { key: "Escape" });
        expect(screen.getByRole("dialog")).toBeInTheDocument();
        expect(onDismiss).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole("dialog"));
        expect(screen.getByRole("dialog")).toBeInTheDocument();
        expect(onDismiss).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole("button", { name: copy.confirmButton }));
        expect(onDismiss).toHaveBeenCalledOnce();
    });
});
