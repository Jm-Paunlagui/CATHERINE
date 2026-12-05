/**
 * Pure matchers for the protected-route gates, kept apart from the file system so they can be
 * proven against planted input.
 */

/* The drive-letter boundary is Unicode-aware: ASCII \b would read the tail of "Gesamtgröße:\"" as drive E. */
const SECRET_PATTERNS: Readonly<Record<string, RegExp>> = {
    jwt: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
    privateKey: /BEGIN [A-Z ]*PRIVATE KEY/g,
    argon2Hash: /\$argon2(?:id|i|d)\$/g,
    demoPassword: /Demo@123/g,
    seedCommand: /db:seed/g,
    privateIpv4: /(?<!\d|\d\.)(?:10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})(?!\.?\d)/g,
    loopbackHost: /localhost:\d+|127\.0\.0\.1/g,
    filesystemPath: /\/Users\/|\/home\/[^/\s"'\\<>]+\/|(?<![\p{L}\p{N}_])[A-Za-z]:\\/gu,
    connectionString: /(?:oracle|mongodb|postgres|smtp|ldap):\/\//g,
    secretName: /JWT_SECRET|CSRF_SECRET|DB_PASSWORD|SIGNING_KEY|_PASSWORD=/g,
    bearerToken: /Bearer [A-Za-z0-9._-]{12,}/g,
};

export const SECRET_KINDS: readonly string[] = [...Object.keys(SECRET_PATTERNS), "email"];

const EMAIL_RE = /[A-Za-z0-9._%+-]+@((?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,})/g;
const PLACEHOLDER_EMAIL_DOMAINS: ReadonlySet<string> = new Set(["example.com", "esempio.com"]);

/** Every secret-shaped match in `text`, as "kind: match". */
export function findSecrets(text: string): string[] {
    const hits: string[] = [];
    for (const [kind, pattern] of Object.entries(SECRET_PATTERNS)) {
        for (const match of text.matchAll(pattern)) hits.push(`${kind}: ${match[0]}`);
    }
    for (const match of text.matchAll(EMAIL_RE)) {
        if (!PLACEHOLDER_EMAIL_DOMAINS.has((match[1] ?? "").toLowerCase())) hits.push(`email: ${match[0]}`);
    }
    return hits;
}

/** The shapes one string can take in a built page: raw, JSON-escaped (once, twice) and HTML-escaped. */
export function sentinelForms(sentinel: string): string[] {
    const json = (value: string): string => JSON.stringify(value).slice(1, -1);
    const html = sentinel.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#x27;");
    return [...new Set([sentinel, json(sentinel), json(json(sentinel)), html])];
}

export interface Containment {
    /** Files carrying the sentinel in any form. */
    hits: string[];
    /** Hits outside the owning directory. */
    misplaced: string[];
}

/** `files` maps an out/-relative posix path to its content; `ownerDir` is e.g. "de/dashboard". */
export function containment(files: ReadonlyMap<string, string>, sentinel: string, ownerDir: string): Containment {
    const forms = sentinelForms(sentinel);
    const hits = [...files].filter(([, text]) => forms.some((form) => text.includes(form))).map(([file]) => file);
    return { hits, misplaced: hits.filter((file) => !file.startsWith(`${ownerDir}/`)) };
}
