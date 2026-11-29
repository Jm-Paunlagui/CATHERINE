/**
 * serverLockDom.noView.test.ts — applyServerLock on a document with no browsing
 * context (`defaultView === null`) is a safe no-op.
 *
 * A detached document (DOMParser output, `createHTMLDocument`, an iframe that
 * was torn down) has no window: there is nothing to observe and no click to
 * block. The lock must return a callable release and never throw — the guard
 * runs inside a layout effect, where a throw would take down the app shell.
 */
import { describe, expect, it } from "vitest";

import { applyServerLock } from "@/components/shared/serverStatus/serverLockDom";

function detachedDocument(): Document {
    const doc = document.implementation.createHTMLDocument("detached");
    doc.body.innerHTML = '<button id="b">b</button><a id="a" href="/x">x</a>';
    return doc;
}

describe("applyServerLock — document without defaultView", () => {
    it("precondition: the detached document really has no defaultView", () => {
        expect(detachedDocument().defaultView).toBeNull();
    });

    it("does not throw and returns a callable release", () => {
        const doc = detachedDocument();
        let release: (() => void) | undefined;
        expect(() => {
            release = applyServerLock(doc);
        }).not.toThrow();
        expect(typeof release).toBe("function");
        expect(() => release?.()).not.toThrow();
    });

    it("leaves the detached document untouched (no lock switch, no inert)", () => {
        const doc = detachedDocument();
        const release = applyServerLock(doc);
        expect(doc.documentElement.hasAttribute("data-server-locked")).toBe(false);
        expect(doc.querySelectorAll("[inert]")).toHaveLength(0);
        expect(doc.querySelectorAll("[data-server-inert]")).toHaveLength(0);
        release();
        expect(doc.querySelectorAll("[inert]")).toHaveLength(0);
    });

    it("does not lock the live document either (the no-op is scoped to the argument)", () => {
        const release = applyServerLock(detachedDocument());
        expect(document.documentElement.hasAttribute("data-server-locked")).toBe(false);
        release();
    });

    it("release is idempotent", () => {
        const release = applyServerLock(detachedDocument());
        expect(() => {
            release();
            release();
        }).not.toThrow();
    });
});
