/**
 * DependenciesTab — Oracle pool caption. In Thick mode (Mira 4.1) the backend flags
 * `countsApproximate: true`: `poolUtilization` is in-use ÷ poolMax (exact) but
 * `connectionsOpen` / `capacity` are estimates (open = max(inUse, poolMin)). The caption
 * must then read in-use of poolMax with an "estimated" hint, never "in-use / open".
 * Without the flag (Thin mode) the caption stays "in-use / open open".
 */
import { act, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "@test/helpers/renderWithProviders";

import DependenciesTab from "@/features/systemadmin/logsmanagement/components/DependenciesTab";
import text from "@/features/systemadmin/i18n/en-US";
import type { OraclePoolStats } from "@/features/systemadmin/metrics/metrics.api";
import { formatMs, formatPct } from "@/features/systemadmin/metrics/metrics.hook";

const depsText = text.logsManagement.dependencies;

function renderPool(pool: OraclePoolStats) {
    return renderWithProviders(<DependenciesTab hook={{ oracleDeps: { primary: pool }, snapshotLoading: false, formatMs, formatPct }} text={depsText} />);
}

describe("DependenciesTab — pool caption", () => {
    it("Thick mode (countsApproximate): caption reads in-use of poolMax with an estimated hint", () => {
        renderPool({ countsApproximate: true, connectionsInUse: 3, connectionsOpen: 3, poolMax: 10, poolUtilization: 0.3, capacity: 0.3 });

        expect(screen.getByText("30.0% utilized")).toBeTruthy();
        expect(screen.getByText("3 / 10 max")).toBeTruthy();
        expect(screen.queryByText("3 / 3 open")).toBeNull();

        // Caption + capacity cell each carry the hint trigger.
        const triggers = screen.getAllByText("estimated");
        expect(triggers.length).toBe(2);
        // Single announcement channel: no `title`, no sr-only duplicate copy of the hint.
        for (const t of triggers) expect(t.getAttribute("title")).toBeNull();
        expect(screen.queryByText(depsText.estimatedHint)).toBeNull();
    });

    it("Thick mode: estimated hint is keyboard reachable and linked via Tooltip aria-describedby", async () => {
        renderPool({ countsApproximate: true, connectionsInUse: 3, connectionsOpen: 3, poolMax: 10, poolUtilization: 0.3, capacity: 0.3 });

        const cell = screen.getByText(depsText.capacity).parentElement as HTMLElement;
        const trigger = within(cell).getByText("estimated");
        expect(trigger.tabIndex).toBe(0);

        act(() => trigger.focus());
        const tip = await screen.findByRole("tooltip");
        expect(tip.textContent).toBe(depsText.estimatedHint);
        expect(trigger.getAttribute("aria-describedby")).toBe(tip.id);
    });

    it("Thick mode: Capacity cell is marked as estimated", () => {
        renderPool({ countsApproximate: true, connectionsInUse: 3, connectionsOpen: 3, poolMax: 10, poolUtilization: 0.3, capacity: 0.3 });

        const cell = screen.getByText(depsText.capacity).parentElement as HTMLElement;
        expect(within(cell).getByText("30.0%")).toBeTruthy();
        expect(within(cell).getByText("estimated")).toBeTruthy();
    });

    it("Thin mode (flag absent): caption stays exactly in-use / open, no estimated hint", () => {
        renderPool({ connectionsInUse: 3, connectionsOpen: 4, poolMax: 10, poolUtilization: 0.75, capacity: 0.4 });

        expect(screen.getByText("3 / 4 open")).toBeTruthy();
        expect(screen.queryByText(/^\d+ \/ \d+ max$/)).toBeNull();
        expect(screen.queryByText("estimated")).toBeNull();

        // Capacity unchanged: plain exact value, unmarked.
        const cell = screen.getByText(depsText.capacity).parentElement as HTMLElement;
        expect(within(cell).getByText("40.0%").textContent).toBe("40.0%");
        expect(within(cell).queryByText("estimated")).toBeNull();
    });

    it("countsApproximate: false behaves like Thin mode", () => {
        renderPool({ countsApproximate: false, connectionsInUse: 2, connectionsOpen: 5, poolMax: 10, poolUtilization: 0.4 });

        expect(screen.getByText("2 / 5 open")).toBeTruthy();
        expect(screen.queryByText("estimated")).toBeNull();
    });
});
