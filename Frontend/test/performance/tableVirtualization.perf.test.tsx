/**
 * Performance: the shared <Table> mounts a bounded window regardless of row count, so DOM size is O(window)
 * instead of O(rows x cols). jsdom absolute times are NOT browser times; node counts are the evidence.
 */
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { Table, type TableColumn } from "@/components/ui/Table";
import { installVirtualViewport } from "@test/helpers/virtualViewport";

type Row = { id: number; a: string; b: string; c: string; d: string; e: string; f: string };
const cols: TableColumn<Row>[] = (["a", "b", "c", "d", "e", "f"] as const).map((k) => ({ key: k, label: k.toUpperCase() }));
const makeRows = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ id: i, a: `a${i}`, b: `b${i}`, c: `c${i}`, d: `d${i}`, e: `e${i}`, f: `f${i}` }));

let restore: () => void;
beforeEach(() => {
    restore = installVirtualViewport({ viewportPx: 600, rowPx: 40 });
});
afterEach(() => restore());

describe("Table DOM size vs row count", () => {
    it("is linear below the threshold and flat above it", () => {
        const stats = new Map<number, { rows: number; elements: number }>();
        for (const n of [100, 1000, 5000, 10000]) {
            const { container, unmount } = render(<Table columns={cols} data={makeRows(n)} compact />);
            stats.set(n, { rows: container.querySelectorAll("tbody tr:not([data-virtual-spacer])").length, elements: container.querySelectorAll("*").length });
            unmount();
        }
        process.stdout.write(`\n[Table virtualisation] ${[...stats].map(([n, s]) => `${n}: tr=${s.rows} el=${s.elements}`).join(" | ")}\n`);

        expect(stats.get(100)?.rows).toBe(100);
        for (const n of [1000, 5000, 10000]) expect(stats.get(n)?.rows).toBeLessThanOrEqual(36);
        expect(stats.get(10000)?.elements ?? Infinity).toBeLessThanOrEqual((stats.get(1000)?.elements ?? 0) * 1.1);
    }, 60000);
});
