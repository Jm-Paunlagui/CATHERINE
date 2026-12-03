/**
 * Protected App Router routes stay static server boundaries around client islands.
 * These checks intentionally inspect source instead of importing route modules.
 */
import path from "node:path";

import { describe, expect, it } from "vitest";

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
    },
    "/src/app/[lang]/(authenticated)/auth/change-password/page.tsx": {
        viewImport: "@/features/auth/ChangePassword.view",
        viewSource: "/src/features/auth/ChangePassword.view.tsx",
    },
    "/src/app/[lang]/(admin)/support/dev-docs/page.tsx": {
        viewImport: "@/features/support/devdocs/DevDocs.view",
        viewSource: "/src/features/support/devdocs/DevDocs.view.tsx",
    },
    "/src/app/[lang]/(super-admin)/system/admin-management/page.tsx": {
        viewImport: "@/features/systemadmin/adminmanagement/AdminManagement.view",
        viewSource: "/src/features/systemadmin/adminmanagement/AdminManagement.view.tsx",
    },
    "/src/app/[lang]/(super-admin)/system/logging-and-observability/page.tsx": {
        viewImport: "@/features/systemadmin/logsmanagement/LogsManagement.view",
        viewSource: "/src/features/systemadmin/logsmanagement/LogsManagement.view.tsx",
    },
    "/src/app/[lang]/(super-admin)/system/data-integrity/page.tsx": {
        viewImport: "@/features/systemadmin/integrity/IntegrityCenter.view",
        viewSource: "/src/features/systemadmin/integrity/IntegrityCenter.view.tsx",
    },
    "/src/app/[lang]/(super-admin)/system/data-purge/page.tsx": {
        viewImport: "@/features/systemadmin/datapurge/DataPurge.view",
        viewSource: "/src/features/systemadmin/datapurge/DataPurge.view.tsx",
    },
    "/src/app/[lang]/(super-admin)/support/architecture/page.tsx": {
        viewImport: "@/features/support/architecture/Architecture.view",
        viewSource: "/src/features/support/architecture/Architecture.view.tsx",
    },
    "/src/app/[lang]/(super-admin)/support/runtime/page.tsx": {
        viewImport: "@/features/support/runtime/Runtime.view",
        viewSource: "/src/features/support/runtime/Runtime.view.tsx",
    },
} as const;

const protectedRouteSource = "/src/components/routing/ProtectedRoute.tsx";
const protectedGroupPage = /^\/src\/app\/\[lang\]\/\((?:authenticated|admin|super-admin)\)\//;
const clientDirective = /^\s*["']use client["'];?/m;
const featureViewModule = /(?:^|\/)[^/]+\.view(?:\.[cm]?[jt]sx?)?$/;
const pageModule = /(?:^|\/)[^/]+\.page(?:\.[^/]+)?$/;
const featureI18nModule = /^(?:@\/features\/|\.{1,2}\/).+\/i18n(?:\/|$)/;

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

        const imports = importSpecifiers(source);
        expect(imports, `${file} must not import server locale helpers`).not.toContain("@/i18n/server");
        expect(imports.some((specifier) => specifier === "@/i18n/dictionaries" || specifier.startsWith("@/i18n/dictionaries/"))).toBe(false);
        expect(
            imports.some((specifier) => pageModule.test(specifier)),
            `${file} must not import a *.page module`,
        ).toBe(false);
        expect(
            imports.some((specifier) => featureI18nModule.test(specifier)),
            `${file} must not import a feature i18n loader`,
        ).toBe(false);

        const viewImports = imports.filter((specifier) => featureViewModule.test(specifier));
        expect(viewImports, `${file} must import exactly one feature *.view module`).toEqual([boundary.viewImport]);

        const viewSource = sourceFiles[boundary.viewSource] ?? "";
        expect(viewSource, `${boundary.viewSource} missing`).not.toBe("");
        expect(viewSource.trimStart(), `${boundary.viewSource} must begin with "use client"`).toMatch(/^["']use client["'];/);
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
