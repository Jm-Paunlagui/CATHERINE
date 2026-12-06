/** L4: unmounting a row calls virtualizer.measureElement(null) so the library drops disconnected nodes. */
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Table, type TableColumn } from "@/components/ui/Table";
import { installVirtualViewport, scrollTo } from "@test/helpers/virtualViewport";

type Row = { id: number };
type Instance = { measureElement: (node: Element | null) => void };
const captured: { instance: Instance | null } = { instance: null };

vi.mock("@tanstack/react-virtual", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@tanstack/react-virtual")>();
    return {
        ...actual,
        useVirtualizer: ((options: Parameters<typeof actual.useVirtualizer>[0]) => {
            const v = actual.useVirtualizer(options);
            captured.instance = v as unknown as Instance;
            return v;
        }) as typeof actual.useVirtualizer,
    };
});

const columns: TableColumn<Row>[] = [{ key: "id", label: "ID" }];
let restore: () => void;
beforeEach(() => {
    restore = installVirtualViewport({ viewportPx: 600, rowPx: 49 });
});
afterEach(() => restore());

describe("L4", () => {
    it("forwards a null ref to virtualizer.measureElement when a row unmounts", () => {
        const { container } = render(<Table columns={columns} data={Array.from({ length: 5000 }, (_, i) => ({ id: i }))} />);
        const spy = vi.spyOn(captured.instance as Instance, "measureElement");
        scrollTo(container.querySelector("[data-table-scroller]") as HTMLElement, 49 * 2500);
        expect(spy).toHaveBeenCalledWith(null);
    });
});
