/**
 * useHydrated — false for server render and the hydration pass, true after; true on a client-only mount.
 */
import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";

import { useHydrated } from "@/hooks/useHydrated";

function Probe({ seen }: { seen?: boolean[] }) {
    const hydrated = useHydrated();
    seen?.push(hydrated);
    return <span data-testid="h">{String(hydrated)}</span>;
}

describe("useHydrated", () => {
    it("renderToString → false", () => {
        expect(renderToString(<Probe />)).toContain("false");
    });

    it("hydrateRoot: first pass false, then true", async () => {
        const html = renderToString(<Probe />);
        const container = document.createElement("div");
        container.innerHTML = html;
        document.body.appendChild(container);
        const seen: boolean[] = [];
        let root: ReturnType<typeof hydrateRoot> | undefined;
        await act(async () => {
            root = hydrateRoot(container, <Probe seen={seen} />);
        });
        expect(seen[0]).toBe(false);
        expect(seen[seen.length - 1]).toBe(true);
        expect(container.textContent).toBe("true");
        act(() => root?.unmount());
        container.remove();
    });

    it("client-only render → true immediately", () => {
        const seen: boolean[] = [];
        render(<Probe seen={seen} />);
        expect(seen[0]).toBe(true);
        expect(screen.getByTestId("h").textContent).toBe("true");
    });
});
