/**
 * @fileoverview CORS for refusals sent from ABOVE the CORS step (step 7).
 *
 * The step 2 SecurityFilter and the step 2a pre-parse rate limiter answer
 * before `CorsMiddleware` runs, so a browser would see their 4xx as an opaque
 * network error (no readable body, no `Retry-After`). `ErrorHandlerMiddleware`
 * solves the same problem for errors raised early by calling
 * `defaultCors.applyToErrorResponse`; this is that call for the two middlewares
 * that do not go through the error handler.
 *
 * `CorsMiddleware` is `require`d lazily (same as `ErrorHandlerMiddleware` and
 * `RequestWatchdog`): `defaultCors` is constructed at its module load from env,
 * and importing it at the top of a step-2 module would pin that to import order.
 *
 * Security: CWE-942 - the same allow-list as step 7; a blocked origin gets no
 * headers (`applyToErrorResponse` never widens the policy).
 */

import type { Request, Response } from "express";

/**
 * Applies the app CORS policy to a refusal, then runs `send` exactly once.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {() => void} send - Writes the refusal; runs after CORS headers are set.
 * @returns {void}
 */
function applyEarlyRefusalCors(req: Request, res: Response, send: () => void): void {
    const { defaultCors } = require("./CorsMiddleware") as typeof import("./CorsMiddleware");
    defaultCors.applyToErrorResponse(req, res, send);
}

export { applyEarlyRefusalCors };
