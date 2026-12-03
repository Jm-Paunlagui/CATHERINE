/**
 * signInSubtitles.ts — random pick for the rotating sign-in greeting.
 *
 * The pool itself is per-locale feature text (`features/auth/i18n`). Every entry of a pool has the
 * same length so the card layout never reflows whichever line is shown (enforced by
 * test/unit/features/login.page.test.tsx).
 */

/**
 * Pick one greeting at random.
 *
 * @param pool - The locale's subtitle pool.
 * @param random - Injectable for tests.
 * @returns A subtitle from the pool ("" for an empty pool).
 */
export function pickSignInSubtitle(pool: readonly string[], random: () => number = Math.random): string {
    return pool[Math.floor(random() * pool.length)] ?? pool[0] ?? "";
}
