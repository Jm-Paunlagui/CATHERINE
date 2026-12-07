/**
 * virtualViewport.ts — gives jsdom (no layout) the sizes TanStack Virtual reads, so a virtualised
 * <Table> mounts a real window of rows.
 *
 * The scroller (`[data-table-scroller]`) reports `viewportPx`, mounted rows (`tr[data-index]`)
 * report `rowPx`, everything else 0. Width is 800 everywhere. Both the `offset*` pair (row
 * measurement) and the `client*` pair (TanStack Virtual reads the scroller rect from
 * clientWidth/clientHeight) are defined.
 */
import { act, fireEvent } from "@testing-library/react";

/**
 * @param {{ viewportPx?: number; rowPx?: number }} [opts]
 * @returns {() => void} restore function
 */
export function installVirtualViewport({ viewportPx = 600, rowPx = 40 }: { viewportPx?: number; rowPx?: number } = {}): () => void {
    const proto = HTMLElement.prototype;
    const heightOf = (el: HTMLElement): number => {
        if (el.hasAttribute("data-table-scroller")) return viewportPx;
        if (el.matches("tr[data-index]")) return rowPx;
        return 0;
    };
    const props = ["offsetHeight", "clientHeight", "offsetWidth", "clientWidth"] as const;
    const previous = props.map((name) => [name, Object.getOwnPropertyDescriptor(proto, name)] as const);

    for (const name of props) {
        const isHeight = name.endsWith("Height");
        Object.defineProperty(proto, name, {
            configurable: true,
            get(this: HTMLElement): number {
                return isHeight ? heightOf(this) : 800;
            },
        });
    }

    return () => {
        for (const [name, descriptor] of previous) {
            if (descriptor) Object.defineProperty(proto, name, descriptor);
            else Reflect.deleteProperty(proto, name);
        }
    };
}

/** Scrolls an element to `top` and dispatches a scroll event inside act(). */
export function scrollTo(el: Element, top: number): void {
    act(() => {
        el.scrollTop = top;
        fireEvent.scroll(el);
    });
}
