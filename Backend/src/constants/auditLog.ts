/**
 * @fileoverview Which audit rows are security-relevant, for the buffer-overflow
 * policy in `AuditLogService` (CWE-778). No action/category taxonomy exists for
 * audit rows (a row is an HTTP request: METHOD, ENDPOINT, STATUS_*), so the
 * routes that already carry the platform's security meaning are named here:
 * sign-in / session (`/auth`), account administration (`/admin-management`) and
 * the destructive SUPER_ADMIN purge (`/data-purge`, also written by the service
 * itself). ENDPOINT holds the parameterised route label, e.g.
 * `/api/v1/admin-management/:username`. No imports.
 *
 * @author senior-nodejs-engineer
 */

/** An ENDPOINT value that names a security-relevant route. */
const AUDIT_SECURITY_ENDPOINT_RE = /^\/api\/v\d+\/(?:auth|admin-management|data-purge)(?:\/|$)/;

export { AUDIT_SECURITY_ENDPOINT_RE };
