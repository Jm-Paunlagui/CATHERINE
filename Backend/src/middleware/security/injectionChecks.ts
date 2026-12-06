/**
 * @fileoverview Linear-time injection checks for SecurityFilterMiddleware.
 *
 * Four of the original patterns bridged two tokens with `.*`
 * (`/'\s*OR\s+.*=/i`, `/;\s*UPDATE\s+.*SET/i`, `/\/\*.*\*\//`, `/\$\([^)]*\)/`).
 * On a URL with many openers and no closer each opener rescans to the end of
 * the string: O(L^2) (CWE-1333) on pre-auth input. `TwoStepPattern` finds the
 * FIRST opener and looks for the closer after it. "Some opener has a closer
 * after it" equals "the first opener has a closer after it", so detection is
 * equivalent while the cost is O(L).
 *
 * The `.*` variants did not cross `\n`; the two-step check does. That is a
 * strict superset of detection (adds matches, removes none) and is intentional.
 */

/** Anything with a boolean `test(string)`: a RegExp or a TwoStepPattern. */
interface InjectionCheck {
    test(s: string): boolean;
}

/**
 * Opener-then-closer matcher. Linear: one opener scan plus one closer scan.
 */
class TwoStepPattern implements InjectionCheck {
    declare readonly source: string;
    declare readonly _opener: RegExp;
    declare readonly _closes: (s: string, from: number) => boolean;

    /**
     * @param {RegExp} opener - Must not be global or sticky.
     * @param {string | RegExp} closer - Searched for at or after the opener's end.
     */
    constructor(opener: RegExp, closer: string | RegExp) {
        if (opener.global || opener.sticky) throw new TypeError("TwoStepPattern opener must not be global or sticky");
        this._opener = opener;
        if (typeof closer === "string") {
            this._closes = (s, from) => s.indexOf(closer, from) !== -1;
        } else {
            const flags = closer.flags.replace(/[gy]/g, "");
            const re = new RegExp(closer.source, `${flags}g`);
            this._closes = (s, from) => {
                re.lastIndex = from;
                return re.test(s);
            };
        }
        this.source = `${opener.source} -> ${typeof closer === "string" ? closer : closer.source}`;
    }

    /**
     * @param {string} s
     * @returns {boolean} the first opener is followed by the closer.
     */
    test(s: string): boolean {
        const m = this._opener.exec(s);
        if (m === null) return false;
        const end = m.index + m[0].length;
        return this._closes(s, end);
    }
}

/** Default URL injection checks, in the original order. */
const DEFAULT_INJECTION_CHECKS: ReadonlyArray<RegExp | TwoStepPattern> = Object.freeze([
    // Path traversal
    /\.\.[/\\]/,
    /\/\.\.\//,
    /\\\.\\\./,

    // XSS — script injection
    /<script[\s>]/i,
    /<\/script>/i,
    /<iframe[\s>]/i,
    /javascript:/i,
    /onerror\s*=/i,
    /onload\s*=/i,
    /onmouseover\s*=/i,
    /onfocus\s*=/i,
    /onblur\s*=/i,

    // SQL injection — classic patterns
    new TwoStepPattern(/'\s*OR\s/i, "="),
    /'\s*OR\s+'\d+'\s*=\s*'\d+/i,
    /UNION\s+(ALL\s+)?SELECT/i,
    /;\s*DROP\s+/i,
    /;\s*DELETE\s+FROM/i,
    /;\s*INSERT\s+INTO/i,
    new TwoStepPattern(/;\s*UPDATE\s/i, /SET/i),
    /'\s*;\s*--/,
    /'\s*--\s*$/,
    new TwoStepPattern(/\/\*/, "*/"),
    /EXEC(\s+|\()/i,
    /xp_cmdshell/i,

    // Command injection
    /;\s*(ls|cat|wget|curl|bash|sh|nc|ncat)\s/i,
    /\|\s*(ls|cat|wget|curl|bash|sh|nc|ncat)\s/i,
    /`[^`]*`/,
    new TwoStepPattern(/\$\(/, ")"),

    // LDAP injection
    /[)(|*\\]\s*\(/,
]);

export { TwoStepPattern, DEFAULT_INJECTION_CHECKS };
export type { InjectionCheck };
