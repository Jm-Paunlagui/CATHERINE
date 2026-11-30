/**
 * themeBootScript — the ONE inline script the app ships (set in <head> of [lang]/layout.tsx and
 * global-not-found.tsx) so `data-theme` is correct before first paint.
 *
 * Security contract (S3 / CSP): STATIC (a single string literal: no interpolation, no imports, no env),
 * hashed per page by `build/verify-export.ts` into the CSP (`script-src 'self' 'sha256-…'`), and the
 * only thing it does is: read `aumovio-personalize` / `aumovio-theme` in try/catch, allow-list the mode
 * to `light|dark|system`, resolve `system` via matchMedia, and set `document.documentElement.dataset.theme`
 * to `light` or `dark`. No innerHTML, no string concatenation into markup, no other keys, no network.
 *
 * Change it only together with a build: the hash changes and `test/built/export-output.test.ts` checks it.
 * It matches `parseThemePrefs` except for the NEXT_PUBLIC_THEME fallback (the script cannot read env).
 */
export const THEME_BOOT_SCRIPT =
    '(function(){var d=document.documentElement,m=null,r=null;try{r=localStorage.getItem("aumovio-personalize");if(r!==null){m=JSON.parse(r).mode}}catch(e){r=null;m=null}if(r===null){try{m=localStorage.getItem("aumovio-theme")}catch(e){m=null}}if(m!=="light"&&m!=="dark"){try{m=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}catch(e){m="light"}}d.dataset.theme=m})()';
