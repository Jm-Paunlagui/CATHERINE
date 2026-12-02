/**
 * setup.ts — global test bootstrap, loaded once by vitest (setupFiles).
 *
 * Wires three things every test file relies on:
 *
 *   1. jest-dom matchers  — `toBeInTheDocument`, `toHaveClass`, … on `expect`.
 *   2. RTL auto-cleanup   — unmount every rendered tree after each test so DOM
 *                            state and effects never leak into the next test.
 *   3. MSW lifecycle      — one node server for the whole run:
 *        listen({ onUnhandledRequest: "error" }) → an un-stubbed request is a
 *          test bug, not a silent pass-through to a real backend.
 *        resetHandlers() after each test → per-test `server.use(...)` overrides
 *          never bleed into the next test.
 *        close() at the end → no dangling interceptor between runs.
 *
 * Pure-function suites (e.g. the money formatter tests) do not hit the network;
 * the MSW server sits idle for them and costs nothing.
 */

/// <reference types="vitest/jsdom" />
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { server } from "@test/helpers/msw/server";

// Node >= 25 ships its own global Web Storage (Storage + undefined localStorage without --localstorage-file), which shadows jsdom's.
if (typeof jsdom !== "undefined" && !(globalThis.localStorage instanceof jsdom.window.Storage)) {
    for (const key of ["Storage", "localStorage", "sessionStorage"] as const) {
        Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: jsdom.window[key] });
    }
}

// next/font/local is compiled away by Next's SWC loader; under Vitest the raw import throws. Stub the shape app code reads.
vi.mock("next/font/local", () => ({ default: () => ({ className: "font-stub", variable: "--font-aumovio-stub", style: { fontFamily: "stub" } }) }));

beforeAll(() => {
    server.listen({ onUnhandledRequest: "error" });
});

afterEach(() => {
    cleanup();
    server.resetHandlers();
});

afterAll(() => {
    server.close();
});
