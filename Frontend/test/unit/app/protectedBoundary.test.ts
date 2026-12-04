/**
 * Protected App Router routes stay static server boundaries around client islands.
 * Route modules are inspected as source, never imported. A page's only job is to pick the locale's
 * text from its server-only registry and hand it to the client view as a serialisable prop.
 */
import path from "node:path";

import { describe, expect, it } from "vitest";

import { getAuthText } from "@/features/auth/i18n";
import { getDashboardText } from "@/features/dashboard/i18n";
import { getArchitectureText } from "@/features/support/architecture/i18n";
import { getDevDocsText } from "@/features/support/devdocs/i18n";
import { getRuntimeText } from "@/features/support/runtime/i18n";
import { getSystemAdminText } from "@/features/systemadmin/i18n";
import { LOCALES, type Locale } from "@/i18n/config";

const sourceFiles = import.meta.glob<string>("/src/**/*.{ts,tsx,js,jsx}", {
    query: "?raw",
    import: "default",
    eager: true,
});

const protectedLayouts = ["/src/app/[lang]/(authenticated)/layout.tsx", "/src/app/[lang]/(admin)/layout.tsx", "/src/app/[lang]/(super-admin)/layout.tsx"] as const;

const protectedPages = {
    "/src/app/[lang]/(authenticated)/dashboard/page.tsx": {
        viewImport: "@/features/dashboard/Dashboard.view",
        viewSource: "/src/features/dashboard/Dashboard.view.tsx",
        textImport: "@/features/dashboard/i18n",
        text: (locale: Locale) => getDashboardText(locale),
    },
    "/src/app/[lang]/(authenticated)/auth/change-password/page.tsx": {
        viewImport: "@/features/auth/ChangePassword.view",
        viewSource: "/src/features/auth/ChangePassword.view.tsx",
        textImport: "@/features/auth/i18n",
        text: (locale: Locale) => getAuthText(locale).changePassword,
    },
    "/src/app/[lang]/(admin)/support/dev-docs/page.tsx": {
        viewImport: "@/features/support/devdocs/DevDocs.view",
        viewSource: "/src/features/support/devdocs/DevDocs.view.tsx",
        textImport: "@/features/support/devdocs/i18n",
        text: (locale: Locale) => getDevDocsText(locale),
    },
    "/src/app/[lang]/(super-admin)/system/admin-management/page.tsx": {
        viewImport: "@/features/systemadmin/adminmanagement/AdminManagement.view",
        viewSource: "/src/features/systemadmin/adminmanagement/AdminManagement.view.tsx",
        textImport: "@/features/systemadmin/i18n",
        text: (locale: Locale) => getSystemAdminText(locale).adminManagement,
    },
    "/src/app/[lang]/(super-admin)/system/logging-and-observability/page.tsx": {
        viewImport: "@/features/systemadmin/logsmanagement/LogsManagement.view",
        viewSource: "/src/features/systemadmin/logsmanagement/LogsManagement.view.tsx",
        textImport: "@/features/systemadmin/i18n",
        text: (locale: Locale) => getSystemAdminText(locale).logsManagement,
    },
    "/src/app/[lang]/(super-admin)/system/data-integrity/page.tsx": {
        viewImport: "@/features/systemadmin/integrity/IntegrityCenter.view",
        viewSource: "/src/features/systemadmin/integrity/IntegrityCenter.view.tsx",
        textImport: "@/features/systemadmin/i18n",
        text: (locale: Locale) => getSystemAdminText(locale).integrity,
    },
    "/src/app/[lang]/(super-admin)/system/data-purge/page.tsx": {
        viewImport: "@/features/systemadmin/datapurge/DataPurge.view",
        viewSource: "/src/features/systemadmin/datapurge/DataPurge.view.tsx",
        textImport: "@/features/systemadmin/i18n",
        text: (locale: Locale) => getSystemAdminText(locale).dataPurge,
    },
    "/src/app/[lang]/(super-admin)/support/architecture/page.tsx": {
        viewImport: "@/features/support/architecture/Architecture.view",
        viewSource: "/src/features/support/architecture/Architecture.view.tsx",
        textImport: "@/features/support/architecture/i18n",
        text: (locale: Locale) => getArchitectureText(locale),
    },
    "/src/app/[lang]/(super-admin)/support/runtime/page.tsx": {
        viewImport: "@/features/support/runtime/Runtime.view",
        viewSource: "/src/features/support/runtime/Runtime.view.tsx",
        textImport: "@/features/support/runtime/i18n",
        text: (locale: Locale) => getRuntimeText(locale),
    },
} as const;

const protectedRouteSource = "/src/components/routing/ProtectedRoute.tsx";
const protectedGroupPage = /^\/src\/app\/\[lang\]\/\((?:authenticated|admin|super-admin)\)\//;
const clientDirective = /^\s*["']use client["'];?/m;

function importSpecifiers(source: string): string[] {
    const specifiers: string[] = [];
    const imports = /\b(?:import|export)\s+(?:type\s+)?(?:[\w$*{},\s]+?\s+from\s+)?["']([^"']+)["']/g;
    for (const match of source.matchAll(imports)) {
        if (match[1]) specifiers.push(match[1]);
    }
    const dynamicImports = /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g;
    for (const match of source.matchAll(dynamicImports)) {
        if (match[1]) specifiers.push(match[1]);
    }
    return specifiers;
}

function isProtectedPage(file: string): boolean {
    return protectedGroupPage.test(file) && file.endsWith("/page.tsx");
}

function normalizedModuleTarget(sourceFile: string, specifier: string): string | null {
    let target: string;
    if (specifier.startsWith("@/")) {
        target = path.posix.normalize(`/src/${specifier.slice(2)}`);
    } else if (specifier.startsWith(".")) {
        target = path.posix.normalize(path.posix.join(path.posix.dirname(sourceFile), specifier));
    } else {
        return null;
    }
    return target.replace(/\.(?:tsx?|jsx?)$/, "");
}

describe("protected route source boundary", () => {
    it("keeps each protected route-group layout as a server wrapper", () => {
        for (const file of protectedLayouts) {
            const source = sourceFiles[file] ?? "";
            expect(source, `${file} missing`).not.toBe("");
            expect(source, `${file} must not be a client module`).not.toMatch(clientDirective);
            expect(importSpecifiers(source), `${file} must import ProtectedRoute`).toContain("@/components/routing/ProtectedRoute");
            expect(source, `${file} must render ProtectedRoute with a role`).toMatch(/<ProtectedRoute\b[^>]*\brole\s*=/);
            expect(source, `${file} must wrap route children`).toMatch(/<ProtectedRoute\b[^>]*>\s*\{children\}\s*<\/ProtectedRoute>/s);
        }
    });

    it('starts ProtectedRoute.tsx with the "use client" directive', () => {
        const source = sourceFiles[protectedRouteSource] ?? "";
        expect(source, `${protectedRouteSource} missing`).not.toBe("");
        expect(source.trimStart()).toMatch(/^["']use client["'];/);
    });

    it("covers exactly the nine protected route pages in the three protected groups", () => {
        const actualPages = Object.keys(sourceFiles).filter(isProtectedPage).sort();
        expect(actualPages).toEqual(Object.keys(protectedPages).sort());
    });

    it.each(Object.entries(protectedPages))("%s stays a thin server page for its client view", (file, boundary) => {
        const source = sourceFiles[file] ?? "";
        expect(source, `${file} missing`).not.toBe("");
        expect(source, `${file} must not be a client module`).not.toMatch(clientDirective);

        // Exact allow-list: no dictionaries, no *.page module, no client component beyond the one view.
        expect(importSpecifiers(source).sort(), `${file} imports`).toEqual([boundary.viewImport, boundary.textImport, "@/i18n/metadata", "@/i18n/server"].sort());
        expect(source, `${file} must be an async server component`).toMatch(/export default async function Page\(\{ params \}: LangPageProps\)/);
        expect(source, `${file} must render only the view, with its locale text`).toMatch(/\n {4}return <View text=\{[^\n<]+\} \/>;\n\}\s*$/);
        expect(source, `${file} must resolve the locale from the route params`).toContain("await routeLocale(params)");

        const textSource = sourceFiles[`${boundary.textImport.replace("@/", "/src/")}/index.ts`] ?? "";
        expect(textSource.trimStart(), `${boundary.textImport} must be server-only`).toMatch(/^import "server-only";/);

        const viewSource = sourceFiles[boundary.viewSource] ?? "";
        expect(viewSource, `${boundary.viewSource} missing`).not.toBe("");
        expect(viewSource.trimStart(), `${boundary.viewSource} must begin with "use client"`).toMatch(/^["']use client["'];/);
    });

    it.each(Object.entries(protectedPages))("%s passes only serialisable text across the client boundary", (_file, boundary) => {
        for (const locale of LOCALES) {
            const text: unknown = boundary.text(locale);
            // Functions or React elements would fail the static export's server → client serialisation.
            expect(structuredClone(text), locale).toEqual(text);
        }
    });

    it("keeps all nine protected views imported only by their protected route page", () => {
        const expectedImporters = new Map<string, string>();
        for (const [page, boundary] of Object.entries(protectedPages)) {
            expectedImporters.set(normalizedModuleTarget(page, boundary.viewImport) ?? "", page);
        }

        const unexpected: string[] = [];
        for (const [sourceFile, source] of Object.entries(sourceFiles)) {
            for (const specifier of importSpecifiers(source)) {
                const target = normalizedModuleTarget(sourceFile, specifier);
                const expectedPage = target ? expectedImporters.get(target) : undefined;
                if (expectedPage && sourceFile !== expectedPage) unexpected.push(`${sourceFile} imports ${specifier}`);
            }
        }

        expect(unexpected).toEqual([]);
    });
});
