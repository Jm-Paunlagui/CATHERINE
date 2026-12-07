import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Table, type TableColumn } from "@/components/ui/Table";
import { TABLE_VIRTUAL_MAX_H } from "@/components/ui/table/tableVirtual";
import { installVirtualViewport, scrollTo } from "@test/helpers/virtualViewport";

type Row = { id: number; name: string };

const ROW_PX = 49; // equals the regular-row estimate, so scroll maths below is exact
const VIEWPORT_PX = 600;
const columns: TableColumn<Row>[] = [
    { key: "id", label: "ID", sortable: true },
    { key: "name", label: "Name" },
];

const makeRows = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ id: i, name: `row-${i}` }));
const dataRows = (c: HTMLElement): HTMLTableRowElement[] => Array.from(c.querySelectorAll<HTMLTableRowElement>("tbody tr[data-index]"));
const spacers = (c: HTMLElement): HTMLTableRowElement[] => Array.from(c.querySelectorAll<HTMLTableRowElement>("tbody tr[data-virtual-spacer]"));
const scroller = (c: HTMLElement): HTMLElement => c.querySelector<HTMLElement>("[data-table-scroller]") as HTMLElement;

/** The enter animation arms after mount + first real size, each followed by two animation frames. */
const armed = (): Promise<void> => act(async () => void (await new Promise((r) => setTimeout(r, 80))));

let restore: () => void;
beforeEach(() => {
    restore = installVirtualViewport({ viewportPx: VIEWPORT_PX, rowPx: ROW_PX });
});
afterEach(() => restore());

describe("Table virtualisation", () => {
    it("renders 200 rows plainly (no spacers, no aria-rowcount, no scroller attr)", () => {
        const { container } = render(<Table columns={columns} data={makeRows(200)} />);
        expect(container.querySelectorAll("tbody tr")).toHaveLength(200);
        expect(spacers(container)).toHaveLength(0);
        expect(container.querySelector("table")?.hasAttribute("aria-rowcount")).toBe(false);
        expect(container.querySelector("[data-table-scroller]")).toBeNull();
        expect(container.querySelector("tr[data-index]")).toBeNull();
    });

    it("windows 5000 rows with correct aria metadata", () => {
        const { container } = render(<Table columns={columns} data={makeRows(5000)} />);
        const rows = dataRows(container);
        expect(rows.length).toBeGreaterThan(0);
        expect(rows.length).toBeLessThanOrEqual(15 + 2 * 10 + 1);
        expect(container.querySelector("table")?.getAttribute("aria-rowcount")).toBe("5001");
        expect(container.querySelector("thead tr")?.getAttribute("aria-rowindex")).toBe("1");
        expect(rows[0]?.getAttribute("aria-rowindex")).toBe("2");
        expect(container.querySelector("thead")?.className).toContain("sticky");
        expect(scroller(container).className).toContain(TABLE_VIRTUAL_MAX_H);
    });

    it("mounts the scrolled window and reserves space above it", () => {
        const { container } = render(<Table columns={columns} data={makeRows(5000)} />);
        scrollTo(scroller(container), ROW_PX * 2500);
        const rows = dataRows(container);
        const first = Number(rows[0]?.getAttribute("data-index"));
        expect(first).toBe(2490);
        expect(rows[0]?.getAttribute("aria-rowindex")).toBe("2492");
        expect(rows.some((r) => r.getAttribute("aria-rowindex") === "2502")).toBe(true);
        const top = spacers(container)[0];
        expect(top?.style.height).toBe(`${2490 * ROW_PX}px`);
        expect(rows.length).toBeLessThanOrEqual(36);
    });

    it("animates only rows that first appear after mount", async () => {
        const { container } = render(<Table columns={columns} data={makeRows(5000)} />);
        expect(container.querySelectorAll("[data-row-enter]")).toHaveLength(0);
        await armed();
        scrollTo(scroller(container), ROW_PX * 2500);
        expect(container.querySelectorAll("[data-row-enter]").length).toBeGreaterThan(0);
        scrollTo(scroller(container), 0);
        const initial = dataRows(container).slice(0, 5);
        expect(initial.length).toBe(5);
        expect(initial.every((r) => !r.hasAttribute("data-row-enter"))).toBe(true);
    });

    it("caps enter animations per frame on a big jump", async () => {
        const { container } = render(<Table columns={columns} data={makeRows(5000)} />);
        await armed();
        scrollTo(scroller(container), ROW_PX * 4000);
        const animated = container.querySelectorAll("[data-row-enter]").length;
        expect(animated).toBeGreaterThan(0);
        expect(animated).toBeLessThanOrEqual(24);
    });

    it("selection uses the full data set", () => {
        const data = makeRows(5000);
        const onSelectAll = vi.fn();
        const onSelect = vi.fn();
        const all = new Set(data.map((r) => r.id));
        const partial = new Set(data.slice(0, 4999).map((r) => r.id));

        const view = render(<Table columns={columns} data={data} selectable selectedIds={partial} onSelect={onSelect} onSelectAll={onSelectAll} />);
        const header = view.container.querySelector<HTMLInputElement>("thead input[type=checkbox]") as HTMLInputElement;
        expect(header.checked).toBe(false);
        fireEvent.click(header);
        expect(onSelectAll).toHaveBeenCalledWith(true);

        const rowBox = view.container.querySelector<HTMLInputElement>("tbody tr[data-index='1'] input[type=checkbox]") as HTMLInputElement;
        fireEvent.click(rowBox);
        expect(onSelect).toHaveBeenCalledWith(1, false);

        view.rerender(<Table columns={columns} data={data} selectable selectedIds={all} onSelect={onSelect} onSelectAll={onSelectAll} />);
        expect((view.container.querySelector("thead input[type=checkbox]") as HTMLInputElement).checked).toBe(true);
    });

    it("sortable header calls onSort", () => {
        const onSort = vi.fn();
        const { getByText } = render(<Table columns={columns} data={makeRows(500)} onSort={onSort} />);
        fireEvent.click(getByText("ID"));
        expect(onSort).toHaveBeenCalledWith("id");
    });

    it("keeps the focused row mounted after scrolling far away", () => {
        const { container } = render(<Table columns={columns} data={makeRows(5000)} selectable selectedIds={new Set()} />);
        const box = container.querySelector<HTMLInputElement>("tbody tr[data-index='3'] input[type=checkbox]") as HTMLInputElement;
        act(() => box.focus());
        scrollTo(scroller(container), ROW_PX * 2500);
        const pinned = container.querySelector("tbody tr[data-index='3']");
        expect(pinned).not.toBeNull();
        const body = container.querySelector("tbody") as HTMLElement;
        const kids = Array.from(body.children);
        const at = kids.indexOf(pinned as Element);
        expect(kids.slice(0, at).some((el) => el.hasAttribute("data-virtual-spacer"))).toBe(true);
        expect(kids.slice(at + 1).some((el) => el.hasAttribute("data-virtual-spacer"))).toBe(true);
    });

    it("stripes by absolute index", () => {
        const { container } = render(<Table columns={columns} data={makeRows(5000)} striped />);
        scrollTo(scroller(container), ROW_PX * 2500);
        expect(container.querySelector("tr[data-index='2501']")?.className).toContain("bg-grey-50/50");
        expect(container.querySelector("tr[data-index='2500']")?.className).not.toContain("bg-grey-50/50");
    });

    it("virtualizeThreshold={Infinity} renders every row", () => {
        const { container } = render(<Table columns={columns} data={makeRows(500)} virtualizeThreshold={Infinity} />);
        expect(container.querySelectorAll("tbody tr")).toHaveLength(500);
        expect(container.querySelector("[data-table-scroller]")).toBeNull();
    });

    it("respects a caller max-h wrapper class", () => {
        const { container } = render(<Table columns={columns} data={makeRows(5000)} wrapperClassName="max-h-60" />);
        const cls = scroller(container).className;
        expect(cls).toContain("max-h-60");
        expect(cls).not.toContain(TABLE_VIRTUAL_MAX_H);
    });

    it("never virtualises expandRow tables", () => {
        const { container } = render(<Table columns={columns} data={makeRows(500)} expandRow={() => null} />);
        expect(container.querySelectorAll("tbody tr")).toHaveLength(500);
        expect(container.querySelector("[data-table-scroller]")).toBeNull();
    });

    it("caps a huge loading skeleton at 30 rows inside a bounded wrapper", () => {
        const { container } = render(<Table columns={columns} data={[]} loading loadingRows={10000} />);
        expect(container.querySelectorAll("tbody tr")).toHaveLength(30);
        expect(container.querySelector("div")?.className).toContain(TABLE_VIRTUAL_MAX_H);
    });

    it("shows emptyText for no rows", () => {
        const { getByText } = render(<Table columns={columns} data={[]} emptyText="Nothing here" />);
        expect(getByText("Nothing here")).toBeTruthy();
    });
});
