/**
 * Built-output gates: run against `out/` after `bun run build` (`bun run test:built`).
 *
 *   - the theme boot script is present once per page and its sha256 is in every CSP location
 *   - every inline script of every page is covered by that page's CSP
 *   - protected routes ship no protected content and no per-user data in html / RSC .txt
 *   - the English-only dictionary text never reaches client chunks or non-English pages (A2)
 *   - German help page: lang, title, real h1, no loading-screen-only body
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { beforeAll, describe, expect, it } from "vitest";

import { THEME_BOOT_SCRIPT } from "@/app/themeBootScript";

import { loadingTitle, visibleText } from "./loadingScreen";

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../out");
const LOCALES = ["en", "it", "es", "fr", "de"] as const;

/** Strings that exist only in protected views (confirmed by grep of src/). */
const PROTECTED_SENTINELS = ["Data Purge, Backup", "Access Control"];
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

describe("protected routes ship no protected or per-user content (B2 / §2b)", () => {
    const PROTECTED_ROUTE_PATHS = ["dashboard", "auth/change-password", "system/admin-management", "system/logging-and-observability", "system/data-integrity", "system/data-purge", "support/dev-docs", "support/architecture", "support/runtime"] as const;

    const PROTECTED_ROUTE_SENTINELS: Readonly<Record<string, string>> = {
        "src/features/dashboard": "No features are assigned to your role yet.",
        "src/features/auth": "Please create a new password. It must meet all the requirements shown below.",
        "src/features/systemadmin/adminmanagement": "Manage who has Super Admin, Admin, and User access to this system.",
        "src/features/systemadmin/logsmanagement": "Observe the Four Golden Signals, investigate individual traces, and manage log retention.",
        "src/features/systemadmin/integrity": "Per-table HMAC tamper monitoring for every registered table.",
        "src/features/systemadmin/datapurge": "Manage scheduled database backups, permanently delete platform data with a mandatory backup, or restore from a previously downloaded archive.",
        "src/features/support/devdocs": "Internal architecture reference. Administrators only.",
        "src/features/support/architecture": "Interactive system map and request flows. Super Admins only.",
        "src/features/support/runtime": "server simulation. Super Admins only.",
    };

    function protectedPageDirs(): string[] {
        return LOCALES.flatMap((locale) => PROTECTED_ROUTE_PATHS.map((route) => path.join(OUT, locale, route)));
    }

    it("requires all 45 protected route output directories; pages stay sentinel-free loading screens", () => {
        const dirs = protectedPageDirs();
        expect(dirs).toHaveLength(45);
        expect(new Set(dirs).size).toBe(45);
        const missing = dirs.filter((dir) => !existsSync(dir));
        expect(missing.map(rel), `Missing protected route output directories: ${missing.map(rel).join(", ")}`).toEqual([]);

        const leaks: string[] = [];
        for (const dir of dirs) {
            const locale = LOCALES.find((candidate) => rel(dir).startsWith(`${candidate}/`));
            if (!locale) throw new Error(`No locale in ${rel(dir)}`);
            const files = readdirSync(dir).filter((f) => f === "index.html" || f.endsWith(".txt"));
            for (const f of files) {
                const text = read(path.join(dir, f));
                for (const s of PROTECTED_SENTINELS) if (text.includes(s)) leaks.push(`${rel(path.join(dir, f))}: ${s}`);
            }
            expect(visibleText(read(path.join(dir, "index.html"))), rel(dir)).toContain(loadingTitle(locale));
        }
        expect(leaks).toEqual([]);
    });

    it("ships every protected-view sentinel in a client chunk, never in any HTML or RSC text", () => {
        const clientChunks = allFiles.filter((file) => rel(file).startsWith("_next/static/") && file.endsWith(".js"));
        expect(clientChunks.length).toBeGreaterThan(0);

        const sentinels = Object.entries(PROTECTED_ROUTE_SENTINELS);
        const foundInChunks = new Set<string>();
        for (const file of clientChunks) {
            const text = read(file);
            for (const [featureFolder, sentinel] of sentinels) {
                if (text.includes(sentinel)) foundInChunks.add(featureFolder);
            }
        }
        for (const [featureFolder, sentinel] of sentinels) {
            expect(foundInChunks.has(featureFolder), `No client chunk contains ${featureFolder} sentinel: ${sentinel}`).toBe(true);
        }

        const htmlOrTextFiles = allFiles.filter((file) => /\.(html|txt)$/.test(file));
        const leaks: string[] = [];
        for (const file of htmlOrTextFiles) {
            const text = read(file);
            for (const [featureFolder, sentinel] of sentinels) {
                if (text.includes(sentinel)) leaks.push(`${rel(file)}: ${featureFolder} sentinel`);
            }
        }
        expect(leaks).toEqual([]);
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
