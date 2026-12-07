/**
 * @fileoverview Single source of the body-size grammar, shared by
 * BodyParserMiddleware (runtime) and bootGuard (boot-time BODY_LIMIT check).
 * Kept free of side effects so bootGuard can import it before any middleware
 * default instance is built.
 */

const UNIT_FACTORS: Readonly<Record<string, number>> = Object.freeze({ b: 1, kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3, tb: 1024 ** 4 });

/**
 * Parses a body-parser style size ("100kb", "1mb", 2048) to bytes. Same grammar
 * as the `bytes` package body-parser uses (units are 1024-based, case-insensitive).
 *
 * @param {string | number} limit
 * @returns {number} bytes
 * @throws {RangeError} when the value is not a size.
 * @example
 * parseByteLimit("100kb"); // 102400
 * parseByteLimit("1mb");   // 1048576
 * parseByteLimit(2048);    // 2048
 * parseByteLimit("10 MB"); // 10485760 (case-insensitive, inner space allowed)
 * parseByteLimit("lots");  // throws RangeError
 */
export function parseByteLimit(limit: string | number): number {
  if (typeof limit === "number") {
    if (Number.isFinite(limit) && limit >= 0) return Math.floor(limit);
    throw new RangeError(`Invalid body limit: ${limit}`);
  }
  const m = /^\s*(\d+(?:\.\d+)?)\s*(b|kb|mb|gb|tb)?\s*$/i.exec(limit);
  if (!m) throw new RangeError(`Invalid body limit: ${limit}`);
  return Math.floor(parseFloat(m[1]) * UNIT_FACTORS[(m[2] ?? "b").toLowerCase()]);
}
