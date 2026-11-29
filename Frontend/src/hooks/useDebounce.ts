/**
 * useDebounce.js — Production-grade debounce hook.
 *
 * Features:
 *   - cancel()  — discard pending update
 *   - flush()   — immediately apply pending update
 *   - leading   — fire on the leading edge (first call), then debounce
 *   - isPending — true while a debounced update is in flight
 *   - maxWait   — force-flush after this many ms even if still changing
 *
 * Usage:
 *   // Basic
 *   const debounced = useDebounce(search, 300);
 *
 *   // With controls
 *   const { value, cancel, flush, isPending } = useDebounce(search, 300, {
 *     leading: false,
 *     maxWait: 1000,
 *   });
 *
 *   // Pass isPending to SearchBar spinner:
 *   <SearchBar isDebouncing={isPending} />
 */

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * @param {*}      value   — reactive value to debounce
 * @param {number} delay   — debounce delay in ms
 * @param {object} options
 * @param {boolean} [options.leading=false]    — also fire immediately on first change
 * @param {number}  [options.maxWait]          — max ms before forced flush
 * @returns {{ value, cancel, flush, isPending }}
 *          Also returns the debounced value directly when destructured as a primitive.
 */
/** Options for {@link useDebounce}. */
export interface UseDebounceOptions {
    /** Apply the first change immediately. */
    leading?: boolean;
    /** Force-flush after this many ms even while changes keep arriving. */
    maxWait?: number;
}

/** Return value of {@link useDebounce}. */
export interface UseDebounceResult<T> {
    value: T;
    cancel: () => void;
    flush: () => void;
    isPending: boolean;
}

type TimerHandle = ReturnType<typeof setTimeout>;

function clearTimer(handle: TimerHandle | null): void {
    if (handle !== null) clearTimeout(handle);
}

export function useDebounce<T>(value: T, delay: number = 300, options: UseDebounceOptions = {}): UseDebounceResult<T> {
    const { leading = false, maxWait } = options;

    const [debounced, setDebounced] = useState(value);
    const [isPending, setIsPending] = useState(false);

    // Refs keep the latest values accessible inside timeouts without stale closures
    const pendingValue = useRef(value);
    const timer = useRef<TimerHandle | null>(null);
    const maxWaitTimer = useRef<TimerHandle | null>(null);
    const leadingFired = useRef(false);
    const isMounted = useRef(true);

    useEffect(() => {
        isMounted.current = true;
        return () => {
            isMounted.current = false;
            // True unmount only (deps: []) — the per-value effect below must NOT
            // clear maxWaitTimer on every keystroke (see its own cleanup comment),
            // so final teardown of both timers happens here instead.
            clearTimer(timer.current);
            clearTimer(maxWaitTimer.current);
        };
    }, []);

    const applyValue = useCallback((v: T, resetLeading: boolean = false) => {
        if (!isMounted.current) return;
        setDebounced(v);
        setIsPending(false);
        if (resetLeading) leadingFired.current = false;
    }, []);

    const cancel = useCallback(() => {
        clearTimer(timer.current);
        clearTimer(maxWaitTimer.current);
        timer.current = null;
        maxWaitTimer.current = null;
        if (isMounted.current) setIsPending(false);
        leadingFired.current = false;
    }, []);

    const flush = useCallback(() => {
        if (timer.current) {
            clearTimer(timer.current);
            clearTimer(maxWaitTimer.current);
            timer.current = null;
            maxWaitTimer.current = null;
            applyValue(pendingValue.current, true);
        }
    }, [applyValue]);

    useEffect(() => {
        pendingValue.current = value;

        // Leading edge: apply immediately on the first change in an idle period
        if (leading && !leadingFired.current) {
            leadingFired.current = true;
            applyValue(value);
        } else {
            setIsPending(true);
        }

        // Clear existing timer
        clearTimer(timer.current);

        // Set debounce timer
        timer.current = setTimeout(() => {
            clearTimer(maxWaitTimer.current);
            maxWaitTimer.current = null;
            timer.current = null;
            applyValue(pendingValue.current, true);
        }, delay);

        // Set maxWait timer (only once per idle period)
        if (maxWait && !maxWaitTimer.current) {
            maxWaitTimer.current = setTimeout(() => {
                clearTimer(timer.current);
                timer.current = null;
                maxWaitTimer.current = null;
                applyValue(pendingValue.current, true);
            }, maxWait);
        }

        return () => {
            // Cleanup fires on EVERY value/delay/leading/maxWait change, not just
            // real unmount — don't call cancel() as that resets leadingFired.
            // Only clear the trailing timer here. maxWaitTimer must NOT be
            // cleared on every keystroke: the guard above is meant
            // to arm it once per idle period/burst and let it keep counting down
            // from the burst's start, so it can force-flush a value even while
            // changes keep arriving faster than `delay`. Clearing it here would
            // restart it on every change in lockstep with `timer`, and since
            // maxWait > delay by convention, `timer` would always fire first and
            // clear it anyway — making it permanently inert. It is reset to null
            // (so a future burst can arm a fresh one) only when it actually
            // fires, when the trailing timer fires naturally, via cancel()/
            // flush(), or on true unmount (see the isMounted effect above).
            clearTimer(timer.current);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value, delay, leading, maxWait]);

    return { value: debounced, cancel, flush, isPending };
}

export default useDebounce;
