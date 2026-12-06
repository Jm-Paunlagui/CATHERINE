/**
 * useLockedColumnWidths lifecycle: lock after the first measure, ignore the first/unchanged observer size,
 * re-lock (one rAF) when the scroller width changes, reset when the column signature changes or the lock is
 * disabled, and disconnect / cancel / clear on unmount. jsdom has no layout or ResizeObserver, so header
 * widths come from a per-cell stub and the observer is a controllable fake.
 */
import { render, renderHook } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Table, type TableColumn } from "@/components/ui/Table";
import { useLockedColumnWidths } from "@/components/ui/table/useLockedColumnWidths";
import { FakeResizeObserver, installFakeResizeObserver } from "@test/helpers/fakeResizeObserver";
import { installManualFrames, type ManualFrames } from "@test/helpers/manualFrames";
import { installVirtualViewport, scrollTo } from "@test/helpers/virtualViewport";

/** Natural (auto-layout) width each header cell reports, keyed by its text. */
const natural = new Map<string, number>();
const measured = { calls: 0 };

function domRect(width: number): DOMRect {
    return { x: 0, y: 0, width, height: 20, top: 0, left: 0, right: width, bottom: 20, toJSON: () => ({}) };
}

let originalRect: typeof HTMLElement.prototype.getBoundingClientRect;
beforeEach(() => {
    natural.clear();
    measured.calls = 0;
    originalRect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement): DOMRect {
        if (this.tagName === "TH") {
            measured.calls += 1;
            return domRect(natural.get(this.textContent ?? "") ?? 0);
        }
        return originalRect.call(this);
    };
});
afterEach(() => {
    HTMLElement.prototype.getBoundingClientRect = originalRect;
});

/** Builds `<div><table><thead><tr><th>..</th></tr></thead></table></div>` outside React so it outlives unmount. */
function buildTable(labels: string[], { attach = true, withHead = true } = {}): HTMLTableElement {
    const table = document.createElement("table");
    if (withHead) {
        const tr = table.createTHead().insertRow();
        for (const l of labels) {
            const th = document.createElement("th");
            th.textContent = l;
            tr.appendChild(th);
        }
    }
    if (attach) {
        const wrap = document.createElement("div");
        wrap.appendChild(table);
        document.body.appendChild(wrap);
    }
    return table;
}

const widths = (t: HTMLTableElement): string[] => Array.from(t.tHead?.rows[0]?.cells ?? []).map((c) => c.style.width);

function mount(table: HTMLTableElement, enabled: boolean, signature: string) {
    return renderHook(
        ({ on, sig }: { on: boolean; sig: string }) => {
            const ref = useRef<HTMLTableElement | null>(table);
            useLockedColumnWidths(ref, on, sig);
        },
        { initialProps: { on: enabled, sig: signature } },
    );
}

describe("useLockedColumnWidths", () => {
    let frames: ManualFrames;
    let restoreRo: () => void;
    beforeEach(() => {
        restoreRo = installFakeResizeObserver();
        frames = installManualFrames();
    });
    afterEach(() => {
        frames.restore();
        restoreRo();
        document.body.innerHTML = "";
    });

    it("does nothing while disabled (no measure, no observer)", () => {
        natural.set("A", 120);
        const table = buildTable(["A"]);
        mount(table, false, "A");
        expect(measured.calls).toBe(0);
        expect(widths(table)).toEqual([""]);
        expect(table.style.tableLayout).toBe("");
        expect(FakeResizeObserver.instances).toHaveLength(0);
    });

    it("does nothing when the ref is empty", () => {
        const { unmount } = renderHook(() => {
            const ref = useRef<HTMLTableElement | null>(null);
            useLockedColumnWidths(ref, true, "A");
        });
        expect(FakeResizeObserver.instances).toHaveLength(0);
        unmount();
    });

    it("locks px widths + table-layout:fixed after the first measure", () => {
        natural.set("A", 120).set("B", 80.5);
        const table = buildTable(["A", "B"]);
        mount(table, true, "A|B");
        expect(widths(table)).toEqual(["120px", "80.5px"]);
        expect(table.style.tableLayout).toBe("fixed");
        expect(FakeResizeObserver.observing(table.parentElement as Element)).toBeDefined();
    });

    it("skips the lock when every header has zero width (hidden / no layout)", () => {
        const table = buildTable(["A", "B"]);
        mount(table, true, "A|B");
        expect(widths(table)).toEqual(["", ""]);
        expect(table.style.tableLayout).toBe("");
    });

    it("tolerates a table with no <thead>", () => {
        const table = buildTable([], { withHead: false });
        expect(() => mount(table, true, "x")).not.toThrow();
        expect(table.style.tableLayout).toBe("");
    });

    it("ignores the observer's first report and unchanged widths; re-locks on the next frame when the width changes", () => {
        natural.set("A", 100);
        const table = buildTable(["A"]);
        mount(table, true, "A");
        const ro = FakeResizeObserver.observing(table.parentElement as Element) as FakeResizeObserver;
        expect(widths(table)).toEqual(["100px"]);

        natural.set("A", 150);
        ro.fire(800, 600); // initial report: never re-locks
        ro.fire(800, 600); // same width: ignored
        expect(frames.pending()).toEqual([]);
        expect(widths(table)).toEqual(["100px"]);

        ro.fire(640, 600);
        expect(frames.pending()).toHaveLength(1);
        expect(widths(table)).toEqual(["100px"]); // not before the frame
        frames.flush();
        expect(widths(table)).toEqual(["150px"]);
        expect(table.style.tableLayout).toBe("fixed");
    });

    it("coalesces bursts of width changes into one re-lock (previous frame cancelled)", () => {
        natural.set("A", 100);
        const table = buildTable(["A"]);
        mount(table, true, "A");
        const ro = FakeResizeObserver.observing(table.parentElement as Element) as FakeResizeObserver;
        ro.fire(800, 600);
        ro.fire(700, 600);
        const first = frames.pending()[0];
        ro.fire(600, 600);
        expect(frames.cancelled).toContain(first);
        expect(frames.pending()).toHaveLength(1);
        const before = measured.calls;
        frames.flush();
        expect(measured.calls - before).toBe(1);
    });

    it("re-measures from the natural layout when the column signature changes", () => {
        natural.set("A", 100).set("B", 50);
        const table = buildTable(["A", "B"]);
        const view = mount(table, true, "A|B");
        const firstRo = FakeResizeObserver.observing(table.parentElement as Element) as FakeResizeObserver;
        natural.set("A", 90).set("B", 70);

        view.rerender({ on: true, sig: "A|B" });
        expect(widths(table)).toEqual(["100px", "50px"]); // same signature: no re-measure

        view.rerender({ on: true, sig: "A|B|__sel" });
        expect(widths(table)).toEqual(["90px", "70px"]);
        expect(firstRo.disconnectCalls).toBe(1);
        expect(FakeResizeObserver.live()).toHaveLength(1);
    });

    it("clears the lock when disabled (virtual -> plain)", () => {
        natural.set("A", 100);
        const table = buildTable(["A"]);
        const view = mount(table, true, "A");
        view.rerender({ on: false, sig: "A" });
        expect(widths(table)).toEqual([""]);
        expect(table.style.tableLayout).toBe("");
        expect(FakeResizeObserver.live()).toHaveLength(0);
    });

    it("on unmount: disconnects the observer, cancels a pending re-lock frame, and clears the styles", () => {
        natural.set("A", 100);
        const table = buildTable(["A"]);
        const view = mount(table, true, "A");
        const ro = FakeResizeObserver.observing(table.parentElement as Element) as FakeResizeObserver;
        ro.fire(800, 600);
        ro.fire(500, 600);
        const pendingFrame = frames.pending()[0];
        expect(pendingFrame).toBeDefined();

        view.unmount();
        expect(ro.disconnectCalls).toBe(1);
        expect(FakeResizeObserver.live()).toHaveLength(0);
        expect(frames.cancelled).toContain(pendingFrame);
        expect(frames.pending()).toEqual([]);
        expect(widths(table)).toEqual([""]);
        expect(table.style.tableLayout).toBe("");
    });

    it("locks without an observer when the table has no parent element", () => {
        natural.set("A", 100);
        const table = buildTable(["A"], { attach: false });
        const view = mount(table, true, "A");
        expect(widths(table)).toEqual(["100px"]);
        expect(FakeResizeObserver.instances).toHaveLength(0);
        view.unmount();
        expect(widths(table)).toEqual([""]);
    });

    it("locks without an observer when ResizeObserver is unavailable", () => {
        vi.stubGlobal("ResizeObserver", undefined);
        natural.set("A", 100);
        const table = buildTable(["A"]);
        const view = mount(table, true, "A");
        expect(widths(table)).toEqual(["100px"]);
        expect(() => view.unmount()).not.toThrow();
    });
});

describe("useLockedColumnWidths inside a virtualised <Table>", () => {
    type Row = { id: number; name: string };
    const columns: TableColumn<Row>[] = [
        { key: "id", label: "ID" },
        { key: "name", label: "Name" },
    ];
    const makeRows = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ id: i, name: `row-${i}` }));
    const headWidths = (c: HTMLElement): string[] => Array.from(c.querySelectorAll<HTMLTableCellElement>("thead th")).map((th) => th.style.width);

    let restoreViewport: () => void;
    beforeEach(() => {
        restoreViewport = installVirtualViewport({ viewportPx: 600, rowPx: 49 });
    });
    afterEach(() => restoreViewport());

    it("header widths do not move while scrolling, even if the natural widths would", () => {
        natural.set("ID", 60).set("Name", 300);
        const { container } = render(<Table columns={columns} data={makeRows(5000)} />);
        expect(headWidths(container)).toEqual(["60px", "300px"]);
        const callsAfterLock = measured.calls;

        natural.set("ID", 90).set("Name", 410); // wider rows mounted further down
        const scroller = container.querySelector<HTMLElement>("[data-table-scroller]") as HTMLElement;
        scrollTo(scroller, 49 * 1000);
        scrollTo(scroller, 49 * 4000);
        expect(headWidths(container)).toEqual(["60px", "300px"]);
        expect(measured.calls).toBe(callsAfterLock);
    });

    it("resets and re-locks when the columns change, and unlocks when the table drops below the threshold", () => {
        natural.set("ID", 60).set("Name", 300).set("Extra", 120);
        const data = makeRows(5000);
        const view = render(<Table columns={columns} data={data} />);
        view.rerender(<Table columns={[...columns, { key: "extra", label: "Extra" }]} data={data} />);
        expect(headWidths(view.container)).toEqual(["60px", "300px", "120px"]);

        view.rerender(<Table columns={columns} data={makeRows(10)} />);
        expect(headWidths(view.container)).toEqual(["", ""]);
        expect(view.container.querySelector("table")?.style.tableLayout).toBe("");
    });
});
