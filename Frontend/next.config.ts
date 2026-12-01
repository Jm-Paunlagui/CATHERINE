/**
 * next.config.ts — Next.js App Router, static export for IIS.
 *
 * - `output: "export"` writes plain HTML/JS/CSS to `out/`, served by IIS exactly as the
 *   old Vite `dist/` was. No Node process in production.
 * - `trailingSlash: true` → every route is `/<lang>/<path>/index.html`, which IIS serves
 *   as a default document without a rewrite.
 * - `experimental.globalNotFound` turns app/global-not-found.tsx into out/404.html
 *   (and out/404/index.html): one branded, locale-resolving 404 for every missing path.
 * - The Vite-only build guards moved here (API base assertion) and to
 *   `build/verify-export.ts` (CSP hashing into Web.config, exceljs eval check).
 */
import { readFileSync } from "node:fs";
import type { NextConfig } from "next";

import { writeCspOriginArtefact } from "./build/csp-origin";
import { findSecretLikePublicEnvNames } from "./build/public-env-guard";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

/**
 * Fail a production build whose API base would target the visitor's own machine
 * or be blocked as mixed content. Ported from vite.config.js `assertApiBaseUrl`.
 */
function assertApiBaseUrl(): void {
    if (process.env.NODE_ENV !== "production") return;
    const url = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
    const allowInsecure = process.env.NEXT_PUBLIC_ALLOW_INSECURE_API === "true";

    if (!url) {
        throw new Error(
            "NEXT_PUBLIC_API_BASE_URL is not set. A production build would fall back to " +
                "http://localhost:2108/api/v1/ and target the client's own machine. " +
                "Set it in Frontend/.env.production, e.g. https://SERVER:2108/api/v1/",
        );
    }
    if (/^http:\/\//i.test(url) && !allowInsecure && !/^https?:\/\/(localhost|127\.0\.0\.1)/.test(url)) {
        throw new Error(
            `NEXT_PUBLIC_API_BASE_URL is plain http:// ("${url}"). An HTTPS-served page cannot call an ` +
                "HTTP API — the browser blocks it as mixed content. Use https://, or set " +
                "NEXT_PUBLIC_ALLOW_INSECURE_API=true to opt into a plain-HTTP test build.",
        );
    }
}

/**
 * NEXT_PUBLIC_* is inlined into the browser bundle. A name that looks like a secret
 * (SECRET/TOKEN/KEY/PASSWORD) is almost certainly a mistake — fail in every NODE_ENV.
 */
function assertNoSecretLikePublicEnv(): void {
    const hits = findSecretLikePublicEnvNames(Object.keys(process.env));
    if (hits.length > 0) {
        throw new Error(`NEXT_PUBLIC_* is inlined into the browser bundle; these names look like secrets: ${hits.join(", ")}`);
    }
}

assertApiBaseUrl();
assertNoSecretLikePublicEnv();

// Single source of truth for the IIS CSP connect-src origin: Next has loaded .env.production
// by now, verify-export (separate Bun process, no .env.production) reads this artefact.
// Production builds only, so `next dev` never leaves a dev origin for a later verify-export.
if (process.env.NODE_ENV === "production") writeCspOriginArtefact(process.env.NEXT_PUBLIC_API_BASE_URL);

const EXCELJS_LOADER = "./build/exceljs-no-eval-loader.cjs";

const nextConfig: NextConfig = {
    output: "export",
    trailingSlash: true,
    reactStrictMode: true,
    reactCompiler: true,
    typedRoutes: true,
    // app/global-not-found.tsx → out/404.html (two root layouts; see docs not-found.md). Experimental in 16.4 — re-verify on upgrade.
    experimental: { globalNotFound: true },
    poweredByHeader: false,
    images: { unoptimized: true }, // no image server in a static export
    env: {
        NEXT_PUBLIC_PACKAGE_VERSION: pkg.version,
    },
    turbopack: {
        rules: {
            "*/node_modules/exceljs/**/*.js": {
                loaders: [EXCELJS_LOADER],
            },
        },
    },
    webpack(config: { module: { rules: unknown[] } }) {
        config.module.rules.push({
            test: /node_modules[\\/]exceljs[\\/].*\.js$/,
            use: [{ loader: EXCELJS_LOADER }],
        });
        return config;
    },
};

export default nextConfig;
