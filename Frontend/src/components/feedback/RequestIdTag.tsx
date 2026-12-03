/**
 * @fileoverview RequestIdTag — shared click-to-copy Request ID tag.
 *
 * Every JSON response — success AND error — is wrapped by the backend's
 * `TraceabilityMiddleware`, which injects a root-level `requestId` into the
 * envelope (`res.data.requestId`). `HttpClient`'s response interceptor also
 * attaches `error.requestId` on failed requests so it survives into a
 * catch block. This component is the single rendering + copy-to-clipboard
 * implementation for that value, consumed by `ApiErrorAlert`,
 * `ErrorBoundary`, and `EmailFailureModal` so the three call sites do not
 * each re-implement the same button + clipboard + reset-timer logic (see
 * `Clipboard.tsx` for the sibling copy-to-clipboard component this mirrors).
 *
 * Renders `null` when `requestId` is falsy — callers never need to wrap it
 * in a conditional.
 *
 * Colour, size, and spacing are deliberately NOT owned by this component —
 * pass them via `className` so each call site can match its surrounding
 * surface (e.g. a danger Alert vs. a neutral modal header vs. the
 * ErrorBoundary fallback screen). This component owns only layout
 * (`inline-flex`), the copy behaviour, and the icon swap.
 *
 * Usage:
 *   <RequestIdTag requestId={error.requestId} className="mt-1 text-[10px] opacity-60 hover:opacity-100" />
 *
 * @param {object} props
 * @param {string|null|undefined} props.requestId - Server-assigned Request ID (`res.data.requestId` / `error.requestId`). Renders nothing when falsy.
 * @param {string} [props.className=""] - Caller-supplied Tailwind classes for colour/size/spacing (this component owns only layout + behaviour).
 * @param {string} [props.title] - Tooltip text override; otherwise uses the active locale.
 */

import { useCallback, useState, type MouseEvent } from "react";
import { LuCopy, LuCopyCheck } from "react-icons/lu";
import { copyToClipboard } from "@/utils/clipboard";
import { formatText } from "@/i18n/format";
import { useDictionary } from "@/i18n/LocaleProvider";

export interface RequestIdTagProps {
    /** Server-assigned Request ID. Renders nothing when falsy. */
    requestId: string | null | undefined;
    /** Caller-supplied Tailwind classes for colour/size/spacing. */
    className?: string;
    /** Tooltip text for the button. */
    title?: string;
}

export function RequestIdTag({ requestId, className = "", title }: RequestIdTagProps) {
    const dict = useDictionary();
    const [copied, setCopied] = useState(false);

    const handleCopy = useCallback(
        async (e: MouseEvent<HTMLButtonElement>) => {
            e.stopPropagation();
            // copyToClipboard falls back to execCommand when navigator.clipboard
            // is unavailable (HTTP / non-secure context), so this works off HTTPS.
            const ok = await copyToClipboard(requestId ?? "");
            if (!ok) return;
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        },
        [requestId],
    );

    if (!requestId) return null;

    return (
        <button type="button" onClick={handleCopy} className={`inline-flex items-center gap-2 font-mono cursor-copy transition-colors ${className}`} title={title ?? dict.sharedControls.copyRequestIdTooltip} aria-label={formatText(dict.sharedControls.requestIdLabel, { id: requestId })}>
            {formatText(dict.sharedControls.requestIdLabel, { id: requestId })}
            {copied ? <LuCopyCheck className="size-[1.1em] text-success-400 shrink-0" aria-hidden /> : <LuCopy className="size-[1.1em] shrink-0" aria-hidden />}
        </button>
    );
}

export default RequestIdTag;
