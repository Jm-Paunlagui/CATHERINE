/**
 * motion.spec.ts — PROVES, in a real Chromium, the motion defects found in the
 * Apple-style motion audit (plans/apple-motion-implementation-plan.md, WU-0).
 *
 * Each check asserts the CORRECT behaviour. They were first written as expected failures to prove
 * each defect in a real browser, and every marker was removed as its work unit landed.
 *
 *   P12a  Drawer slide animates (transition list covers `translate`)
 *   P12b  Toggle thumb animates
 *   P12c  Button press (`scale`) animates
 *   P6    Circle skeleton keeps its round radius
 *   P9    Toggle sm thumb has equal gaps on both ends
 *   P10   Modal close button has a >= 44 px touch target on coarse pointers
 *   EXIT  Modal stays mounted (inert) while it animates out
 *   RM    prefers-reduced-motion swaps movement for a fade (entrances AND the modal exit)
 *
 * Harness: e2e/fixtures/motion-harness.tsx on :5174 (e2e/vite.harness.config.ts).
 */
import { expect, test, type Page } from "@playwright/test";

const HARNESS = "http://localhost:5174/e2e/fixtures/motion-harness.html";

async function mount(page: Page, id: string): Promise<void> {
    await page.goto(`${HARNESS}?c=${id}`);
    await page.waitForLoadState("networkidle");
}

/** Two frames: React flushes a discrete click synchronously, styles recalc on the next frame. */
async function twoFrames(page: Page): Promise<void> {
    await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
}

test.describe("motion proofs", () => {
    test("P12a Drawer slide runs a translate transition", async ({ page }) => {
        await mount(page, "drawer");
        const dialog = page.locator('[role="dialog"]');
        const before = await dialog.evaluate((el) => getComputedStyle(el).transitionProperty);
        await page.getByTestId("open-drawer").click();
        await twoFrames(page);
        const running = await dialog.evaluate((el) => el.getAnimations().map((a) => (a as CSSTransition).transitionProperty));
        expect(before, "transition list must include translate").toContain("translate");
        expect(running, "a translate transition must be running after open").toContain("translate");
    });

    test("P12b Toggle thumb runs a translate transition", async ({ page }) => {
        await mount(page, "toggle");
        const sw = page.getByTestId("toggle-md").getByRole("switch");
        await sw.click();
        await twoFrames(page);
        const running = await sw.locator("span").evaluate((el) => el.getAnimations().map((a) => (a as CSSTransition).transitionProperty));
        expect(running, "thumb must animate translate").toContain("translate");
    });

    test("P12c Button press runs a scale transition", async ({ page }) => {
        await mount(page, "button");
        const btn = page.getByTestId("btn-md");
        const box = await btn.boundingBox();
        if (!box) throw new Error("button has no box");
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await twoFrames(page);
        const running = await btn.evaluate((el) => el.getAnimations().map((a) => (a as CSSTransition).transitionProperty));
        await page.mouse.up();
        expect(running, "press must animate scale").toContain("scale");
    });

    test("P6 circle Skeleton keeps a round radius", async ({ page }) => {
        await mount(page, "skeleton");
        const radius = await page.getByTestId("skeleton-circle").locator("div").first().evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
        expect(radius, "40 px circle needs radius >= 20 px").toBeGreaterThanOrEqual(20);
    });

    test("P9 Toggle sm thumb has equal gaps at both ends", async ({ page }) => {
        await mount(page, "toggle");
        const sw = page.getByTestId("toggle-sm").getByRole("switch");
        const thumb = sw.locator("span");
        const gaps = async (): Promise<{ left: number; right: number }> => {
            await page.waitForFunction(() => document.getAnimations().length === 0);
            const t = await thumb.boundingBox();
            const s = await sw.boundingBox();
            if (!t || !s) throw new Error("no box");
            return { left: t.x - s.x, right: s.x + s.width - (t.x + t.width) };
        };
        const off = await gaps();
        await sw.click();
        const on = await gaps();
        expect(Math.abs(off.left - on.right), `off left gap ${off.left}, on right gap ${on.right}`).toBeLessThanOrEqual(0.5);
    });

    test("overlay exit: Modal stays mounted and inert while animating out", async ({ page }) => {
        await mount(page, "modal");
        await page.getByTestId("open-modal").click();
        const dialog = page.locator('[role="dialog"]');
        await expect(dialog).toBeVisible();
        await page.getByRole("button", { name: "Close" }).click();
        await page.waitForTimeout(50);
        await expect(dialog, "still mounted during exit").toHaveCount(1, { timeout: 500 });
        await expect(dialog).toHaveAttribute("inert", "");
        await expect(dialog, "removed within 400 ms").toHaveCount(0, { timeout: 400 });
    });

    test("RM reduced motion swaps entrance movement for a fade", async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await mount(page, "probe");
        const names = await page.evaluate(() =>
            ["animate-scale-in", "animate-scale-spring", "animate-bounce-in", "animate-fade-in-up", "animate-slide-up"].map((c) => {
                const el = document.querySelector(`[data-testid="probe-${c}"]`);
                return [c, el ? getComputedStyle(el).animationName : "missing"] as const;
            }),
        );
        for (const [cls, name] of names) expect(name, cls).toBe("fade-in");
    });
});

test.describe("reduced motion exit", () => {
    test("RM Modal exit still unmounts (animationend fires) and uses the fade-out animation", async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await mount(page, "modal");
        await page.getByTestId("open-modal").click();
        const dialog = page.locator('[role="dialog"]');
        await expect(dialog).toBeVisible();
        await page.getByRole("button", { name: "Close" }).click();
        await expect(dialog, "still mounted during the exit").toHaveCount(1);
        const names = await dialog.evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el.firstElementChild as Element).animationName]);
        expect(names, "overlay and panel exit animation names").toEqual(["fade-out", "fade-out"]);
        await expect(dialog, "unmounted after the fade").toHaveCount(0, { timeout: 400 });
    });
});

test.describe("coarse pointer", () => {
    test.use({ hasTouch: true, isMobile: true });

    test("P10 Modal close button has a >= 44 px touch target", async ({ page }) => {
        await mount(page, "modal");
        await page.getByTestId("open-modal").tap();
        const close = page.getByRole("button", { name: "Close" });
        await expect(close).toBeVisible();
        expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches), "touch emulation must be coarse").toBe(true);
        const box = await close.boundingBox();
        if (!box) throw new Error("close has no box");
        const hit = await close.evaluate((el, pt) => document.elementFromPoint(pt.x, pt.y) === el, { x: box.x + box.width / 2 + 20, y: box.y + box.height / 2 });
        expect(hit, "a point 20 px from the centre must hit the button").toBe(true);
    });
});
