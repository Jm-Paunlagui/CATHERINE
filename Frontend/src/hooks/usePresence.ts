"use client";

import { useEffect, useState, type AnimationEvent } from "react";

/** Result of {@link usePresence}. */
export interface UsePresenceResult {
    /** Render the overlay while true: it is open, or still playing its exit animation. */
    mounted: boolean;
    /** True from the moment `open` turns false until the exit animation ends (or the safety timer fires). */
    exiting: boolean;
    /** Attach to the element that carries the exit animation; ends the exit early once it finishes. */
    onAnimationEnd: (e: AnimationEvent<HTMLElement>) => void;
}

/**
 * Keeps an overlay mounted while it animates out.
 *
 * `open` stays the source of truth for behaviour (Escape, scroll lock, focus return): callers
 * keep keying those on `open` so they release immediately. This hook only delays the unmount.
 * The exit ends on the panel's own `animationend`, or after `exitMs + 50` ms if that event never
 * arrives (display:none ancestor, interrupted animation). Reopening during the exit cancels it.
 *
 * Complexity: O(1) per render, one timer per exit. Security: none (no input handled, CWE-n/a).
 *
 * @param open   Whether the overlay is logically open.
 * @param exitMs Exit animation length in ms; must equal the CSS exit duration token.
 */
export function usePresence(open: boolean, exitMs: number): UsePresenceResult {
    const [prevOpen, setPrevOpen] = useState(open);
    const [exiting, setExiting] = useState(false);

    // Derive state from the prop change during render (React-documented pattern; no extra commit).
    if (prevOpen !== open) {
        setPrevOpen(open);
        setExiting(!open);
    }

    useEffect(() => {
        if (!exiting) return;
        const t = setTimeout(() => setExiting(false), exitMs + 50);
        return () => clearTimeout(t);
    }, [exiting, exitMs]);

    const onAnimationEnd = (e: AnimationEvent<HTMLElement>): void => {
        if (exiting && e.target === e.currentTarget) setExiting(false);
    };

    return { mounted: open || exiting, exiting, onAnimationEnd };
}
