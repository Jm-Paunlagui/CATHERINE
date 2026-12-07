/**
 * usePresence — keeps an overlay mounted through its exit animation.
 * Fake timers; every case renders under StrictMode. Events are real DOM animationend events
 * dispatched through React, so the target/currentTarget guard is exercised for real.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { usePresence } from "@/hooks/usePresence";

function Probe({ open }: { open: boolean }) {
    const p = usePresence(open, 250);
    return (
        <div>
            <span data-testid="state">{`${p.mounted}|${p.exiting}`}</span>
            <div data-testid="panel" onAnimationEnd={p.onAnimationEnd}>
                <i data-testid="child" />
            </div>
        </div>
    );
}

const state = () => screen.getByTestId("state").textContent;
const mountProbe = (open: boolean) =>
    render(
        <StrictMode>
            <Probe open={open} />
        </StrictMode>,
    );
const setOpen = (r: ReturnType<typeof render>, open: boolean) =>
    r.rerender(
        <StrictMode>
            <Probe open={open} />
        </StrictMode>,
    );

describe("usePresence", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("is mounted and not exiting while open", () => {
        mountProbe(true);
        expect(state()).toBe("true|false");
    });

    it("is unmounted from the start when closed", () => {
        mountProbe(false);
        expect(state()).toBe("false|false");
    });

    it("stays mounted and exiting after close, then unmounts after exitMs + 50", () => {
        const r = mountProbe(true);
        setOpen(r, false);
        expect(state()).toBe("true|true");
        act(() => void vi.advanceTimersByTime(299));
        expect(state()).toBe("true|true");
        act(() => void vi.advanceTimersByTime(1));
        expect(state()).toBe("false|false");
    });

    it("ends the exit on the element's own animationend, ignoring bubbled child events", () => {
        const r = mountProbe(true);
        setOpen(r, false);
        fireEvent.animationEnd(screen.getByTestId("child"));
        expect(state()).toBe("true|true");
        fireEvent.animationEnd(screen.getByTestId("panel"));
        expect(state()).toBe("false|false");
    });

    it("reopening during the exit cancels it", () => {
        const r = mountProbe(true);
        setOpen(r, false);
        act(() => void vi.advanceTimersByTime(100));
        setOpen(r, true);
        expect(state()).toBe("true|false");
        act(() => void vi.advanceTimersByTime(1000));
        expect(state()).toBe("true|false");
    });

    it("ignores animationend while not exiting", () => {
        mountProbe(true);
        fireEvent.animationEnd(screen.getByTestId("panel"));
        expect(state()).toBe("true|false");
    });
});
