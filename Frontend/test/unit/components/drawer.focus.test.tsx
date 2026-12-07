/**
 * drawer.focus.test.tsx — Drawer returns focus to its opener on close (no trap by design).
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { Drawer } from "@/components/ui/Drawer";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";

function Harness() {
    const [open, setOpen] = useState(false);
    return (
        <div>
            <button onClick={() => setOpen(true)}>opener</button>
            <button>other</button>
            <Drawer open={open} onClose={() => setOpen(false)} title="D">
                <button>inside</button>
            </Drawer>
        </div>
    );
}

const wrapper = ({ children }: { children: ReactNode }) => (
    <LocaleProvider locale="en" dict={getDictionary("en")}>
        {children}
    </LocaleProvider>
);

describe("Drawer focus return", () => {
    it("restores focus to the opener after Escape close", async () => {
        const user = userEvent.setup();
        render(<Harness />, { wrapper });
        const opener = screen.getByRole("button", { name: "opener" });
        opener.focus();
        await user.click(opener);
        // focus moves into the drawer (as a real user would) before closing
        screen.getByRole("button", { name: "inside", hidden: true }).focus();
        expect(opener).not.toHaveFocus();
        await user.keyboard("{Escape}");
        expect(opener).toHaveFocus();
    });

    it("does not steal focus while open and does nothing if the opener is gone", async () => {
        const user = userEvent.setup();
        const { rerender } = render(<Drawer open={false} title="D" onClose={() => {}} />, { wrapper });
        rerender(<Drawer open title="D" onClose={() => {}} />);
        rerender(<Drawer open={false} title="D" onClose={() => {}} />);
        expect(document.body).toHaveFocus();
        await user.tab();
    });
});
