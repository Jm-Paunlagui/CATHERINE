/**
 * i18n/format.ts — pure, client-safe text templating (no directive, no React).
 */

/**
 * Replaces `{name}` tokens with `vars[name]`; unknown tokens are left as is.
 * Returns a plain string and never produces markup (CWE-79: callers render it as a text node). O(n).
 */
export function formatText(template: string, vars: Readonly<Record<string, string | number>>): string {
    return template.replace(/\{(\w+)\}/g, (token, name: string) => {
        const value = Object.hasOwn(vars, name) ? vars[name] : undefined;
        return value === undefined ? token : String(value);
    });
}
