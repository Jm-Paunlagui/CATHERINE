/**
 * lockExemptClose.test.jsx — every dialog/drawer close control must be lock-exempt so a user is
 * never trapped in a dialog during a server outage.
 */
import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import ProfileModal from "@/components/feedback/ProfileModal";
import { Drawer } from "@/components/ui/Drawer";
import { Gallery } from "@/components/ui/Gallery";
import Modal from "@/components/ui/Modal";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { present } from "@test/helpers/present";

const renderInEnglish = (ui: ReactElement) => render(<LocaleProvider locale="en" dict={getDictionary("en")}>{ui}</LocaleProvider>);
const closeButtons = () => screen.getAllByRole("button", { name: /^close/i });
const expectAllExempt = () => {
    const buttons = closeButtons();
    expect(buttons.length).toBeGreaterThan(0);
    for (const b of buttons) expect(b, b.getAttribute("aria-label") ?? undefined).toHaveAttribute("data-lock-exempt");
};

describe("close controls carry data-lock-exempt", () => {
    it("ProfileModal", () => {
        renderInEnglish(<ProfileModal open onClose={() => {}} user={{ firstName: "Juan", lastName: "Dela Cruz", role: "USER" }} />);
        expectAllExempt();
    });

    it("Modal header close", () => {
        renderInEnglish(
            <Modal open onClose={() => {}} title="M">
                <p>x</p>
            </Modal>,
        );
        expectAllExempt();
    });

    it("Gallery lightbox close", async () => {
        const user = userEvent.setup();
        renderInEnglish(<Gallery images={[{ src: "a.png", alt: "first" }]} />);
        await user.click(screen.getByAltText("first"));
        // The lightbox close is the icon-only button positioned top-right; it has no accessible name of its own.
        const lightbox = present(present(screen.getAllByAltText("first").at(-1), "lightbox image").parentElement, "lightbox");
        const close = lightbox.querySelector(":scope > button");
        expect(close).not.toBeNull();
        expect(close).toHaveAttribute("data-lock-exempt");
    });

    it("Drawer header close", () => {
        renderInEnglish(
            <Drawer open onClose={() => {}} title="D">
                <p>x</p>
            </Drawer>,
        );
        expectAllExempt();
    });
});
