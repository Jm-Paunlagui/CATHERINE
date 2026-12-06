

/**
 * @fileoverview Security filter, rate limit, IP filter, CSRF log messages.
 * Used ONLY in logger calls — never thrown or sent to clients.
 */

const middlewareMessages = {
  IDEMPOTENCY_KEY_REUSED: "[Idempotency] key reused with a different body",
  IDEMPOTENCY_STORE_FAILED: "[Idempotency] failed to store outcome",
  RATE_LIMIT_KEY_CLEARED: "Rate Limit Key cleared",
  RATE_LIMIT_ALL_FLUSHED: "Rate Limit All data flushed",
  RATE_LIMIT_LIMIT_EXCEEDED: (label: unknown) => `[${label}] Limit exceeded`,
  RATE_LIMIT_PASS: (label: unknown) => `[${label}] Pass`,
  /** Logged in place of an error response body that is a file download (never buffered). */
  RESPONSE_BODY_ATTACHMENT_NOT_CAPTURED: "[response body not captured — attachment download]",
  URL_TOO_LONG_REFUSED: (ip: unknown, method: unknown, length: unknown, url: unknown) =>
    `Security filter: URL too long (${length} chars) refused — ${method} from ${ip}: ${url}`,
  SUSPICIOUS_IP_STORE_FULL: (maxKeys: unknown) =>
    `Suspicious-IP tracker is full (${maxKeys} blocked records) - new offenders are not tracked until a block expires.`,
  SUSPICIOUS_IP_BLOCK_EVICTED: (ip: unknown, maxKeys: unknown) =>
    `Suspicious-IP tracker is full of blocks (${maxKeys}) - evicted the block for ${ip} (soonest to expire) to apply a block mirrored from the primary.`,
  RATE_LIMIT_REFUSALS_SUPPRESSED: (label: unknown, count: unknown, buckets: unknown) =>
    `[${label}] ${count} refusal log line(s) suppressed in the last interval. Client buckets seen: ${buckets}.`,
  IP_BLOCKED: (ip: unknown, path: unknown) => `IP blocked by filter: ${ip} on ${path}`,
  RATE_LIMIT_EXCEEDED: (ip: unknown, path: unknown, count: unknown, max: unknown) =>
    `Rate limit exceeded for ${ip} on ${path} (${count}/${max}).`,
  RATE_LIMIT_STORE_FULL: (label: unknown) =>
    `[${label}] Rate limit store is full - failing open (requests are admitted uncounted until entries expire).`,
  RATE_LIMIT_STORE_FULL_CLOSED: (label: unknown, windowSec: unknown) =>
    `[${label}] Rate limit store is full - failing closed (unseen clients are refused with 429 until entries expire; logged once per ${windowSec}s window).`,
  CSRF_TOKEN_GENERATED: (ip: unknown) => `CSRF token generated for ${ip}.`,
  CSRF_TOKEN_GENERATE_FAILED: (ip: unknown) =>
    `Failed to generate CSRF token for ${ip}.`,
  CSRF_VALIDATION_FAILED: (ip: unknown, url: unknown) =>
    `CSRF validation failed for ${ip} on ${url}.`,
  CSRF_VALIDATION_PASSED: (ip: unknown, url: unknown) =>
    `CSRF validation passed for ${ip} on ${url}.`,
  CSRF_STATUS_FAILED: (ip: unknown) => `Failed to retrieve CSRF status for ${ip}.`,
  SECURITY_FILTER_BLOCKED: (ip: unknown, method: unknown, path: unknown) =>
    `Security filter blocked ${method} ${path} from ${ip}.`,
  SUSPICIOUS_IP_TRACKED: (ip: unknown, count: unknown) =>
    `Suspicious IP tracked: ${ip} (${count} offenses).`,
  SUSPICIOUS_IP_BLOCKED: (ip: unknown, blockedUntil: unknown) =>
    `IP ${ip} blocked until ${blockedUntil}.`,
  SUSPICIOUS_IP_BLOCK_EXPIRED: (ip: unknown) =>
    `Suspicious-IP block expired for ${ip} — offence counter reset to 0.`,
  SUSPICIOUS_IP_UNBLOCKED: (ip: unknown, actor: unknown) =>
    `Suspicious-IP block manually cleared for ${ip} by ${actor}.`,
  CORS_ORIGIN_BLOCKED: (origin: unknown) => `CORS: origin blocked — ${origin}`,
  CSRF_TOKEN_REFRESHED: (userId: unknown) => `CSRF token refreshed for user ${userId}.`,
  CSRF_REFRESH_NO_SESSION: (userId: unknown) =>
    `CSRF refresh attempted without an existing cookie by user ${userId}.`,
  CSRF_REFRESH_FAILED: (userId: unknown) =>
    `Failed to refresh CSRF token for user ${userId}.`,
  // H-04 / H-05 / M-02 — SecurityFilterMiddleware structured message templates
  MALICIOUS_REQUEST_BLOCKED: (ip: unknown, method: unknown, path: unknown) =>
    `Security filter: malicious request blocked — ${method} ${path} from ${ip}.`,
  HTTP_METHOD_BLOCKED: (ip: unknown, method: unknown, path: unknown) =>
    `Security filter: HTTP method blocked — ${method} ${path} from ${ip}.`,
  IP_BLOCKED_SUSPICIOUS: (ip: unknown, method: unknown, path: unknown) =>
    `Security filter: request from blocked IP — ${method} ${path} from ${ip}.`,
  // CVE-2026-123864 guard — method, path (no query) and ip only; never header or body values.
  GET_BODY_REFUSED: (ip: unknown, method: unknown, path: unknown) =>
    `Security filter: ${method} with a request body refused — ${path} from ${ip}.`,

  // ── Cluster cron-leader election (server.ts primary process) ─────────────
  // ClusterRole.isCronLeader fails CLOSED (see src/utils/clusterRole.ts);
  // these are the election-lifecycle templates the primary process uses so a
  // broken election is loud, never silent.
  CRON_LEADER_ELECTED: (workerId: unknown, pid: unknown, context: unknown) =>
    `Cron leader elected: worker id=${workerId} pid=${pid} (${context}).`,
  CRON_LEADER_NONE_ELECTED: (context: unknown) =>
    `CRITICAL: cluster has ZERO cron leader workers (${context}) — scheduled jobs will not run on ANY worker until a leader is elected.`,
  CRON_LEADER_MULTIPLE_ELECTED: (context: unknown, count: unknown) =>
    `CRITICAL: cluster has ${count} cron leader workers stamped CRON_LEADER=true (${context}) — scheduled jobs are not guaranteed idempotent, so duplicate leaders risk double-processing.`,
  CRON_LEADER_REFORK_FAILED: (deadWorkerId: unknown, reason: unknown) =>
    `CRITICAL: failed to fork a replacement for worker id=${deadWorkerId}: ${reason}. If that worker was the cron leader, the cluster now has NO cron leader.`,
  CRON_WORKER_DISCONNECTED: (pid: unknown, workerId: unknown) =>
    `Worker ${pid} disconnected (id=${workerId}) — awaiting exit before replacing.`,
  CRON_WORKER_EXITED: (pid: unknown, code: unknown, signal: unknown, wasCronLeader: unknown) =>
    `Worker ${pid} died (code=${code}, signal=${signal}) — replacing…` +
    (wasCronLeader
      ? " (was cron leader — replacement inherits leadership)"
      : ""),
};

export { middlewareMessages };
