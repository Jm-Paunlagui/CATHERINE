/**
 * toggle.test.tsx — Toggle thumb geometry (P9, WU-7).
 *
 * jsdom has no layout, so assert the class arithmetic: track width - thumb width must be
 * covered by 2 x inset + one translation step, leaving equal gaps at both ends.
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Toggle } from "@/components/forms/Toggle";

/** Tailwind spacing steps in px (0.25 rem scale, 4 px base) for the classes used by Toggle. */
const px = (n: number): number => n * 4;
const num = (cls: string, re: RegExp): number => {
    const m = re.exec(cls);
    if (!m?.[1]) throw new Error(`no match ${re} in ${cls}`);
    return parseFloat(m[1]);
};

function thumbOf(size: "sm" | "md" | "lg") {
    render(<Toggle size={size} checked={false} />);
    const sw = screen.getByRole("switch");
    const thumb = sw.firstElementChild as HTMLElement;
    return { sw, thumb };
}

describe("Toggle thumb centring", () => {
    it.each(["sm", "md", "lg"] as const)("%s: equal gap at both ends", (size) => {
        const { sw, thumb } = thumbOf(size);
        const track = px(num(sw.className, /(?:^|\s)w-(\d+)(?:\s|$)/));
        const thumbW = px(num(thumb.className, /(?:^|\s)w-(\d+)(?:\s|$)/));
        const inset = px(num(thumb.className, /(?:^|\s)mx-([\d.]+)(?:\s|$)/));

        // Checked state translation, read from a second render.
        const { unmount } = render(<Toggle size={size} checked />);
        const checkedThumb = screen.getAllByRole("switch").at(-1)?.firstElementChild as HTMLElement;
        const travel = px(num(checkedThumb.className, /translate-x-(\d+)/));
        unmount();

        const leftGap = inset;
        const rightGap = track - (inset + travel + thumbW);
        expect(rightGap).toBe(leftGap);
    });

    it("sm uses the smaller 2 px inset (was 4 px, leaving 0 px on the right)", () => {
        expect(thumbOf("sm").thumb.className).toContain("mx-0.5");
    });
});
