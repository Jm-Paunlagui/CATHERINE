/**
 * manualFrames.ts — a deterministic requestAnimationFrame / cancelAnimationFrame pair.
 *
 * Callbacks queue until `flush()` runs exactly one frame (callbacks scheduled DURING a frame wait for the
 * next one, as in a browser). `pending()` lists ids that were requested but neither run nor cancelled.
 */
import { vi } from "vitest";

export interface ManualFrames {
    /** Runs every callback queued before this call (one frame). Returns how many ran. */
    flush: () => number;
    /** Ids requested but not yet run or cancelled. */
    pending: () => number[];
    /** Every id passed to cancelAnimationFrame. */
    cancelled: number[];
    restore: () => void;
}

/**
 * @returns {ManualFrames}
 */
export function installManualFrames(): ManualFrames {
    let next = 0;
    const queue = new Map<number, FrameRequestCallback>();
    const cancelled: number[] = [];

    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback): number => {
        next += 1;
        queue.set(next, cb);
        return next;
    });
    vi.stubGlobal("cancelAnimationFrame", (id: number): void => {
        cancelled.push(id);
        queue.delete(id);
    });

    return {
        flush: () => {
            const batch = [...queue];
            queue.clear();
            for (const [, cb] of batch) cb(performance.now());
            return batch.length;
        },
        pending: () => [...queue.keys()],
        cancelled,
        restore: () => vi.unstubAllGlobals(),
    };
}
