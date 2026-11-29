/**
 * present.ts — narrow a nullable DOM query / indexed read for strict typing.
 *
 * `querySelector`, `getAttribute` and `arr[i]` (under `noUncheckedIndexedAccess`)
 * are all nullable. A test that expects the value to exist should FAIL loudly
 * when it is missing rather than crash on `null.foo` or hide behind a `!`.
 * `present()` throws with a readable message — the same failure an
 * `expect(x).not.toBeNull()` would give — and hands back the narrowed value.
 */

/**
 * @param value The possibly-missing value.
 * @param what  Name used in the failure message.
 * @returns `value`, narrowed to non-nullable.
 * @throws Error when `value` is `null` or `undefined`.
 */
export function present<T>(value: T | null | undefined, what = "value"): T {
    if (value === null || value === undefined) {
        throw new Error(`expected ${what} to be present, got ${String(value)}`);
    }
    return value;
}
