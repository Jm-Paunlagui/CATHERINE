

/**
 * @fileoverview CSRF protection middleware using double-submit cookie pattern.
 * Uses csrf-csrf library with HTTP-only cookies,
 * forced token rotation, and multiple token sources.
 * Token bound to sha256(access-cookie fid); IP fallback pre-login.
 */

import type { NextFunction, Request, Response } from "express";
import { doubleCsrf } from "csrf-csrf";
import { logger } from "../../utils/logger";
import { csrfSessionIdentifier, resolveCsrfBinding } from "../../utils/auth/csrfSessionBinding";
import { middlewareMessages } from "../../constants/messages";
import { getStatusTitle } from "../../constants/responses";

const TOKEN_TTL_MS = 5 * 60 * 1000;
const TOKEN_SIZE = 64;

class CsrfMiddleware {
  declare handle: (req: Request, res: Response, next: NextFunction) => unknown;
    declare statusHandler: (req: Request, res: Response) => void;
    declare refreshHandler: (req: Request, res: Response) => unknown;
    declare tokenHandler: (req: Request, res: Response) => void;
    declare _doubleCsrfProtection: import("csrf-csrf").DoubleCsrfProtection;
    declare _generateCsrfToken: import("csrf-csrf").CsrfTokenGenerator;
    declare _secret: string;
    declare _isSecure: boolean;
  constructor(options: { forceSecure?: boolean; secret?: string } = {}) {
    this._isSecure =
      options.forceSecure ??
      (process.env.NODE_ENV === "production" &&
        process.env.USE_HTTPS === "true");

    this._secret = options.secret ?? process.env.CSRF_SECRET ?? ""; // "" fails the check below

    // Fail-fast in ALL environments — a missing secret is a configuration error
    // regardless of NODE_ENV.  A dev fallback string is intentionally rejected
    // to prevent accidental deployment with a predictable secret.
    if (!this._secret) {
      throw new Error(
        "CSRF_SECRET environment variable is required. " +
          "Generate: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\"",
      );
    }

    const { generateCsrfToken, doubleCsrfProtection } = doubleCsrf({
      getSecret: () => this._secret,
      getSessionIdentifier: csrfSessionIdentifier,
      cookieName: this._cookieName,
      cookieOptions: {
        httpOnly: true,
        secure: this._isSecure,
        sameSite: "strict",
        path: "/",
        maxAge: TOKEN_TTL_MS,
      },
      size: TOKEN_SIZE,
      getCsrfTokenFromRequest: (req) =>
        req.headers["x-csrf-token"] ?? req.body?._csrf ?? req.body?.csrfToken,
    });

    this._generateCsrfToken = generateCsrfToken;
    this._doubleCsrfProtection = doubleCsrfProtection;

    this.tokenHandler = this._tokenHandler.bind(this);
    this.refreshHandler = this._refreshHandler.bind(this);
    this.statusHandler = this._statusHandler.bind(this);
    this.handle = this._protect.bind(this);
  }

  get _cookieName() {
    return this._isSecure ? "__Host-psifi.x-csrf-token" : "psifi.x-csrf-token";
  }

  get generateToken() {
    return this._generateCsrfToken;
  }

  get doubleCsrfProtection() {
    return this._doubleCsrfProtection;
  }

  _buildTokenResponse(res: Response, token: string) {
    const expiresAt = new Date(Date.now() + TOKEN_TTL_MS).toISOString();
    res.json({
      success: true,
      token,
      cookieName: this._cookieName,
      headerName: "x-csrf-token",
      expiresIn: TOKEN_TTL_MS,
      expiresAt,
    });
  }

  _sendError(res: Response, statusCode: number, message: string, error: unknown) {
    res.status(statusCode).json({
      success: false,
      message,
      error:
        process.env.NODE_ENV === "development"
          ? (typeof error === "object" && error !== null && "message" in error ? String(error.message) : String(error))
          : undefined,
    });
  }

  _tokenHandler(req: Request, res: Response) {
    try {
      const token = this._generateCsrfToken(req, res);
      if (!token) throw new Error("Token generation returned an empty value");

      logger.info(middlewareMessages.CSRF_TOKEN_GENERATED(req.ip), {
        ip: req.ip,
        userAgent: req.get("user-agent"),
        endpoint: req.originalUrl,
        cookieName: this._cookieName,
        tokenLength: token.length,
        binding: resolveCsrfBinding(req).source,
        operation: "CSRF_TOKEN_GENERATE",
      });

      this._buildTokenResponse(res, token);
    } catch (error) {
      logger.error(middlewareMessages.CSRF_TOKEN_GENERATE_FAILED(req.ip), {
        error: error.message ?? String(error),
        errorName: error.name,
        stack: error.stack,
        ip: req.ip,
        operation: "CSRF_TOKEN_GENERATE_FAILURE",
      });

      this._sendError(res, 500, "Failed to generate CSRF token", error);
    }
  }

  _refreshHandler(req: Request, res: Response) {
    // AuthMiddleware.authenticate (applied at the route level) always populates
    // req.user before this handler runs. The fallback guards against accidental
    // misconfiguration without masking the real identity when auth is present.
    const userId = req.user?.userId ?? req.user?.sub ?? "anonymous";

    try {
      const cookieName = this._cookieName;

      if (!req.cookies?.[cookieName]) {
        logger.warning(middlewareMessages.CSRF_REFRESH_NO_SESSION(userId), {
          ip: req.ip,
          userId,
          userAgent: req.get("user-agent"),
          operation: "CSRF_TOKEN_REFRESH_NO_SESSION",
        });

        return res.status(400).json({
          success: false,
          status: "error",
          title: getStatusTitle(400),
          message:
            "Cannot refresh without an existing CSRF session. " +
            "Obtain a token via GET /csrf/token first.",
          code: "NO_CSRF_SESSION",
          requestId: req.id ?? null,
        });
      }

      const token = this._generateCsrfToken(req, res, {
        overwrite: true,
      });
      if (!token) throw new Error("Token refresh returned an empty value");

      logger.info(middlewareMessages.CSRF_TOKEN_REFRESHED(userId), {
        ip: req.ip,
        userId,
        userAgent: req.get("user-agent"),
        endpoint: req.originalUrl,
        cookieName,
        tokenLength: token.length,
        operation: "CSRF_TOKEN_REFRESH",
      });

      res.json({
        success: true,
        token,
        cookieName,
        headerName: "x-csrf-token",
        message: "CSRF token refreshed successfully",
        expiresIn: TOKEN_TTL_MS,
        expiresAt: new Date(Date.now() + TOKEN_TTL_MS).toISOString(),
      });
    } catch (error) {
      logger.error(middlewareMessages.CSRF_REFRESH_FAILED(userId), {
        error: error.message ?? String(error),
        stack: error.stack,
        ip: req.ip,
        userId,
        operation: "CSRF_TOKEN_REFRESH_FAILURE",
      });

      this._sendError(res, 500, "Failed to refresh CSRF token", error);
    }
  }

  _statusHandler(req: Request, res: Response) {
    try {
      const cookieName = this._cookieName;
      const hasCookie = !!req.cookies?.[cookieName];

      res.json({
        success: true,
        status: {
          enabled: true,
          hasSecret: hasCookie,
          cookieName,
          headerName: "x-csrf-token",
          methods: {
            protected: ["POST", "PUT", "DELETE", "PATCH"],
            safe: ["GET", "HEAD", "OPTIONS"],
          },
          tokenSources: ["header:x-csrf-token", "body:_csrf", "body:csrfToken"],
          cookieOptions: {
            httpOnly: true,
            secure: this._isSecure,
            sameSite: "strict",
            maxAge: TOKEN_TTL_MS,
          },
        },
        message: hasCookie
          ? "CSRF protection is active with a valid secret cookie"
          : "CSRF protection is active (no secret cookie found on this request)",
      });
    } catch (error) {
      logger.error(middlewareMessages.CSRF_STATUS_FAILED(req.ip), {
        error: error.message ?? String(error),
        stack: error.stack,
        ip: req.ip,
        operation: "CSRF_STATUS_FAILURE",
      });

      this._sendError(res, 500, "Failed to retrieve CSRF status", error);
    }
  }

  _protect(req: Request, res: Response, next: NextFunction) {
    this._doubleCsrfProtection(req, res, (err) => {
      if (err) {
        logger.warning(
          middlewareMessages.CSRF_VALIDATION_FAILED(req.ip, req.originalUrl),
          {
            ip: req.ip,
            userAgent: req.get("user-agent"),
            url: req.originalUrl,
            method: req.method,
            error: err.message,
            hasToken: !!(
              req.headers["x-csrf-token"] ??
              req.body?._csrf ??
              req.body?.csrfToken
            ),
            hasCookie: !!req.cookies?.[this._cookieName],
            binding: resolveCsrfBinding(req).source,
            operation: "CSRF_TOKEN_INVALID",
          },
        );

        return res.status(403).json({
          success: false,
          status: "error",
          title: getStatusTitle(403),
          message: "CSRF validation failed",
          code: "CSRF_TOKEN_INVALID",
          requestId: req.id ?? null,
          error:
            process.env.NODE_ENV === "development"
              ? err.message
              : "Invalid or missing CSRF token",
        });
      }

      logger.debug(
        middlewareMessages.CSRF_VALIDATION_PASSED(req.ip, req.originalUrl),
        {
          ip: req.ip,
          url: req.originalUrl,
          method: req.method,
          operation: "CSRF_TOKEN_VALID",
        },
      );

      next();
    });
  }
}

const defaultCsrf = new CsrfMiddleware();
export { CsrfMiddleware, defaultCsrf };
