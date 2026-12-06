/**
 * useRowEnterAnimation — plays the one-shot row enter animation (ROW_ENTER_ATTR) the FIRST time a
 * virtual row key is seen, never for the initial render batch and never for re-mounts of a row
 * that was already seen (scrolling back up).
 *
 * The attribute is set imperatively from the row's ref callback (never via className) so React
 * re-renders cannot strip or replay it. At most ROW_ENTER_MAX_PER_FRAME rows animate per animation
 * frame so a long jump-scroll does not trigger hundreds of simultaneous animations.
 *
 * Arming: the hook only starts animating after (a) mount, and (b) the scroller reported its first REAL
 * size (`notifyRect`), each followed by two animation frames — so rows TanStack adds in its post-mount
 * range correction (tall scroller, hidden tab revealed later) never animate. The attribute is removed on
 * `animationend` so a node that React moves cannot replay the animation.
 *
 * Time O(1) per call; space O(distinct row keys seen).
 */

import { useEffect, useRef } from "react";
import { ROW_ENTER_ATTR } from "@/assets/styles/pre-set-styles";
import { ROW_ENTER_MAX_PER_FRAME } from "@/components/ui/table/tableVirtual";

/** Return value of {@link useRowEnterAnimation}. */
export interface RowEnterAnimation {
    /** Call from a row ref; the row needs `data-row-key`. */
    markEnter: (el: HTMLElement) => void;
    /** Call when the scroller reports its first real (non-zero) size. */
    notifyRect: () => void;
}

/**
 * @returns {RowEnterAnimation}
 */
export function useRowEnterAnimation(): RowEnterAnimation {
    const seenRef = useRef<Set<string>>(new Set());
    const armedRef = useRef(false);
    const budgetRef = useRef<{ count: number; frame: number }>({ count: 0, frame: 0 });
    // mounted/rect gate arming; armFrame holds the pending (double) rAF ids so cleanup can cancel them.
    const gateRef = useRef<{ mounted: boolean; rect: boolean; frames: number[] }>({ mounted: false, rect: false, frames: [] });

    const scheduleArm = (): void => {
        const gate = gateRef.current;
        for (const f of gate.frames) cancelAnimationFrame(f);
        gate.frames = [];
        const first = requestAnimationFrame(() => {
            const second = requestAnimationFrame(() => {
                if (gate.mounted && gate.rect) armedRef.current = true;
            });
            gate.frames.push(second);
        });
        gate.frames.push(first);
    };

    useEffect(() => {
        const gate = gateRef.current;
        const budget = budgetRef.current;
        gate.mounted = true;
        scheduleArm();
        return () => {
            gate.mounted = false;
            armedRef.current = false;
            for (const f of gate.frames) cancelAnimationFrame(f);
            gate.frames = [];
            if (budget.frame) cancelAnimationFrame(budget.frame);
            budget.frame = 0;
        };
    }, []);

    const notifyRect = (): void => {
        const gate = gateRef.current;
        if (gate.rect) return;
        gate.rect = true;
        if (gate.mounted) scheduleArm();
    };

    const markEnter = (el: HTMLElement): void => {
        const key = el.dataset.rowKey;
        if (key === undefined) return;
        const seen = seenRef.current;
        const first = !seen.has(key);
        // Always record: StrictMode calls ref callbacks twice and must not animate the initial rows.
        seen.add(key);
        if (!armedRef.current || !first) return;

        const budget = budgetRef.current;
        if (budget.count >= ROW_ENTER_MAX_PER_FRAME) return;
        el.setAttribute(ROW_ENTER_ATTR, "");
        // Drop the attribute once OUR animation ends (ignore bubbled child animations) so a moved node cannot replay.
        const onEnd = (e: Event): void => {
            if (e.target !== el) return;
            el.removeAttribute(ROW_ENTER_ATTR);
            el.removeEventListener("animationend", onEnd);
        };
        el.addEventListener("animationend", onEnd);
        budget.count += 1;
        if (budget.count === 1) {
            budget.frame = requestAnimationFrame(() => {
                budget.count = 0;
                budget.frame = 0;
            });
        }
    };

    return { markEnter, notifyRect };
}
