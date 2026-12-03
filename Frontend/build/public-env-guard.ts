/**
 * public-env-guard.ts — fail the build when a `NEXT_PUBLIC_*` variable NAME looks like a secret.
 *
 * `NEXT_PUBLIC_*` values are inlined into the browser bundle, so anything named like a
 * credential would ship to every visitor (CWE-200 / CWE-615). Pure helpers (no process.env
 * access) so they are unit-testable; `next.config.ts` calls them with `Object.keys(process.env)`.
 */

/** Names matching this are treated as secrets. Case-insensitive. */
export const PUBLIC_ENV_SECRET_RE = /SECRET|TOKEN|KEY|PASSWORD/i;

/** Reviewed exceptions: a URL, not a credential. */
export const PUBLIC_ENV_ALLOW: ReadonlySet<string> = new Set(["NEXT_PUBLIC_HRIS_FORGOT_PASSWORD_URL"]);

/** Sorted `NEXT_PUBLIC_*` names that look like secrets and are not allow-listed. */
export function findSecretLikePublicEnvNames(names: Iterable<string>, allow: ReadonlySet<string> = PUBLIC_ENV_ALLOW): string[] {
    const hits: string[] = [];
    for (const name of names) {
        if (!/^NEXT_PUBLIC_/i.test(name)) continue;
        if (allow.has(name)) continue;
        if (PUBLIC_ENV_SECRET_RE.test(name.slice("NEXT_PUBLIC_".length))) hits.push(name);
    }
    return hits.sort();
}
