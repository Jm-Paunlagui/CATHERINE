/**
 * QA defects M1 (getItemKey churn), M2 (scrollResetKey), L3 (animationend cleanup), L5 (focus pin by key),
 * L6 (scroll padding under sticky header), L8 (enter animation armed only after the first range settles).
 */
import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { Table, type TableColumn } from "@/components/ui/Table";
import { installVirtualViewport, scrollTo } from "@test/helpers/virtualViewport";

type Row = { id: number; name: string };

const ROW_PX = 49;
const columns: TableColumn<Row>[] = [
    { key: "id", label: "ID" },
    { key: "name", label: "Name" },
];
const makeRows = (n: number, from = 0): Row[] => Array.from({ length: n }, (_, i) => ({ id: from + i, name: `row-${from + i}` }));
const dataRows = (c: HTMLElement): HTMLTableRowElement[] => Array.from(c.querySelectorAll<HTMLTableRowElement>("tbody tr[data-index]"));
const scroller = (c: HTMLElement): HTMLElement => c.querySelector<HTMLElement>("[data-table-scroller]") as HTMLElement;
/** Lets the enter-animation hook arm itself (rAF-based). */
const settle = (): Promise<void> => act(async () => void (await new Promise((r) => setTimeout(r, 80))));

let restore: () => void;
let proto: { scrollTo?: unknown };
let hadScrollTo: boolean;
beforeEach(() => {
    restore = installVirtualViewport({ viewportPx: 600, rowPx: ROW_PX });
    // jsdom has no Element.scrollTo; emulate the browser (instant) so scrollToOffset has an observable effect.
    proto = Element.prototype as { scrollTo?: unknown };
    hadScrollTo = "scrollTo" in proto;
    Object.defineProperty(Element.prototype, "scrollTo", {
        configurable: true,
        writable: true,
        value(this: Element, opts: ScrollToOptions): void {
            this.scrollTop = opts.top ?? 0;
            this.dispatchEvent(new Event("scroll"));
        },
    });
});
afterEach(() => {
    restore();
    if (!hadScrollTo) Reflect.deleteProperty(Element.prototype, "scrollTo");
});

describe("M1: scroll tick cost is O(visible), not O(n)", () => {
    it("does not rebuild all measurements (getItemKey) on every scroll tick", () => {
        let reads = 0;
        const rows = Array.from({ length: 5000 }, (_, i) => ({
            get id(): number {
                reads += 1;
                return i;
            },
            name: `row-${i}`,
        }));
        const { container } = render(<Table columns={columns as TableColumn<(typeof rows)[number]>[]} data={rows} />);
        scrollTo(scroller(container), ROW_PX * 100);
        reads = 0;
        scrollTo(scroller(container), ROW_PX * 140);
        scrollTo(scroller(container), ROW_PX * 180);
        const rendered = dataRows(container).length;
        expect(rendered).toBeGreaterThan(0);
        // ~3 id reads per mounted row per tick (item key, selection lookup, row key) is O(visible); a measurement rebuild is >= 5000.
        expect(reads / 2).toBeLessThanOrEqual(4 * rendered);
    });
});

describe("M2: scrollResetKey", () => {
    it("scrolls a virtualised table back to the top when the key changes, not on same-key rerender", () => {
        const data = makeRows(1000);
        const view = render(<Table columns={columns} data={data} scrollResetKey="1:500" />);
        scrollTo(scroller(view.container), ROW_PX * 400);
        expect(scroller(view.container).scrollTop).toBe(ROW_PX * 400);

        view.rerender(<Table columns={columns} data={[...data]} scrollResetKey="1:500" />);
        expect(scroller(view.container).scrollTop).toBe(ROW_PX * 400);

        view.rerender(<Table columns={columns} data={makeRows(1000, 1000)} scrollResetKey="2:500" />);
        expect(scroller(view.container).scrollTop).toBe(0);
        expect(Number(dataRows(view.container)[0]?.getAttribute("data-index"))).toBe(0);
    });

    it("is a no-op for a non-virtual table", () => {
        const view = render(<Table columns={columns} data={makeRows(50)} scrollResetKey={1} />);
        view.rerender(<Table columns={columns} data={makeRows(50)} scrollResetKey={2} />);
        expect(view.container.querySelectorAll("tbody tr")).toHaveLength(50);
    });
});

describe("L3: row enter attribute is removed on animationend", () => {
    it("clears data-row-enter so a moved node cannot replay", async () => {
        const { container } = render(<Table columns={columns} data={makeRows(5000)} />);
        await settle();
        scrollTo(scroller(container), ROW_PX * 2500);
        const animated = container.querySelector<HTMLElement>("[data-row-enter]");
        expect(animated).not.toBeNull();
        fireEvent.animationEnd(animated as HTMLElement);
        expect((animated as HTMLElement).hasAttribute("data-row-enter")).toBe(false);
    });
});

describe("L5: focus pin follows the row key, not the index", () => {
    it("keeps the focused row mounted and focused after the data reorders and the user scrolls away", () => {
        const data = makeRows(5000);
        const view = render(<Table columns={columns} data={data} selectable selectedIds={new Set()} />);
        const box = view.container.querySelector<HTMLInputElement>("tr[data-index='3'] input[type=checkbox]") as HTMLInputElement;
        act(() => box.focus());
        expect(document.activeElement).toBe(box);

        // Row id 3 moves from index 3 to index 10.
        view.rerender(<Table columns={columns} data={[...makeRows(7, 9000), ...data]} selectable selectedIds={new Set()} />);
        expect(view.container.querySelector("tr[data-index='10']")?.getAttribute("data-row-key")).toBe("3");
        expect(document.activeElement).toBe(box);

        scrollTo(scroller(view.container), ROW_PX * 2500);
        expect(view.container.contains(box)).toBe(true);
        expect(document.activeElement).toBe(box);
    });
});

describe("L6: sticky header does not hide a focused row", () => {
    it("adds scroll padding matching the header height only while virtualised", () => {
        const big = render(<Table columns={columns} data={makeRows(500)} compact />);
        expect(scroller(big.container).className).toContain("scroll-pt-9");
        big.unmount();
        const regular = render(<Table columns={columns} data={makeRows(500)} />);
        expect(scroller(regular.container).className).toContain("scroll-pt-12");
        regular.unmount();
        const small = render(<Table columns={columns} data={makeRows(50)} compact />);
        expect(small.container.firstElementChild?.className).not.toContain("scroll-pt");
    });
});

describe("L8: enter animation armed only after the first range has settled", () => {
    it("does not animate rows added by the post-mount range correction on a tall scroller", async () => {
        restore();
        restore = installVirtualViewport({ viewportPx: 1600, rowPx: ROW_PX });
        const { container } = render(<Table columns={columns} data={makeRows(5000)} />);
        await settle();
        expect(dataRows(container).length).toBeGreaterThan(30);
        expect(container.querySelectorAll("[data-row-enter]")).toHaveLength(0);

        scrollTo(scroller(container), ROW_PX * 2500);
        expect(container.querySelectorAll("[data-row-enter]").length).toBeGreaterThan(0);
    });
});
