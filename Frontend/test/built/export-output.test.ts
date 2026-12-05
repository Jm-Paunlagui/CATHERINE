/**
 * Built-output gates: run against `out/` after `bun run build` (`bun run test:built`).
 *
 *   - the theme boot script is present once per page and its sha256 is in every CSP location
 *   - every inline script of every page is covered by that page's CSP
 *   - protected routes ship no secrets or per-user data; their static UI copy is public by design (this
 *     static export has no server-side gate), but each page's copy stays under its own route directory
 *   - the English-only dictionary text never reaches client chunks or non-English pages (A2)
 *   - German help page: lang, title, real h1, no loading-screen-only body
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { beforeAll, describe, expect, it } from "vitest";

import { THEME_BOOT_SCRIPT } from "@/app/themeBootScript";
import type { AuthText } from "@/features/auth/i18n/en-US";
import type { DashboardText } from "@/features/dashboard/i18n/en-US";
import type { ArchitectureText } from "@/features/support/architecture/i18n/en-US";
import type { DevDocsText } from "@/features/support/devdocs/i18n/en-US";
import type { RuntimeText } from "@/features/support/runtime/i18n/en-US";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

import { loadingTitle, visibleText } from "./loadingScreen";
import { containment, findSecrets, SECRET_KINDS, sentinelForms } from "./protectedGuards";

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../out");
const SRC = path.resolve(OUT, "../src");
const LOCALES = ["en", "it", "es", "fr", "de"] as const;

/** Text that exists ONLY in the English source dictionary (the meta description). */
const ENGLISH_ONLY = "Next.js + Express + Oracle application template";
const INLINE_SCRIPT_RE = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;

function walk(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const full = path.join(dir, e.name);
        return e.isDirectory() ? walk(full) : [full];
    });
}

const sha = (body: string): string => `'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`;
const rel = (file: string): string => path.relative(OUT, file).split(path.sep).join("/");
const read = (file: string): string => readFileSync(file, "utf8");

function unescapeXmlAttr(value: string): string {
    return value.replaceAll("&lt;", "<").replaceAll("&quot;", '"').replaceAll("&amp;", "&");
}

let allFiles: string[];
let htmlFiles: string[];
let webConfig: string;
let sitePolicy: string;
const locationPolicies = new Map<string, string>();

beforeAll(() => {
    if (!existsSync(path.join(OUT, "Web.config"))) throw new Error("out/Web.config missing — run bun run build first");
    allFiles = walk(OUT);
    htmlFiles = allFiles.filter((f) => f.endsWith(".html"));
    webConfig = read(path.join(OUT, "Web.config"));

    const [head, ...locations] = webConfig.split('<location path="');
    const siteMatch = /<add name="Content-Security-Policy" value="([^"]*)"/.exec(head ?? "");
    sitePolicy = unescapeXmlAttr(siteMatch?.[1] ?? "");
    for (const block of locations) {
        const loc = block.slice(0, block.indexOf('"'));
        const m = /<add name="Content-Security-Policy" value="([^"]*)"/.exec(block);
        if (m?.[1]) locationPolicies.set(loc, unescapeXmlAttr(m[1]));
    }
});

describe("theme boot script (D4 / S3)", () => {
    it("its sha256 is in the site-wide CSP and in EVERY <location> policy", () => {
        const hash = sha(THEME_BOOT_SCRIPT);
        expect(sitePolicy).toContain(hash);
        expect(locationPolicies.size).toBeGreaterThan(50);
        const missing = [...locationPolicies].filter(([, policy]) => !policy.includes(hash)).map(([loc]) => loc);
        expect(missing).toEqual([]);
    });

    it("every locale page and the 404 contain the script exactly once", () => {
        const needle = `<script>${THEME_BOOT_SCRIPT}</script>`;
        const pages = htmlFiles.filter((f) => LOCALES.some((l) => rel(f).startsWith(`${l}/`)) || rel(f) === "404.html");
        expect(pages.length).toBeGreaterThan(120);
        const wrong = pages.filter((f) => read(f).split(needle).length - 1 !== 1).map(rel);
        expect(wrong).toEqual([]);
    });

    it("every inline script of every page is covered by its CSP", () => {
        const uncovered: string[] = [];
        for (const file of htmlFiles) {
            const r = rel(file);
            const location = r.replace(/\/?index\.html$/, "");
            const policy = locationPolicies.get(location) ?? sitePolicy;
            for (const m of read(file).matchAll(INLINE_SCRIPT_RE)) {
                const body = m[1] ?? "";
                if (body.length > 0 && !policy.includes(sha(body))) uncovered.push(r);
            }
        }
        expect([...new Set(uncovered)]).toEqual([]);
    });

    it("no policy allows unsafe-inline / unsafe-eval in script-src", () => {
        for (const policy of [sitePolicy, ...locationPolicies.values()]) {
            const scriptSrc = /script-src([^;]*)/.exec(policy)?.[1] ?? "";
            expect(scriptSrc).not.toContain("unsafe-inline");
            expect(scriptSrc).not.toContain("unsafe-eval");
        }
    });
});

/* Locale modules are read directly: the i18n index modules are server-only registries. */
const dashboardLocales = import.meta.glob<DashboardText>("/src/features/dashboard/i18n/*.ts", { eager: true, import: "default" });
const authLocales = import.meta.glob<AuthText>("/src/features/auth/i18n/*.ts", { eager: true, import: "default" });
const systemAdminLocales = import.meta.glob<SystemAdminText>("/src/features/systemadmin/i18n/*.ts", { eager: true, import: "default" });
const devDocsLocales = import.meta.glob<DevDocsText>("/src/features/support/devdocs/i18n/*.ts", { eager: true, import: "default" });
const architectureLocales = import.meta.glob<ArchitectureText>("/src/features/support/architecture/i18n/*.ts", { eager: true, import: "default" });
const runtimeLocales = import.meta.glob<RuntimeText>("/src/features/support/runtime/i18n/*.ts", { eager: true, import: "default" });

type Locale = (typeof LOCALES)[number];

function localeText<T>(modules: Record<string, T>, locale: Locale): T {
    const name = locale === "en" ? "en-US" : locale;
    const found = Object.entries(modules).find(([file]) => file.endsWith(`/${name}.ts`))?.[1];
    if (!found) throw new Error(`No ${name} locale module among ${Object.keys(modules).join(", ")}`);
    return found;
}

describe("protected routes ship no secrets or per-user data; static UI copy is public by design", () => {
    const PROTECTED_ROUTE_PATHS = ["dashboard", "auth/change-password", "system/admin-management", "system/logging-and-observability", "system/data-integrity", "system/data-purge", "support/dev-docs", "support/architecture", "support/runtime"] as const;
    const PROTECTED_GROUPS = ["(authenticated)", "(super-admin)", "(admin)"] as const;
    const I18N_MODULES = ["dashboard", "auth", "systemadmin", "support/devdocs", "support/architecture", "support/runtime"] as const;

    /** One string per route that identifies that route's own copy. */
    const ROUTE_SENTINELS: Readonly<Record<(typeof PROTECTED_ROUTE_PATHS)[number], (locale: Locale) => string>> = {
        dashboard: (l) => localeText(dashboardLocales, l).noFeatures,
        "auth/change-password": (l) => localeText(authLocales, l).changePassword.standardSubtitle,
        "system/admin-management": (l) => localeText(systemAdminLocales, l).adminManagement.description,
        "system/logging-and-observability": (l) => localeText(systemAdminLocales, l).logsManagement.description,
        "system/data-integrity": (l) => localeText(systemAdminLocales, l).integrity.description,
        "system/data-purge": (l) => localeText(systemAdminLocales, l).dataPurge.description,
        "support/dev-docs": (l) => localeText(devDocsLocales, l).subtitle,
        "support/architecture": (l) => localeText(architectureLocales, l).subtitle,
        "support/runtime": (l) => localeText(runtimeLocales, l).subtitle,
    };

    function protectedPageDirs(): string[] {
        return LOCALES.flatMap((locale) => PROTECTED_ROUTE_PATHS.map((route) => path.join(OUT, locale, route)));
    }

    function protectedPageSources(): { route: string; file: string }[] {
        return PROTECTED_GROUPS.flatMap((group) => {
            const root = path.join(SRC, "app/[lang]", group);
            return walk(root)
                .filter((file) => path.basename(file) === "page.tsx")
                .map((file) => ({ route: path.relative(root, path.dirname(file)).split(path.sep).join("/"), file }));
        });
    }

    function secretOffenders(files: string[]): string[] {
        return files.flatMap((file) => findSecrets(read(file)).map((hit) => `${path.relative(path.dirname(OUT), file)}: ${hit}`));
    }

    it("lists exactly the page.tsx routes of the three protected groups", () => {
        expect(
            protectedPageSources()
                .map((p) => p.route)
                .sort(),
        ).toEqual([...PROTECTED_ROUTE_PATHS].sort());
    });

    it("requires all 45 protected route output directories, each a noindex loading screen", () => {
        const dirs = protectedPageDirs();
        expect(dirs).toHaveLength(45);
        expect(new Set(dirs).size).toBe(45);
        const missing = dirs.filter((dir) => !existsSync(dir));
        expect(missing.map(rel), `Missing protected route output directories: ${missing.map(rel).join(", ")}`).toEqual([]);

        for (const dir of dirs) {
            const locale = LOCALES.find((candidate) => rel(dir).startsWith(`${candidate}/`));
            if (!locale) throw new Error(`No locale in ${rel(dir)}`);
            const html = read(path.join(dir, "index.html"));
            expect(visibleText(html), rel(dir)).toContain(loadingTitle(locale));
            expect(html, rel(dir)).toMatch(/<meta name="robots" content="[^"]*noindex[^"]*"/);
        }
    });

    it("keeps each route's copy under its own <locale>/<route>/ directory", () => {
        const files = new Map(allFiles.filter((f) => /\.(html|txt)$/.test(f)).map((f) => [rel(f), read(f)]));
        const vacuous: string[] = [];
        const misplaced: string[] = [];
        for (const locale of LOCALES) {
            for (const route of PROTECTED_ROUTE_PATHS) {
                const sentinel = ROUTE_SENTINELS[route](locale);
                expect(sentinel.length, `${locale}/${route} sentinel too short to identify a route`).toBeGreaterThan(20);
                const result = containment(files, sentinel, `${locale}/${route}`);
                if (result.hits.length === 0) vacuous.push(`${locale}/${route}`);
                misplaced.push(...result.misplaced.map((file) => `${file}: copy of ${locale}/${route}`));
            }
        }
        expect(vacuous, "sentinel found nowhere, so containment proves nothing").toEqual([]);
        expect(misplaced).toEqual([]);
    });

    it("no file of the 45 protected directories carries a secret shape", () => {
        const files = protectedPageDirs().flatMap(walk);
        expect(files.length).toBeGreaterThanOrEqual(45);
        expect(secretOffenders(files)).toEqual([]);
    });

    it("no locale source of a protected module carries a secret shape", () => {
        const files = I18N_MODULES.flatMap((module) => walk(path.join(SRC, "features", module, "i18n"))).filter((f) => f.endsWith(".ts"));
        for (const feature of I18N_MODULES) {
            for (const name of ["en-US", "it", "es", "fr", "de"]) expect(files).toContain(path.join(SRC, "features", feature, "i18n", `${name}.ts`));
        }
        expect(secretOffenders(files)).toEqual([]);
    });

    /*
     * test/unit/app/protectedBoundary.test.ts already pins the exact import list (so no fs), the single
     * `<View text={...} />` return and the server-only registry. Only what it leaves open is checked here.
     */
    it("feeds each view from get*Text only; no page reads process or calls fetch", () => {
        const pages = protectedPageSources();
        expect(pages).toHaveLength(9);
        for (const { route, file } of pages) {
            const source = read(file);
            expect(source, route).toMatch(/return <View text=\{get[A-Za-z]+Text\((?:lang|await routeLocale\(params\))\)(?:\.[A-Za-z]+)?\} \/>;/);
            expect(source, route).not.toMatch(/\bprocess\b|\bfetch\b/);
        }
    });

    it("no html / txt carries user data shapes or session storage keys", () => {
        const patterns = [/\\?"(firstName|lastName|userId|segmentDesc)\\?"\s*:/, /user_display|user_session|session_exp/, /\\?"role\\?"\s*:\s*\\?"(SUPER_ADMIN|ADMIN|USER)\\?"/];
        const offenders: string[] = [];
        for (const file of allFiles.filter((f) => /\.(html|txt)$/.test(f))) {
            const text = read(file);
            for (const re of patterns) if (re.test(text)) offenders.push(`${rel(file)}: ${re}`);
        }
        expect(offenders).toEqual([]);
    });
});

describe("protected-route matchers bite on planted input", () => {
    const PLANTED: Readonly<Record<string, readonly string[]>> = {
        jwt: ["eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJwbGFudGVkIn0"],
        privateKey: ["-----BEGIN RSA PRIVATE KEY-----", "-----BEGIN PRIVATE KEY-----"],
        argon2Hash: ["$argon2id$v=19$m=65536"],
        demoPassword: ["Demo@123"],
        seedCommand: ["bun run db:seed"],
        privateIpv4: ["10.1.2.3", "192.168.0.10", "172.31.255.1", "host 10.0.0.1."],
        loopbackHost: ["localhost:3000", "127.0.0.1"],
        filesystemPath: ["/Users/someone/app", "/home/deploy/app", "C:\\\\inetpub"],
        connectionString: ["mongodb://db", "ldap://dir"],
        secretName: ["JWT_SECRET", "SMTP_PASSWORD=x"],
        bearerToken: ["Bearer abcdef123456"],
        email: ["someone@corp.internal", "a@example.com.evil.net"],
    };

    it("has a planted sample for every secret kind", () => {
        expect(Object.keys(PLANTED).sort()).toEqual([...SECRET_KINDS].sort());
    });

    it.each(Object.entries(PLANTED))("detects %s", (kind, samples) => {
        for (const sample of samples) expect(findSecrets(`<p>${sample}</p>`).join("\n"), sample).toContain(`${kind}: `);
    });

    it("ignores placeholder emails, public addresses and version-like numbers", () => {
        expect(findSecrets(String.raw`user@example.com utente@esempio.com 8.8.8.8 172.32.0.1 110.1.2.3 1.10.2.3.4 Gesamtgröße:\" dateTime:\n`)).toEqual([]);
    });

    it("flags a sentinel outside its owning directory, in escaped forms too", () => {
        const sentinel = `L'accès "réservé" aux administrateurs`;
        for (const form of sentinelForms(sentinel)) {
            const files = new Map([
                ["fr/dashboard/index.html", form],
                ["fr/home/index.txt", form],
                ["de/dashboard/index.html", form],
            ]);
            expect(containment(files, sentinel, "fr/dashboard").misplaced, form).toEqual(["fr/home/index.txt", "de/dashboard/index.html"]);
        }
        expect(containment(new Map([["fr/dashboard/index.html", "nothing"]]), sentinel, "fr/dashboard").hits).toEqual([]);
    });
});

describe("A2 — dictionaries are server-only", () => {
    it("English-only text is absent from client chunks and every non-English locale page", () => {
        const offenders = allFiles
            .filter((f) => (rel(f).startsWith("_next/static/") && f.endsWith(".js")) || (LOCALES.some((locale) => locale !== "en" && rel(f).startsWith(`${locale}/`)) && /\.(html|txt)$/.test(f)))
            .filter((f) => read(f).includes(ENGLISH_ONLY));
        expect(offenders.map(rel)).toEqual([]);
    });

    it("positive control: the English home page carries it", () => {
        expect(read(path.join(OUT, "en/home/index.html"))).toContain(ENGLISH_ONLY);
    });
});

describe("German help page prerenders real markup", () => {
    const html = (): string => read(path.join(OUT, "de/about/help/index.html"));

    it("has lang=de, the German title and the real h1", () => {
        const page = html();
        expect(page).toContain('<html lang="de"');
        expect(page).toContain("<title>Hilfecenter · CATHERINE</title>");
        expect(page).toMatch(/<h1[^>]*>Hilfe<span[^>]*>center<\/span><\/h1>/);
    });

    it("is not the loading screen", () => {
        expect(visibleText(html())).not.toContain(loadingTitle("de"));
    });

    it("is inline markup: no Suspense fallback, no streamed hidden segment (C1)", () => {
        const page = html();
        expect(page).not.toContain("<!--$?-->");
        expect(page).not.toContain('<div hidden id="S:');
        expect(page.indexOf("<h1")).toBeGreaterThan(page.indexOf("<main"));
    });
});

describe("C2 — AUMOVIO Screen via next/font/local", () => {
    // 404.html (global-not-found) gets the class + CSS @font-face but Next emits no font preload links for it.
    it("404.html carries the font class on <html>", () => {
        expect(read(path.join(OUT, "404.html"))).toMatch(/<html [^>]*class="[^"]*_variable/);
    });

    it.each(["en/home/index.html", "de/about/help/index.html"])("%s preloads both faces same-origin and carries the font class on <html>", (file) => {
        const page = read(path.join(OUT, file));
        const preloads = [...page.matchAll(/<link rel="preload" href="([^"]+)" as="font"[^>]*>/g)].map((m) => m[1] ?? "");
        expect(preloads.filter((h) => h.startsWith("/_next/static/media/AUMOVIOScreen_"))).toHaveLength(2);
        for (const href of preloads) expect(existsSync(path.join(OUT, href))).toBe(true);
        expect(page).toMatch(/<html [^>]*class="[^"]*_variable/);
    });

    it("emits @font-face from the Next CSS only; index.css declares none", () => {
        const css = allFiles
            .filter((f) => f.endsWith(".css") && rel(f).startsWith("_next/static/"))
            .map(read)
            .join("\n");
        expect(css).toMatch(/@font-face\{font-family:aumovio;src:url\(\.\.\/media\/AUMOVIOScreen_Regular/);
        expect(read(path.resolve(OUT, "../src/assets/styles/index.css"))).not.toContain("@font-face");
    });
});
