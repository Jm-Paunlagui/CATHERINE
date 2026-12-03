/**
 * AppRouter — test stand-in for the old src/App.jsx route table.
 *
 * Builds the route table from the REAL Next.js tree (src/app/[lang]/**\/page.tsx)
 * and wraps each page in the route-group layouts above it ((authenticated),
 * (super-admin), (admin) → ProtectedRoute), inside the real AppShell. So a test
 * that renders <App /> at "/system/data-purge" exercises the same guard and the
 * same chrome the production page does — no hand-maintained route list to drift.
 *
 * Route groups "(x)" are stripped from the URL, exactly like Next. Unknown paths
 * redirect to /page-not-found (IIS serves 404.html in production).
 */
import { lazy, Suspense, use, type ComponentType, type ReactNode } from "react";

import { ErrorBoundary } from "@/components/feedback/ErrorBoundary";
import AppShell from "@/components/layout/AppShell";
import type { Locale } from "@/i18n/config";
import { useLocale } from "@/i18n/LocaleProvider";
import type { LangPageProps } from "@/i18n/server";
import { Navigate, useLocation } from "@/lib/navigation";

type ServerPage = (props: LangPageProps) => Promise<ReactNode>;

/** Native async functions only: sync pages (e.g. the client [lang]/page.tsx) must never be called as functions. */
const isAsyncFn = (fn: unknown): fn is ServerPage => Object.prototype.toString.call(fn) === "[object AsyncFunction]";

/** Cache per page+locale so the promise handed to `use()` is stable across re-renders. */
const rendered = new Map<string, Promise<ReactNode>>();
function renderServerPage(file: string, Page: ServerPage, lang: Locale): Promise<ReactNode> {
    const key = `${file}|${lang}`;
    let p = rendered.get(key);
    if (!p) {
        p = Page({ params: Promise.resolve({ lang }) });
        rendered.set(key, p);
    }
    return p;
}

type Loader = () => Promise<{ default: ComponentType<{ children?: ReactNode }> }>;

const PAGE_PREFIX = "/src/app/[lang]";
const pages = import.meta.glob<{ default: ComponentType | ServerPage }>("/src/app/\\[lang\\]/**/page.tsx");
const layouts = import.meta.glob<{ default: ComponentType<{ children?: ReactNode }> }>("/src/app/\\[lang\\]/**/layout.tsx");

interface RouteEntry {
    /** Locale-free URL path: "/system/data-purge". */
    path: string;
    /** Source file, for diagnostics. */
    file: string;
    Page: ComponentType;
    /** The raw module loader behind `Page`; await it to warm the import outside a test's `findBy` window. */
    load: () => Promise<unknown>;
    /** Outermost → innermost group layouts (the [lang] root layout is excluded). */
    Layouts: ComponentType<{ children?: ReactNode }>[];
}

function urlPathOf(dir: string): string {
    const segments = dir.split("/").filter((s) => s && !/^\(.+\)$/.test(s));
    return `/${segments.join("/")}`;
}

function buildRoutes(): RouteEntry[] {
    return Object.entries(pages).map(([file, load]) => {
        const dir = file.slice(PAGE_PREFIX.length).replace(/\/page\.tsx$/, "");
        const parts = dir.split("/").filter(Boolean);
        const layoutLoaders: Loader[] = [];
        for (let i = 1; i <= parts.length; i++) {
            const key = `${PAGE_PREFIX}/${parts.slice(0, i).join("/")}/layout.tsx`;
            const loader = layouts[key];
            if (loader) layoutLoaders.push(loader);
        }
        const Page = lazy(async () => {
            const mod = await load();
            const P = mod.default;
            if (!isAsyncFn(P)) return { default: P as ComponentType };
            // Async server page: resolve it for the active locale (routeLocale reads the same params Next passes).
            return {
                default: function ServerPageHost() {
                    const lang = useLocale();
                    return <>{use(renderServerPage(file, P, lang))}</>;
                },
            };
        });
        return { path: urlPathOf(dir), file, Page, load, Layouts: layoutLoaders.map((l) => lazy(l)) };
    });
}

/** Every page in the app tree, by locale-free path. */
export const APP_ROUTES: readonly RouteEntry[] = buildRoutes();

export function findRoute(pathname: string): RouteEntry | undefined {
    return APP_ROUTES.find((r) => r.path === pathname);
}

function RouteOutlet() {
    const { pathname } = useLocation();
    const route = findRoute(pathname);
    if (!route) return <Navigate to="/page-not-found" replace />;
    const page = <route.Page />;
    return (
        <>
            {route.Layouts.reduceRight<ReactNode>(
                (child, Layout) => (
                    <Layout>{child}</Layout>
                ),
                page,
            )}
        </>
    );
}

/** Drop-in replacement for the removed `<App />`: shell + the route resolved from the memory URL. */
export default function App() {
    const { pathname } = useLocation();
    return (
        <AppShell>
            {/* Stand-in for Next's per-segment error.tsx (reset on navigation) and loading.tsx. */}
            <ErrorBoundary key={pathname}>
                <Suspense fallback={null}>
                    <RouteOutlet />
                </Suspense>
            </ErrorBoundary>
        </AppShell>
    );
}
