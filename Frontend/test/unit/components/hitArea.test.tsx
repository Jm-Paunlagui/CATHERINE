/**
 * hitArea.test.tsx — 44 px invisible touch targets (P10, WU-8).
 *
 * `hit-area` is an @utility whose ::after is positioned against the element, so every
 * user must be a real <button> that is already positioned (relative / absolute), must
 * never be Button (ripple overflow:hidden clips ::after), and must sit where the extra
 * target stays inside any overflow-hidden ancestor padding. jsdom has no layout, so the
 * checks are structural; the pixel proof is e2e/motion.spec.ts (P10).
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";

import ProfileModal from "@/components/feedback/ProfileModal";
import { Input } from "@/components/forms/Input";
import { SearchInput } from "@/components/forms/SearchInput";
import { Alert } from "@/components/ui/Alert";
import { Drawer } from "@/components/ui/Drawer";
import { Gallery } from "@/components/ui/Gallery";
import Modal from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";

const renderInEnglish = (ui: ReactElement) =>
    render(
        <LocaleProvider locale="en" dict={getDictionary("en")}>
            {ui}
        </LocaleProvider>,
    );

function hitAreas(): HTMLElement[] {
    return Array.from(document.body.querySelectorAll<HTMLElement>(".hit-area"));
}

function expectValidTargets(min = 1): void {
    const els = hitAreas();
    expect(els.length).toBeGreaterThanOrEqual(min);
    for (const el of els) {
        expect(el.tagName, "hit-area target must be a <button>").toBe("BUTTON");
        expect(/(^|\s)(relative|absolute|fixed|sticky)(\s|$)/.test(el.className), `positioned: ${el.className}`).toBe(true);
        // `relative` and `absolute` together would let the later utility silently win.
        expect(/(^|\s)relative(\s)/.test(el.className) && /(^|\s)absolute(\s)/.test(el.className)).toBe(false);
    }
}

describe("hit-area on small controls", () => {
    it("Modal close", () => {
        renderInEnglish(
            <Modal open onClose={() => {}} title="M">
                <p>x</p>
            </Modal>,
        );
        expectValidTargets();
        expect(screen.getByRole("button", { name: /^close/i }).className).toContain("hit-area");
    });

    it("Drawer close", () => {
        renderInEnglish(
            <Drawer open onClose={() => {}} title="D">
                <p>x</p>
            </Drawer>,
        );
        expectValidTargets();
    });

    it("Alert dismiss", () => {
        renderInEnglish(
            <Alert variant="info" dismissible>
                hi
            </Alert>,
        );
        expectValidTargets();
    });

    it("Input password reveal toggle", () => {
        renderInEnglish(<Input type="password" label="Pw" name="pw" value="" onChange={() => {}} />);
        expectValidTargets();
    });

    it("SearchInput clear button", () => {
        renderInEnglish(<SearchInput value="abc" onChange={() => {}} />);
        expectValidTargets();
    });

    it("Pagination buttons", () => {
        renderInEnglish(<Pagination page={2} totalPages={5} onChange={() => {}} />);
        expectValidTargets(3);
    });

    it("Gallery lightbox close", async () => {
        const user = userEvent.setup();
        renderInEnglish(<Gallery images={[{ src: "a.png", alt: "first" }]} />);
        await user.click(screen.getByAltText("first"));
        expectValidTargets();
    });

    it("ProfileModal close", () => {
        renderInEnglish(<ProfileModal open onClose={() => {}} user={{ firstName: "Juan", lastName: "Dela Cruz", role: "USER" }} />);
        expectValidTargets();
    });
});

describe("hit-area source rules", () => {
    const src = (rel: string): string => readFileSync(path.resolve(process.cwd(), "src", rel), "utf8");

    it.each(["components/ui/Datepicker.tsx", "components/shared/HelpAssistant/HelpAssistantPanel.tsx"])("%s: every hit-area class sits on a positioned <button>", (rel) => {
        const lines = src(rel).split("\n");
        const idx = lines.map((l, i) => (l.includes("hit-area") ? i : -1)).filter((i) => i >= 0);
        expect(idx.length).toBeGreaterThan(0);
        for (const i of idx) {
            const line = lines[i] ?? "";
            expect(line, `${rel}:${i + 1}`).toMatch(/<button/);
            expect(line, `${rel}:${i + 1}`).toMatch(/\brelative\b|\babsolute\b/);
        }
    });

    it("never on Button (ripple host clips ::after) — Button uses pointer-coarse:min-h-touch", () => {
        const button = src("components/ui/Button.tsx");
        expect(button).not.toContain("hit-area");
        expect(button).toContain("pointer-coarse:min-h-touch");
    });

    it("@utility hit-area is defined for coarse pointers against the touch token", () => {
        const css = src("assets/styles/index.css");
        const start = css.indexOf("@utility hit-area");
        expect(start).toBeGreaterThan(-1);
        const body = css.slice(start, start + 600);
        expect(body).toContain("@media (pointer: coarse)");
        expect(body).toContain("var(--spacing-touch)");
    });
});
