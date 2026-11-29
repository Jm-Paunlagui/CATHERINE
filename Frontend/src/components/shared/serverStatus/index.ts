/**
 * index.js — Barrel for `src/components/shared/serverStatus/` (tier 3: the
 * banner is app-wide; HttpClient/SSE owners feed it via utils/serverStatus).
 */

export { serverStatusApi } from "@/components/shared/serverStatus/serverStatus.api";
export { useServerStatus, SERVER_STATUS_MESSAGES, SERVER_LOCK_MESSAGES, SERVER_LOCK_NOTICE_SHORTLY_BELOW_MS, SERVER_BANNER_EXIT_MS, checkNow, getProbeMeta, subscribeProbeMeta } from "@/components/shared/serverStatus/useServerStatus";
export { useServerLock } from "@/components/shared/serverStatus/useServerLock";
export { ServerLockGuard } from "@/components/shared/serverStatus/ServerLockGuard";
export { OUTAGE_ROUTE, isOutageRoute } from "@/components/shared/serverStatus/outageRoute";
export { useServiceRecovery, serviceRecoveryNavigation } from "@/components/shared/serverStatus/useServiceRecovery";
export { useReadinessWatch, reportReadiness, READINESS_WATCH_MS } from "@/components/shared/serverStatus/useReadinessWatch";
export { useServerStatusStream, applyStatusFrame, HEARTBEAT_STALE_MS, STREAM_RETRY_AFTER_REFUSAL_MS } from "@/components/shared/serverStatus/useServerStatusStream";
export { ServerStatusWatch } from "@/components/shared/serverStatus/ServerStatusWatch";
export { ServerStatusBanner, default } from "@/components/shared/serverStatus/ServerStatusBanner";
