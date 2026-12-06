/**
 * useRowEnterAnimation: arming gate (mount + first real size, each + two frames), the per-frame budget
 * (ROW_ENTER_MAX_PER_FRAME) and its reset on the NEXT frame, seen-key bookkeeping, animationend cleanup,
 * and frame cancellation on unmount. Frames are driven manually so "next frame" is exact.
 */
import { fireEvent, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ROW_ENTER_ATTR } from "@/assets/styles/pre-set-styles";
import { ROW_ENTER_MAX_PER_FRAME } from "@/components/ui/table/tableVirtual";
import { useRowEnterAnimation } from "@/components/ui/table/useRowEnterAnimation";
import { installManualFrames, type ManualFrames } from "@test/helpers/manualFrames";

let frames: ManualFrames;
beforeEach(() => {
    frames = installManualFrames();
});
afterEach(() => frames.restore());

let seq = 0;
const row = (key = `k${(seq += 1)}`): HTMLElement => {
    const tr = document.createElement("tr");
    tr.dataset.rowKey = key;
    return tr;
};
const animated = (els: HTMLElement[]): number => els.filter((el) => el.hasAttribute(ROW_ENTER_ATTR)).length;

/** Mounts the hook, reports a real size, and runs the two arming frames. */
function armedHook() {
    const hook = renderHook(() => useRowEnterAnimation());
    hook.result.current.notifyRect();
    frames.flush();
    frames.flush();
    return hook;
}

describe("useRowEnterAnimation arming", () => {
    it("never animates before the scroller reported a real size", () => {
        const { result } = renderHook(() => useRowEnterAnimation());
        frames.flush();
        frames.flush();
        const el = row();
        result.current.markEnter(el);
        expect(el.hasAttribute(ROW_ENTER_ATTR)).toBe(false);
    });

    it("needs two frames after notifyRect, and a repeated notifyRect does not re-arm", () => {
        const { result } = renderHook(() => useRowEnterAnimation());
        result.current.notifyRect();
        frames.flush();
        const early = row();
        result.current.markEnter(early);
        expect(early.hasAttribute(ROW_ENTER_ATTR)).toBe(false);
        frames.flush();
        result.current.notifyRect(); // already known: no new arming frames
        expect(frames.pending()).toEqual([]);
        const late = row();
        result.current.markEnter(late);
        expect(late.hasAttribute(ROW_ENTER_ATTR)).toBe(true);
    });

    it("rows seen before arming never animate later (initial batch / scroll back)", () => {
        const { result } = renderHook(() => useRowEnterAnimation());
        const first = row("same");
        result.current.markEnter(first);
        result.current.notifyRect();
        frames.flush();
        frames.flush();
        const remount = row("same");
        result.current.markEnter(remount);
        expect(remount.hasAttribute(ROW_ENTER_ATTR)).toBe(false);
    });

    it("ignores elements without a data-row-key", () => {
        const { result } = armedHook();
        const el = document.createElement("tr");
        result.current.markEnter(el);
        expect(el.hasAttribute(ROW_ENTER_ATTR)).toBe(false);
    });
});

describe("useRowEnterAnimation per-frame budget", () => {
    it(`animates at most ${ROW_ENTER_MAX_PER_FRAME} new rows in one frame, then the budget resets on the next frame`, () => {
        const { result } = armedHook();
        const burst1 = Array.from({ length: ROW_ENTER_MAX_PER_FRAME + 6 }, () => row());
        for (const el of burst1) result.current.markEnter(el);
        expect(animated(burst1)).toBe(ROW_ENTER_MAX_PER_FRAME);
        expect(burst1.slice(ROW_ENTER_MAX_PER_FRAME).every((el) => !el.hasAttribute(ROW_ENTER_ATTR))).toBe(true);

        // Same frame: still exhausted.
        const sameFrame = row();
        result.current.markEnter(sameFrame);
        expect(sameFrame.hasAttribute(ROW_ENTER_ATTR)).toBe(false);

        // Exactly one reset frame was scheduled for the whole burst.
        expect(frames.pending()).toHaveLength(1);
        frames.flush();

        const burst2 = Array.from({ length: ROW_ENTER_MAX_PER_FRAME + 6 }, () => row());
        for (const el of burst2) result.current.markEnter(el);
        expect(animated(burst2)).toBe(ROW_ENTER_MAX_PER_FRAME);
    });

    it("rows that were over budget are recorded as seen and never animate on a later mount", () => {
        const { result } = armedHook();
        const keys = Array.from({ length: ROW_ENTER_MAX_PER_FRAME + 1 }, (_, i) => `b${i}`);
        for (const k of keys) result.current.markEnter(row(k));
        frames.flush();
        const again = row(keys[keys.length - 1]);
        result.current.markEnter(again);
        expect(again.hasAttribute(ROW_ENTER_ATTR)).toBe(false);
    });
});

describe("useRowEnterAnimation cleanup", () => {
    it("removes the attribute on its own animationend, not on a bubbled child animation", () => {
        const { result } = armedHook();
        const el = row();
        const child = document.createElement("td");
        el.appendChild(child);
        result.current.markEnter(el);
        fireEvent.animationEnd(child);
        expect(el.hasAttribute(ROW_ENTER_ATTR)).toBe(true);
        fireEvent.animationEnd(el);
        expect(el.hasAttribute(ROW_ENTER_ATTR)).toBe(false);
        // Listener removed: setting the attribute again is not cleared by another animationend.
        el.setAttribute(ROW_ENTER_ATTR, "");
        fireEvent.animationEnd(el);
        expect(el.hasAttribute(ROW_ENTER_ATTR)).toBe(true);
    });

    it("unmount before arming cancels the pending arming frames", () => {
        const { result, unmount } = renderHook(() => useRowEnterAnimation());
        result.current.notifyRect();
        const pending = frames.pending();
        expect(pending.length).toBeGreaterThan(0);
        unmount();
        expect(frames.pending()).toEqual([]);
        for (const id of pending) expect(frames.cancelled).toContain(id);
    });

    it("unmount mid-burst cancels the budget-reset frame and disarms", () => {
        const { result, unmount } = armedHook();
        result.current.markEnter(row());
        const budgetFrame = frames.pending()[0];
        expect(budgetFrame).toBeDefined();
        unmount();
        expect(frames.cancelled).toContain(budgetFrame);
        expect(frames.pending()).toEqual([]);
        const after = row();
        result.current.markEnter(after);
        expect(after.hasAttribute(ROW_ENTER_ATTR)).toBe(false);
    });
});
