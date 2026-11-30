"use client";

/**
 * CsrfBootRedirect — routes boot-time CSRF failures to the right error page. Renders nothing.
 *
 * The CSRF init runs in the background (CsrfProvider mounts it) and no longer gates rendering, so
 * this is the only place the boot result is acted on. Same status map as HttpClient's interceptor,
 * so boot and runtime never disagree:
 *   429          → a healthy server refusing a burst: stash the throttle payload, /too-many-requests
 *   anything else → CSRF init is the first call the app makes, so it IS an outage: /service-is-currently-unavailable
 * It never redirects from those two pages themselves. The path is read inside the effect, never in render.
 */
import { useEffect } from "react";

import { isBootErrorRoute } from "@/config/routes";
import { ERROR_PAGE_ROUTES } from "@/constants/httpStatus";
import { useCsrf } from "@/contexts/security/CsrfContext";
import { currentAppPath, currentAppPathWithSearch, hardReplace } from "@/lib/navigation/hard";
import { buildThrottlePayload } from "@/utils/retryAfter";
import { stashErrorPagePayload } from "@/utils/storage";

export function CsrfBootRedirect(): null {
    const { error, errorDetail, isInitialized } = useCsrf();

    useEffect(() => {
        if (isInitialized || !error) return;
        if (isBootErrorRoute(currentAppPath())) return;
        if (errorDetail?.status === 429) {
            stashErrorPagePayload(buildThrottlePayload(errorDetail, currentAppPathWithSearch()));
            hardReplace(ERROR_PAGE_ROUTES[429]);
            return;
        }
        hardReplace(ERROR_PAGE_ROUTES[523]);
    }, [error, errorDetail, isInitialized]);

    return null;
}
