/**
 * Reliability: the virtualised <Table> degrades gracefully when layout is unavailable
 * (no helper installed -> every element reports size 0, like display:none or jsdom).
 */
import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Table, type TableColumn } from "@/components/ui/Table";

type Row = { id: number; name: string };
const columns: TableColumn<Row>[] = [{ key: "name", label: "Name" }];
const makeRows = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ id: i, name: `row-${i}` }));
const bodyRows = (c: HTMLElement): number => c.querySelectorAll("tbody tr:not([data-virtual-spacer])").length;

afterEach(() => vi.unstubAllGlobals());

describe("Table virtualisation without layout", () => {
    it("still renders a bounded, non-empty window for 5000 rows", () => {
        const { container } = render(<Table columns={columns} data={makeRows(5000)} />);
        const n = bodyRows(container);
        expect(n).toBeGreaterThanOrEqual(1);
        expect(n).toBeLessThanOrEqual(500);
    });

    it("does not throw when ResizeObserver is undefined", () => {
        vi.stubGlobal("ResizeObserver", undefined);
        expect(() => render(<Table columns={columns} data={makeRows(1000)} />)).not.toThrow();
    });

    it("recovers across data changes: 5000 -> 50 -> 0 -> loading", () => {
        const view = render(<Table columns={columns} data={makeRows(5000)} emptyText="none" />);
        view.rerender(<Table columns={columns} data={makeRows(50)} emptyText="none" />);
        expect(bodyRows(view.container)).toBe(50);
        expect(view.container.querySelector("[data-table-scroller]")).toBeNull();
        view.rerender(<Table columns={columns} data={[]} emptyText="none" />);
        expect(view.getByText("none")).toBeTruthy();
        view.rerender(<Table columns={columns} data={[]} loading loadingRows={7} emptyText="none" />);
        expect(bodyRows(view.container)).toBe(7);
    });
});
