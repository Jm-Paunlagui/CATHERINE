/**
 * routeViewStub.tsx — Marker component factory for route-table tests.
 *
 * WHY THIS EXISTS
 *   The route table (test/helpers/AppRouter.tsx, built from the Next.js tree
 *   under src/app/[lang]/) is a set of page modules, a stack of
 *   `<ProtectedRoute>` route-group layouts, and the AppShell chrome conditionals. The thing
 *   under test is "does path X resolve to view Y, behind gate Z" — the views
 *   themselves already have their own feature suites, and mounting the real
 *   ones would mean standing up the MSW surface of every feature in the app
 *   just to prove the router wired them up.
 *
 *   So the route-table tests mock each `*.view` module to a marker rendered by
 *   this factory. Everything else in the route table stays REAL:
 *   the route tree, ProtectedRoute + AuthService.isAuth() over MSW,
 *   Suspense, the ErrorBoundary, and every chrome component.
 *
 *   Nothing here is ever asserted as "a mock was called" — the assertion is
 *   always that this marker's TEXT is in the document, i.e. that the router
 *   really rendered that route's element.
 *
 * The marker text is the module's own path so a failure names the module that
 * did (or did not) render, not an anonymous "stub".
 */

import type { ReactElement } from "react";

/**
 * @param {string} name module path fragment, e.g. "dashboard/Dashboard"
 * @returns {() => import('react').ReactElement} a component rendering `view:<name>`
 */
export function makeStubView(name: string): (() => ReactElement) & { displayName: string } {
    function StubView(): ReactElement {
        return <div data-testid="route-view">{`view:${name}`}</div>;
    }
    StubView.displayName = `StubView(${name})`;
    return StubView;
}

export default makeStubView;
