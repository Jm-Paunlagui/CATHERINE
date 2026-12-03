/**
 * ErrorBoundary.tsx — Catches render errors in the component tree.
 *
 * Usage:
 *   <ErrorBoundary fallback={<p>Something went wrong</p>}>
 *     <MyComponent />
 *   </ErrorBoundary>
 *
 * Omit fallback to use the default Aumovio-styled error UI (ErrorFallback, shared with the
 * App Router segment boundary src/app/[lang]/error.tsx).
 *
 * The Request ID displayed in the fallback UI comes from two sources:
 *   1. error.requestId — set by HttpClient's response interceptor when an API
 *      call fails and the error propagates to a render boundary.
 *   2. clientLogger.error() — sends the error to POST /client/errors and returns
 *      the server-assigned Request ID from the response. This covers pure render
 *      crashes that have no prior API context.
 *
 * Either way, the user always sees a Request ID they can share with support to
 * trace the incident in the Audit Logs.
 */

import { Component, type ErrorInfo, type ReactNode } from "react";
import clientLogger from "@/utils/clientLogger";
import { isChunkLoadError, reloadOnceForStaleChunk } from "@/utils/staleChunkReload";
import { ErrorFallback } from "@/components/feedback/ErrorFallback";

export interface ErrorBoundaryProps {
    children?: ReactNode;
    /** Replaces the default fallback UI. */
    fallback?: ReactNode;
}

interface ErrorBoundaryState {
    hasError: boolean;
    error: (Error & { requestId?: string | null }) | null;
    requestId: string | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    constructor(props: ErrorBoundaryProps) {
        super(props);
        this.state = { hasError: false, error: null, requestId: null };
        this.handleReset = this.handleReset.bind(this);
    }

    static getDerivedStateFromError(error: Error & { requestId?: string | null }): Partial<ErrorBoundaryState> {
        // Preserve any requestId already attached to the error (from HttpClient)
        return { hasError: true, error, requestId: error?.requestId ?? null };
    }

    override componentDidCatch(error: Error, info: ErrorInfo): void {
        // Ship the error to the backend and capture the server-assigned Request ID
        // so the fallback UI can display it even for pure render crashes.
        clientLogger.error(error, info).then((serverRequestId: string | null | undefined) => {
            if (serverRequestId && !this.state.requestId) {
                this.setState({ requestId: serverRequestId });
            }
        });
        // React does not re-dispatch boundary-caught errors to window, so stale chunks are handled here too.
        if (isChunkLoadError(error)) reloadOnceForStaleChunk();
    }

    handleReset(): void {
        this.setState({ hasError: false, error: null, requestId: null });
    }

    override render(): ReactNode {
        if (!this.state.hasError) return this.props.children;
        if (this.props.fallback) return this.props.fallback;

        return <ErrorFallback requestId={this.state.requestId} error={this.state.error} onRetry={this.handleReset} />;
    }
}

export default ErrorBoundary;
