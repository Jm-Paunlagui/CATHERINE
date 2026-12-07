/**
 * fakeResizeObserver.ts — a controllable ResizeObserver for jsdom (which has none).
 *
 * Every instance is recorded so a test can fire size changes (`fire`) and check that observers were
 * disconnected on unmount (`live()` lists instances that still observe something).
 */
import { vi } from "vitest";

function rect(width: number, height: number): DOMRectReadOnly {
    return { x: 0, y: 0, width, height, top: 0, left: 0, right: width, bottom: height, toJSON: () => ({}) };
}

export class FakeResizeObserver {
    static instances: FakeResizeObserver[] = [];
    readonly targets = new Set<Element>();
    disconnectCalls = 0;
    private readonly callback: ResizeObserverCallback;

    constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
        FakeResizeObserver.instances.push(this);
    }

    observe(target: Element): void {
        this.targets.add(target);
    }

    unobserve(target: Element): void {
        this.targets.delete(target);
    }

    disconnect(): void {
        this.disconnectCalls += 1;
        this.targets.clear();
    }

    /** Delivers one entry per observed target (or only `target` when given) with the given content box. */
    fire(width: number, height: number, target?: Element): void {
        const list = target ? [target] : [...this.targets];
        const entries: ResizeObserverEntry[] = list.map((t) => ({
            target: t,
            contentRect: rect(width, height),
            borderBoxSize: [{ inlineSize: width, blockSize: height }],
            contentBoxSize: [{ inlineSize: width, blockSize: height }],
            devicePixelContentBoxSize: [{ inlineSize: width, blockSize: height }],
        }));
        this.callback(entries, this);
    }

    /** Instances that still observe at least one target. */
    static live(): FakeResizeObserver[] {
        return FakeResizeObserver.instances.filter((o) => o.targets.size > 0);
    }

    /** The first instance observing `target`, if any. */
    static observing(target: Element): FakeResizeObserver | undefined {
        return FakeResizeObserver.instances.find((o) => o.targets.has(target));
    }
}

/**
 * Installs {@link FakeResizeObserver} as the global ResizeObserver (also on `window` when it is a separate object).
 *
 * @returns {() => void} restore function
 */
export function installFakeResizeObserver(): () => void {
    FakeResizeObserver.instances = [];
    const win: { ResizeObserver?: unknown } = window;
    const separateWindow = window !== globalThis;
    const hadOwn = Object.prototype.hasOwnProperty.call(win, "ResizeObserver");
    const previous = win.ResizeObserver;
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    if (separateWindow) win.ResizeObserver = FakeResizeObserver;
    return () => {
        vi.unstubAllGlobals();
        if (separateWindow) {
            if (hadOwn) win.ResizeObserver = previous;
            else Reflect.deleteProperty(win, "ResizeObserver");
        }
        FakeResizeObserver.instances = [];
    };
}
