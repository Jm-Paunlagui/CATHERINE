/**
 * <Table> behaviours not covered by table.virtual*.test.tsx:
 *   - at/below the threshold the DOM is byte-identical to a never-virtualised render;
 *   - keyboard (Tab / Shift+Tab) walks into rows that were not mounted yet, and aria-rowindex / aria-rowcount
 *     read as "row X of N" everywhere in the window;
 *   - 5000 rows -> loading swaps to the skeleton with no stale rows, no errors, and the column lock released;
 *   - a selected row keeps its selection when scrolled out of view and back in.
 */
import { act, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";

import { Table, TABLE_VIRTUALIZE_THRESHOLD, type TableColumn, type TableProps, type TableRowId } from "@/components/ui/Table";
import { installVirtualViewport, scrollTo } from "@test/helpers/virtualViewport";

type Row = { id: number; name: string; city: string };

const ROW_PX = 49;
const VIEWPORT_PX = 600;
const columns: TableColumn<Row>[] = [
    { key: "id", label: "ID", sortable: true, width: "w-16" },
    { key: "name", label: "Name", render: (r) => <strong>{r.name}</strong> },
    { key: "city", label: "City" },
];
const makeRows = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ id: i, name: `row-${i}`, city: i % 3 ? "Milan" : "Turin" }));
const dataRows = (c: ParentNode): HTMLTableRowElement[] => Array.from(c.querySelectorAll<HTMLTableRowElement>("tbody tr[data-index]"));
const scroller = (c: HTMLElement): HTMLElement => c.querySelector<HTMLElement>("[data-table-scroller]") as HTMLElement;
const indexOf = (el: Element | null): number => Number(el?.closest("tr")?.getAttribute("data-index"));

let restore: () => void;
let errors: MockInstance<(...args: unknown[]) => void>;
beforeEach(() => {
    restore = installVirtualViewport({ viewportPx: VIEWPORT_PX, rowPx: ROW_PX });
    errors = vi.spyOn(console, "error");
});
afterEach(() => {
    restore();
    errors.mockRestore();
});

describe("at or below the threshold the DOM is unchanged", () => {
    const variants: Array<[string, Partial<TableProps<Row>>]> = [
        ["defaults", {}],
        ["selectable + striped + compact", { selectable: true, selectedIds: new Set<TableRowId>([1, 5]), striped: true, compact: true }],
        ["rowClassName + rowTitle + stickyHeader + wrapperClassName", { rowClassName: (r) => (r.id === 2 ? "bg-danger-400/10" : undefined), rowTitle: (r) => `title-${r.id}`, stickyHeader: true, wrapperClassName: "mt-4", sortKey: "id", sortDir: "desc" }],
    ];

    it.each(variants)("%s: threshold-sized data renders exactly like virtualizeThreshold={Infinity}", (_name, props) => {
        const data = makeRows(TABLE_VIRTUALIZE_THRESHOLD);
        const reference = render(<Table columns={columns} data={data} virtualizeThreshold={Infinity} {...props} />);
        const html = reference.container.innerHTML;
        reference.unmount();

        const subject = render(<Table columns={columns} data={data} {...props} />);
        expect(subject.container.innerHTML).toBe(html);
        expect(subject.container.querySelectorAll("tbody tr")).toHaveLength(TABLE_VIRTUALIZE_THRESHOLD);
        expect(subject.container.querySelector("[data-index],[data-row-key],[data-virtual-spacer],[aria-rowindex],[aria-rowcount],[data-table-scroller]")).toBeNull();
        expect(subject.container.querySelector("table")?.getAttribute("style")).toBeNull();
        expect(Array.from(subject.container.querySelectorAll("th")).every((th) => !th.hasAttribute("style"))).toBe(true);
    });

    it("a custom threshold is honoured on both sides of the boundary", () => {
        const at = render(<Table columns={columns} data={makeRows(50)} virtualizeThreshold={50} />);
        expect(at.container.querySelector("[data-table-scroller]")).toBeNull();
        at.unmount();
        const above = render(<Table columns={columns} data={makeRows(51)} virtualizeThreshold={50} />);
        expect(above.container.querySelector("[data-table-scroller]")).not.toBeNull();
        expect(above.container.querySelector("table")?.getAttribute("aria-rowcount")).toBe("52");
    });

    it("threshold + 1 rows switches to the windowed body", () => {
        const { container } = render(<Table columns={columns} data={makeRows(TABLE_VIRTUALIZE_THRESHOLD + 1)} />);
        expect(scroller(container)).not.toBeNull();
        expect(dataRows(container).length).toBeLessThan(TABLE_VIRTUALIZE_THRESHOLD + 1);
    });
});

describe("keyboard navigation through virtual rows", () => {
    /** The browser scrolls a newly focused element into view; jsdom does not, so emulate it. */
    function scrollFocusedIntoView(el: HTMLElement): void {
        const idx = indexOf(document.activeElement);
        if (!Number.isInteger(idx)) return;
        const top = idx * ROW_PX;
        const bottom = top + ROW_PX;
        if (bottom > el.scrollTop + VIEWPORT_PX) scrollTo(el, bottom - VIEWPORT_PX);
        else if (top < el.scrollTop) scrollTo(el, top);
    }

    it("Tab moves focus into rows that were not mounted at first, mounting them; Shift+Tab walks back", async () => {
        const user = userEvent.setup();
        const total = 5000;
        const { container } = render(<Table columns={columns} data={makeRows(total)} selectable selectedIds={new Set()} />);
        const el = scroller(container);
        const initiallyMounted = new Set(dataRows(container).map((r) => r.dataset.index));
        const target = 80;
        expect(initiallyMounted.has(String(target))).toBe(false);

        act(() => (container.querySelector("tbody tr[data-index='0'] input") as HTMLInputElement).focus());
        for (let i = 0; i < target; i++) {
            await user.tab();
            scrollFocusedIntoView(el);
        }
        const active = document.activeElement as HTMLElement;
        expect(active.tagName).toBe("INPUT");
        expect(indexOf(active)).toBe(target);
        expect(active.closest("tr")?.getAttribute("aria-rowindex")).toBe(String(target + 2));
        expect(container.contains(active)).toBe(true);
        expect(dataRows(container).length).toBeLessThanOrEqual(40);

        for (let i = 0; i < 5; i++) {
            await user.tab({ shift: true });
            scrollFocusedIntoView(el);
        }
        expect(indexOf(document.activeElement)).toBe(target - 5);
        expect(errors).not.toHaveBeenCalled();
    }, 30_000);

    it("every mounted row reads as 'row X of N' (aria-rowindex = index + 2, aria-rowcount = N + 1) at the top, middle and end", () => {
        const total = 5000;
        const { container } = render(<Table columns={columns} data={makeRows(total)} />);
        const table = container.querySelector("table") as HTMLTableElement;
        expect(table.getAttribute("aria-rowcount")).toBe(String(total + 1));
        expect(container.querySelector("thead tr")?.getAttribute("aria-rowindex")).toBe("1");

        const check = (): void => {
            const rows = dataRows(container);
            expect(rows.length).toBeGreaterThan(0);
            const idx = rows.map((r) => Number(r.dataset.index));
            expect(idx).toEqual([...idx].sort((a, b) => a - b));
            expect(new Set(idx).size).toBe(idx.length);
            for (const r of rows) {
                const aria = Number(r.getAttribute("aria-rowindex"));
                expect(aria).toBe(Number(r.dataset.index) + 2);
                expect(aria).toBeGreaterThanOrEqual(2);
                expect(aria).toBeLessThanOrEqual(total + 1);
            }
        };
        check();
        scrollTo(scroller(container), ROW_PX * 2500);
        check();
        scrollTo(scroller(container), ROW_PX * total);
        check();
        const last = dataRows(container).at(-1);
        expect(last?.getAttribute("aria-rowindex")).toBe(String(total + 1));
        expect(last?.textContent).toContain(`row-${total - 1}`);
        // Spacer rows are hidden from assistive tech, so the row count is not inflated.
        for (const s of container.querySelectorAll("tr[data-virtual-spacer]")) expect(s.getAttribute("aria-hidden")).toBe("true");
    });
});

describe("5000 rows -> loading", () => {
    it.each([
        ["data kept while reloading", true],
        ["data cleared while reloading", false],
    ])("%s: shows only the skeleton, no stale rows, no errors, column lock released", (_name, keepData) => {
        const data = makeRows(5000);
        const view = render(<Table columns={columns} data={data} selectable selectedIds={new Set([3])} />);
        scrollTo(scroller(view.container), ROW_PX * 2500);
        expect(dataRows(view.container).length).toBeGreaterThan(0);

        view.rerender(<Table columns={columns} data={keepData ? data : []} loading loadingRows={8} selectable selectedIds={new Set([3])} />);
        const c = view.container;
        expect(dataRows(c)).toHaveLength(0);
        expect(c.querySelectorAll("tr[data-virtual-spacer]")).toHaveLength(0);
        expect(c.querySelector("[data-table-scroller]")).toBeNull();
        expect(c.querySelector("table")?.hasAttribute("aria-rowcount")).toBe(false);
        expect(c.textContent).not.toMatch(/row-\d+/);
        const body = c.querySelectorAll("tbody tr");
        expect(body).toHaveLength(8);
        for (const tr of body) expect(tr.querySelectorAll("td")).toHaveLength(columns.length + 1);
        expect(c.querySelector("table")?.style.tableLayout).toBe("");
        expect(Array.from(c.querySelectorAll("th")).map((th) => th.style.width)).toEqual(["", "", "", ""]);
        expect(c.querySelector("thead")?.className).not.toContain("sticky");
        expect(errors).not.toHaveBeenCalled();

        // And back: data again renders windowed from the top.
        view.rerender(<Table columns={columns} data={data} selectable selectedIds={new Set([3])} />);
        expect(Number(dataRows(view.container)[0]?.dataset.index)).toBeGreaterThanOrEqual(0);
        expect(scroller(view.container)).not.toBeNull();
        expect(errors).not.toHaveBeenCalled();
    });
});

describe("selection survives virtual unmount / remount", () => {
    function Harness({ data }: { data: Row[] }): ReactElement {
        const [selected, setSelected] = useState<ReadonlySet<TableRowId>>(new Set());
        return (
            <Table
                columns={columns}
                data={data}
                selectable
                selectedIds={selected}
                onSelect={(id, checked) =>
                    setSelected((prev) => {
                        const next = new Set(prev);
                        if (checked) next.add(id);
                        else next.delete(id);
                        return next;
                    })
                }
                onSelectAll={(checked) => setSelected(checked ? new Set(data.map((r) => r.id)) : new Set())}
            />
        );
    }
    const box = (c: HTMLElement, i: number): HTMLInputElement | null => c.querySelector<HTMLInputElement>(`tbody tr[data-index='${i}'] input[type=checkbox]`);

    it("a row selected, scrolled out of the window and back, is still checked and highlighted", async () => {
        const user = userEvent.setup();
        const { container } = render(<Harness data={makeRows(5000)} />);
        await user.click(box(container, 3) as HTMLInputElement);
        act(() => (document.activeElement as HTMLElement | null)?.blur());
        expect(box(container, 3)?.checked).toBe(true);

        scrollTo(scroller(container), ROW_PX * 2500);
        expect(box(container, 3)).toBeNull(); // really unmounted (not focus-pinned)

        // Select a row deep in the list, then scroll away and back to both.
        const deep = dataRows(container)[5] as HTMLTableRowElement;
        const deepIndex = Number(deep.dataset.index);
        await user.click(box(container, deepIndex) as HTMLInputElement);
        act(() => (document.activeElement as HTMLElement | null)?.blur());

        scrollTo(scroller(container), 0);
        expect(box(container, 3)?.checked).toBe(true);
        expect(box(container, 3)?.closest("tr")?.className).toContain("bg-orange-50");
        expect(box(container, 2)?.checked).toBe(false);
        expect(box(container, 4)?.checked).toBe(false);

        const header = container.querySelector<HTMLInputElement>("thead input[type=checkbox]") as HTMLInputElement;
        expect(header.checked).toBe(false);
        expect(header.indeterminate).toBe(true);

        scrollTo(scroller(container), deepIndex * ROW_PX);
        expect(box(container, deepIndex)?.checked).toBe(true);
        expect(box(container, deepIndex + 1)?.checked).toBe(false);
    });
});
