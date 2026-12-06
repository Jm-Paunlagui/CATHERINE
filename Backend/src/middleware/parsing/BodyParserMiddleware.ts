

/**
 * @fileoverview Body parsing middleware — JSON + URL-encoded, plus the empty-body default.
 * Limits payload size to prevent abuse.
 */

import type { NextFunction, Request, Response } from "express";
import bodyParser from "body-parser";
import { parseByteLimit } from "../../utils/parseByteLimit";
import { BODY_LIMITS, type BodyLimitRoute } from "../../constants/bodyLimits";

/**
 * Wraps a body-parser handler so a `Content-Encoding: br` body is refused with
 * 415 before body-parser hands it to zlib's Brotli decoder (Node.js
 * CVE-2026-111497: malformed Brotli input can corrupt process memory). This
 * runs pre-auth at chain step 4, and no client of ours compresses request
 * bodies. gzip/deflate are unaffected by the advisory and stay accepted.
 *
 * @param {import("express").RequestHandler} parser
 * @returns {import("express").RequestHandler}
 */
function refuseBrotli(parser: import("express").RequestHandler): import("express").RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const encoding = String(req.headers["content-encoding"] ?? "").toLowerCase();
    if (encoding.split(",").some((c) => c.trim() === "br")) {
      const err = Object.assign(new Error("Unsupported content encoding \"br\"."), {
        status: 415,
        statusCode: 415,
        type: "encoding.unsupported",
      });
      return next(err);
    }
    return parser(req, res, next);
  };
}

type ParserHandler = import("express").RequestHandler<import("express-serve-static-core").ParamsDictionary, unknown, unknown, import("qs").ParsedQs, Record<string, unknown>>;

class BodyParserMiddleware {
  declare _defaultBody: (req: import("express").Request, _res: unknown, next: import("express").NextFunction) => void;
  declare _urlencodedParser: ParserHandler;
  declare _jsonParser: ParserHandler;
  declare _limit: string | number;
  declare _routeLimits: ReadonlyArray<BodyLimitRoute & { bytes: number }>;
  declare _parsers: Map<number, { json: ParserHandler; urlencoded: ParserHandler }>;
  declare _globalBytes: number;

  /**
   * @param {object} [options]
   * @param {string|number} [options.limit] - Global limit (default env BODY_LIMIT, else BODY_LIMITS.DEFAULT).
   * @param {BodyLimitRoute[]} [options.routeLimits] - Per-route exceptions (default BODY_LIMITS.ROUTES).
   *   The effective limit of a matching request is max(global, route).
   */
  constructor(options: { limit?: string | number; routeLimits?: ReadonlyArray<BodyLimitRoute> } = {}) {
    // A blank BODY_LIMIT is "unset" (default), matching bootGuard.validateBodyLimit.
    const envLimit = process.env.BODY_LIMIT?.trim();
    this._limit = options.limit ?? (envLimit ? envLimit : BODY_LIMITS.DEFAULT);
    this._globalBytes = parseByteLimit(this._limit);
    this._parsers = new Map();
    this._routeLimits = (options.routeLimits ?? BODY_LIMITS.ROUTES).map((r) => ({
      ...r,
      bytes: Math.max(this._globalBytes, parseByteLimit(r.limit)),
    }));
    // One json + one urlencoded parser per distinct effective limit, built once.
    this._parserFor(this._globalBytes);
    for (const r of this._routeLimits) this._parserFor(r.bytes);

    this._jsonParser = (req, res, next) => this._pick(req).json(req, res, next);
    this._urlencodedParser = (req, res, next) => this._pick(req).urlencoded(req, res, next);

    // Express 5 / body-parser 2 leave req.body UNDEFINED when no parser matched
    // the Content-Type (e.g. text/plain) or the request had no body. Restore the
    // Express 4 contract: req.body is always an object. Only fills the gap —
    // never overwrites a body a parser already produced.
    this._defaultBody = (req, _res, next) => {
      if (req.body === undefined) req.body = {};
      next();
    };
  }

  /** @returns the parser pair for an effective limit, building it on first use. */
  _parserFor(bytes: number): { json: ParserHandler; urlencoded: ParserHandler } {
    let p = this._parsers.get(bytes);
    if (!p) {
      p = {
        json: refuseBrotli(bodyParser.json({ limit: bytes })),
        urlencoded: refuseBrotli(bodyParser.urlencoded({ extended: true, limit: bytes })),
      };
      this._parsers.set(bytes, p);
    }
    return p;
  }

  /**
   * Picks the parser pair for a request: the first route exception matching
   * method + path, else the global one. O(k), k = number of route exceptions.
   */
  _pick(req: Request): { json: ParserHandler; urlencoded: ParserHandler } {
    for (const r of this._routeLimits) {
      if (r.method === req.method && r.path.test(req.path)) return this._parserFor(r.bytes);
    }
    return this._parserFor(this._globalBytes);
  }

  get jsonHandler() {
    return this._jsonParser;
  }

  get urlencodedHandler() {
    return this._urlencodedParser;
  }

  get defaultBodyHandler() {
    return this._defaultBody;
  }
}

const defaultBodyParser = new BodyParserMiddleware();
export { BodyParserMiddleware, defaultBodyParser, parseByteLimit };
