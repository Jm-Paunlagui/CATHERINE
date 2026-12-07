/**
 * Reliability: unmounting a virtualised <Table> (route change, tab switch) leaves nothing behind —
 * every ResizeObserver disconnected, every requested animation frame run or cancelled, and every
 * scroll/resize listener the table added to the scroller / window / document removed.
 * ResizeObserver (absent in jsdom) is a recording fake so its observe/disconnect calls are visible;
 * animation frames are manual so pending ones can be listed exactly.
 */
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";

import { Table, type TableColumn } from "@/components/ui/Table";
import { FakeResizeObserver, installFakeResizeObserver } from "@test/helpers/fakeResizeObserver";
import { installManualFrames, type ManualFrames } from "@test/helpers/manualFrames";
import { installVirtualViewport, scrollTo } from "@test/helpers/virtualViewport";

type Row = { id: number; name: string };
const columns: TableColumn<Row>[] = [
    { key: "id", label: "ID" },
    { key: "name", label: "Name" },
];
const makeRows = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ id: i, name: `row-${i}` }));

type Listener = EventListenerOrEventListenerObject | null;
interface Registration {
    target: EventTarget;
    type: string;
    listener: Listener;
}

let restoreViewport: () => void;
let restoreRo: () => void;
let frames: ManualFrames;
let addSpy: MockInstance<EventTarget["addEventListener"]>;
let removeSpy: MockInstance<EventTarget["removeEventListener"]>;

beforeEach(() => {
    restoreViewport = installVirtualViewport({ viewportPx: 600, rowPx: 49 });
    restoreRo = installFakeResizeObserver();
    frames = installManualFrames();
    addSpy = vi.spyOn(EventTarget.prototype, "addEventListener");
    removeSpy = vi.spyOn(EventTarget.prototype, "removeEventListener");
});
afterEach(() => {
    addSpy.mockRestore();
    removeSpy.mockRestore();
    frames.restore();
    restoreRo();
    restoreViewport();
});

/** React DOM's own once-per-document event delegation (e.g. `selectionchange` on document) is not the table's. */
const isReactDelegation = (l: Listener): boolean => typeof l === "function" && l.name.startsWith("bound dispatch");

/** Listener registrations on `targets` that were added and never removed. */
function leakedListeners(targets: ReadonlySet<EventTarget>): Registration[] {
    const added: Registration[] = addSpy.mock.calls.map(([type, listener], i) => ({ target: addSpy.mock.contexts[i] as EventTarget, type, listener }));
    const removed: Registration[] = removeSpy.mock.calls.map(([type, listener], i) => ({ target: removeSpy.mock.contexts[i] as EventTarget, type, listener }));
    return added.filter((a) => targets.has(a.target) && !isReactDelegation(a.listener) && !removed.some((r) => r.target === a.target && r.type === a.type && r.listener === a.listener));
}

describe("virtualised Table unmount cleanup", () => {
    it("disconnects observers, cancels pending frames, and removes scroller/window listeners", () => {
        const { container, unmount } = render(<Table columns={columns} data={makeRows(5000)} selectable selectedIds={new Set()} />);
        const el = container.querySelector<HTMLElement>("[data-table-scroller]") as HTMLElement;

        // Exercise every path that schedules work: arming frames, size reports, scroll, a width change.
        const scrollerRo = FakeResizeObserver.observing(el);
        expect(scrollerRo).toBeDefined();
        scrollerRo?.fire(800, 600);
        frames.flush();
        frames.flush();
        scrollTo(el, 49 * 2500);
        scrollerRo?.fire(640, 600);
        expect(FakeResizeObserver.live().length).toBeGreaterThan(0);
        expect(addSpy.mock.contexts.some((t) => t === el)).toBe(true);

        const pendingBefore = frames.pending();
        expect(pendingBefore.length).toBeGreaterThan(0); // the column re-lock frame is still queued
        unmount();

        expect(FakeResizeObserver.live()).toEqual([]);
        expect(frames.pending()).toEqual([]);
        for (const id of pendingBefore) expect(frames.cancelled).toContain(id);
        expect(leakedListeners(new Set<EventTarget>([el, window, document]))).toEqual([]);
    });

    it("a plain (non-virtual) table creates no observers and schedules no frames", () => {
        const { unmount } = render(<Table columns={columns} data={makeRows(50)} />);
        expect(FakeResizeObserver.instances).toEqual([]);
        expect(frames.pending()).toEqual([]);
        unmount();
    });

    it("mount/unmount cycles do not accumulate observers or frames", () => {
        for (let i = 0; i < 5; i++) {
            const { unmount } = render(<Table columns={columns} data={makeRows(1000)} />);
            frames.flush();
            unmount();
        }
        expect(FakeResizeObserver.live()).toEqual([]);
        expect(frames.pending()).toEqual([]);
    });
});
