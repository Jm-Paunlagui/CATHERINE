"use client";

/**
 * ClientErrorResponses.jsx — Playful, creative HTTP error pages.
 *
 * Each error has its own:
 *   - Unique SVG illustration with animations
 *   - Distinctive color mood (matching Aumovio brand)
 *   - Personality-driven copy
 *   - Rich thematic left & right side decorations (lg+ screens)
 *   - Light & dark mode support
 *
 * Exports: Unauthorized, BadRequest, PageNotFound,
 *          LoginTimeOut, InvalidToken, ServiceUnavailable
 */

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useHydrated } from "@/hooks/useHydrated";
import { useDictionary } from "@/i18n/LocaleProvider";
import { formatText } from "@/i18n/format";
import { NavLink, useLocation } from "@/lib/navigation";
import type { NavigationPath } from "@/lib/navigation/types";
import { CheckCircleIcon } from "@heroicons/react/24/outline";
import { ANIMATE_BOUNCE_IN, ANIMATE_FADE_OUT, ANIMATE_PING, ANIMATE_PULSE, ANIMATE_SPIN, ANIMATE_SCALE_IN, ANIMATE_SCALE_SPRING, ANIM_DELAY_150, FOCUS_RING, staggerDelay } from "@/assets/styles/pre-set-styles";
import { SERVICE_UNAVAILABLE_PAGE_CODES } from "@/constants/httpStatus";
import Button from "@/components/ui/Button";
import Link from "@/components/ui/typography/Link";
import Divider from "@/components/ui/typography/Divider";
import { H2 } from "@/components/ui/typography/Heading";
import Paragraph from "@/components/ui/typography/Paragraph";
import Text from "@/components/ui/typography/Text";
import { RequestIdTag } from "@/components/feedback/RequestIdTag";
import { consumeErrorPagePayload, type ErrorPagePayload } from "@/utils/storage";
import type { ErrorArt } from "@/views/errors/art/types";

import AuthService from "@/lib/auth/AuthService";
import CsrfService from "@/lib/security/CsrfService";
import { useServiceRecovery } from "@/components/shared/serverStatus/useServiceRecovery";
import { returnToPathname } from "@/utils/returnTo";
import { homeNavigation, hrefPath, resolveHomeHref } from "@/utils/smartHome";
import { ServiceStatusPanel } from "@/views/errors/components/ServiceStatusPanel";
import type { ErrorServiceText } from "@/views/errors/i18n";
import { SERVICE_STATUS_TEST_IDS, type ServiceStatusKey } from "@/views/errors/serviceStatus.copy";

/* ─── Shared keyframe injection ─────────────────────────────────────────────── */
const KEYFRAMES = `
  @keyframes err-float    { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-14px)} }
  @keyframes err-floatxs  { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
  @keyframes err-spin-slow{ to{transform:rotate(360deg)} }
  @keyframes err-spin-rev { to{transform:rotate(-360deg)} }
  @keyframes err-blink    { 0%,100%{opacity:1} 49%{opacity:1} 50%,99%{opacity:0} }
  @keyframes err-glitch   { 0%,100%{clip-path:inset(0)} 10%{clip-path:inset(20% 0 60% 0)} 20%{clip-path:inset(70% 0 5% 0)} 30%{clip-path:inset(40% 0 40% 0)} 40%{clip-path:inset(0)} }
  @keyframes err-shake    { 0%,100%{transform:rotate(-1deg)} 50%{transform:rotate(1deg)} }
  @keyframes err-pulse-op { 0%,100%{opacity:.35} 50%{opacity:.9} }
  @keyframes err-drift-l  { 0%,100%{transform:translateX(0)} 50%{transform:translateX(-8px)} }
  @keyframes err-drift-r  { 0%,100%{transform:translateX(0)} 50%{transform:translateX(8px)} }
  @keyframes err-drop     { 0%{transform:translateY(-6px);opacity:0} 100%{transform:translateY(0);opacity:1} }
  @keyframes err-slide-up { from{transform:translateY(30px);opacity:0} to{transform:translateY(0);opacity:1} }
  @keyframes err-zzz      { 0%{opacity:0;transform:translate(0,0) scale(.6)} 20%{opacity:1} 80%{opacity:1} 100%{opacity:0;transform:translate(12px,-20px) scale(1)} }
  @keyframes err-tick     { 0%,100%{transform:rotate(0deg)} 50%{transform:rotate(8deg)} }
  @keyframes err-sand     { 0%{transform:scaleY(1) translateY(0)} 100%{transform:scaleY(0) translateY(10px)} }
  @keyframes err-orbit    { from{transform:rotate(0deg) translateX(60px) rotate(0deg)} to{transform:rotate(360deg) translateX(60px) rotate(-360deg)} }
  @keyframes err-wander   { 0%,100%{transform:translate(0,0) rotate(0deg)} 25%{transform:translate(12px,-8px) rotate(5deg)} 75%{transform:translate(-8px,6px) rotate(-3deg)} }
  @keyframes err-static   { 0%,100%{opacity:.7} 25%{opacity:.3} 50%{opacity:1} 75%{opacity:.4} }
  @keyframes err-spark    { 0%,100%{transform:scale(1);opacity:.6} 50%{transform:scale(1.4);opacity:1} }
  @keyframes err-twinkle  { 0%,100%{opacity:.1;transform:scale(0.6)} 50%{opacity:1;transform:scale(1.4)} }
  @keyframes err-shoot    { 0%{transform:translate(0,0);opacity:1} 70%{opacity:.8} 100%{transform:translate(160px,160px);opacity:0} }
  @keyframes err-fly      { 0%,100%{transform:translate(0,0) rotate(-12deg)} 50%{transform:translate(8px,-18px) rotate(-6deg)} }
  @keyframes err-laser    { 0%,100%{opacity:.08} 50%{opacity:.5} }
  @keyframes err-code-fall{ 0%{transform:translateY(-30px);opacity:0} 15%{opacity:.6} 85%{opacity:.6} 100%{transform:translateY(320px);opacity:0} }
  @keyframes err-bob      { 0%,100%{transform:translateY(0) rotate(-3deg)} 50%{transform:translateY(-12px) rotate(3deg)} }
  @keyframes err-flicker  { 0%,100%{opacity:.8} 30%{opacity:.2} 60%{opacity:.9} 80%{opacity:.3} }
  @keyframes err-hexfall  { 0%{transform:translateY(-10px);opacity:.8} 100%{transform:translateY(240px);opacity:0} }
  @keyframes err-thunder  { 0%,100%{opacity:.5} 10%{opacity:1} 20%{opacity:.2} 35%{opacity:.9} 50%{opacity:.3} }
  @keyframes err-hand-sec { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
  @keyframes err-hand-min { from{transform:rotate(180deg)} to{transform:rotate(540deg)} }
  @keyframes err-page-fall{ 0%{transform:translateY(0) rotate(-5deg);opacity:1} 100%{transform:translateY(140px) rotate(25deg);opacity:0} }
  @keyframes err-circuit  { 0%{stroke-dashoffset:200} 100%{stroke-dashoffset:0} }
  @keyframes err-corrupt  { 0%,100%{transform:scaleX(1) translateX(0)} 25%{transform:scaleX(1.08) translateX(2px)} 50%{transform:scaleX(0.96) translateX(-3px)} 75%{transform:scaleX(1.04) translateX(1px)} }
  @keyframes err-scaffold { 0%,100%{opacity:.7} 50%{opacity:1} }

  /* Reduced motion for every error page. Decor and entrances animate through INLINE styles, which
     class utilities (motion-reduce:*) cannot override; only !important here can. One near-instant
     run rather than animation:none, so entrance wrappers that start at inline opacity:0 with
     'both' fill still end visible, and loops stop on their final frame. */
  @media (prefers-reduced-motion: reduce) {
    [data-client-error-page], [data-client-error-page] *, [data-client-error-page] *::before, [data-client-error-page] *::after {
      animation-duration: 1ms !important;
      animation-delay: 0s !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0s !important;
      transition-delay: 0s !important;
    }
  }
`;

let injected = false;
function injectKeyframes() {
    if (injected) return;
    injected = true;
    const s = document.createElement("style");
    s.textContent = KEYFRAMES;
    document.head.appendChild(s);
}

/* ─── Dynamic override resolution ─────────────────────────────────────────────
 *
 * WHAT THIS DOES
 *   Decides the headline and lead paragraph an error screen shows, preferring
 *   what the server actually said over the component's hardcoded fallback.
 *
 * WHY IT NEEDS TWO SOURCES
 *   The two ways a user reaches an error screen deliver the server's words by
 *   completely different routes, and a resolver that knows only one of them is
 *   dynamic on paper and static in practice:
 *
 *     SOFT navigation — `<Navigate state={{ _serverError }}>` from
 *       ProtectedRoute. React Router state survives, so `location.state` holds
 *       the envelope. Reaches /unauthorized.
 *
 *     HARD navigation — `window.location.replace()` from HttpClient's takeover
 *       branch. A full document load DESTROYS router state, so `location.state`
 *       is always null here. The envelope arrives instead through the
 *       sessionStorage hand-off in `utils/storage.js`. Reaches /login-timeout,
 *       /invalid-token, /too-many-requests and /service-is-currently-unavailable
 *       — i.e. four of the eight screens, every one of which previously showed
 *       hardcoded copy no matter what the server said.
 *
 * PRIORITY (highest → lowest)
 *   1. `location.state.title` / `.subtitle`        — explicit caller override
 *   2. `location.state._serverError` title/message — server, via soft nav
 *   3. stashed payload title/message               — server, via hard nav
 *   4. `titleProp` / `subtitleProp`                — route-level prop override
 *   5. `defaultTitle` / `defaultSubtitle`          — component hardcoded copy
 *
 * ACCURACY RULES (each one is a bug this used to have)
 *   • Only a NON-EMPTY STRING counts. `??` alone falls through on null and
 *     undefined but happily renders `""`, so a server sending an empty message
 *     produced a blank heading — worse than the fallback it skipped.
 *   • A non-string value is IGNORED, never rendered. React throws "Objects are
 *     not valid as a React child" on an object, which would white-screen the
 *     one page whose whole job is to survive a failure.
 *   • The stashed payload must NAME THIS PAGE'S CODE. Within one document a
 *     soft navigation between error screens would otherwise caption a 440 with
 *     a message stashed for a 503. `pageCode` may also be a Set of codes: the
 *     523 page renders for 502/503/504/523 alike, and HttpClient stashes the
 *     REAL status, so a single-code match silently dropped the server's title,
 *     message and Request ID for every 502/503/504.
 *   • The payload is read ONCE, in a lazy initialiser, because reading CLEARS
 *     it. Reading in the render body would consume it on the first render and
 *     lose it on every re-render after.
 */

/**
 * Returns `value` when it is text worth rendering, else null.
 * @param {unknown} value
 * @returns {string|null}
 */
function usableText(value: unknown): string | null {
    return typeof value === "string" && value.trim() !== "" ? value : null;
}

/**
 * Picks the first usable string from `candidates`, else null.
 * O(n) in the candidate count (always 4 here), O(1) space.
 * @param {...unknown} candidates
 * @returns {string|null}
 */
function firstUsable(...candidates: unknown[]): string | null {
    for (const candidate of candidates) {
        const text = usableText(candidate);
        if (text !== null) return text;
    }
    return null;
}

/**
 * Resolves the title and subtitle for one error screen.
 *
 * @param {string} defaultTitle    Component's own headline.
 * @param {string} defaultSubtitle Component's own lead paragraph.
 * @param {string} [titleProp]     Route-level override.
 * @param {string} [subtitleProp]  Route-level override.
 * @param {number|string|ReadonlySet<number>} [pageCode] The status (or set of statuses) this
 *        screen renders for. Required to read the hard-navigation payload; omit it and only
 *        router state and props are consulted.
 * @returns {{ title: string, subtitle: string, requestId: string|null, stored: object|null }}
 *
 * @example
 * const { title, subtitle, requestId } = useErrorOverrides("Access denied.", "No clearance.", titleProp, subtitleProp, 401);
 */
/** Router state an error screen may receive (soft navigation). Every field is untrusted. */
interface ErrorNavState {
    title?: unknown;
    subtitle?: unknown;
    retryAfter?: unknown;
    _serverError?: {
        title?: unknown;
        message?: unknown;
        requestId?: unknown;
        error?: { details?: unknown };
    } | null;
}

/** What {@link useErrorOverrides} resolves. */
export interface ErrorOverrides {
    title: string;
    subtitle: string;
    requestId: string | null;
    /** The stashed payload, only when it names this page's code. Null until hydrated (see `latched`). */
    stored: ErrorPagePayload | null;
    /** False during prerender + the hydration pass; true after. Gate storage-derived output with it. */
    hydrated: boolean;
    /** The code-matched payload, UNGATED: available on the first client pass (for state seeds). */
    latched: ErrorPagePayload | null;
}

/** Props every exported error page takes. */
export interface ErrorPageProps {
    /** Overrides the page headline (server text in router state / the stash still wins). */
    title?: string;
    /** Overrides the lead paragraph (server text in router state / the stash still wins). */
    subtitle?: string;
    /** Localized call-to-action label. */
    cta?: string;
    /** Localized small caption above the error code. */
    caption?: string;
    /** Server-rendered decor + illustration (see `@/views/errors/art`). Absent = no art. */
    art?: ErrorArt;
    /** Extended static locale text for the 429/523 pages; supplied by the server route shell. */
    serviceText?: ErrorServiceText;
}

function useErrorOverrides(defaultTitle: string, defaultSubtitle: string, titleProp?: string, subtitleProp?: string, pageCode?: number | string | ReadonlySet<number>): ErrorOverrides {
    const state = useLocation().state as ErrorNavState | null | undefined;

    // Lazy initialiser: consuming CLEARS the payload, so this must happen exactly once per mount,
    // never in the render body. The latch also survives a hydration recovery re-render (React re-runs
    // lazy initialisers when it re-renders from the nearest boundary).
    const hydrated = useHydrated();
    const [raw] = useState<ErrorPagePayload | null>(consumeErrorPagePayload);

    // A payload stashed for a different screen is not this screen's message.
    const codeMatches = pageCode instanceof Set ? pageCode.has(Number(raw?.code)) : String(raw?.code) === String(pageCode);
    const latched = raw && pageCode != null && codeMatches ? raw : null;
    // The server HTML has no payload (sessionStorage does not exist at build): render without it
    // through the hydration pass, then apply it, so the first client pass matches.
    const payload = hydrated ? latched : null;

    const serverError = state?._serverError ?? null;

    const title = firstUsable(state?.title, serverError?.title, payload?.title, titleProp) ?? defaultTitle;
    const subtitle = firstUsable(state?.subtitle, serverError?.message, payload?.message, subtitleProp) ?? defaultSubtitle;
    const requestId = firstUsable(serverError?.requestId, payload?.requestId);

    return { title, subtitle, requestId, stored: payload, hydrated, latched };
}

/**
 * Where this page's "home" / "Try again" leads — the page the user left off on, not a bare "/" that
 * sent a still-signed-in user to the login form (see utils/smartHome.js for the 6-case matrix).
 *
 * @param {unknown} returnTo The stashed payload's returnTo (re-validated inside, CWE-601).
 * @returns {{ home: string, homeHref: string }} `home` (path + search) is for navigation only;
 *   `homeHref` is the PATH, the only part ever written into a DOM href (CWE-598).
 */
function useSmartHome(returnTo: unknown): { home: NavigationPath; homeHref: NavigationPath } {
    // resolveHomeHref reads the signed-in hint from storage, which the prerender cannot see:
    // use the signed-out answer ("/") until hydrated so the first client pass matches the HTML.
    const hydrated = useHydrated();
    return useMemo(() => {
        const home = hydrated ? resolveHomeHref(returnTo) : "/";
        return { home, homeHref: hrefPath(home) };
    }, [hydrated, returnTo]);
}

/* ─── Shared layout wrapper ──────────────────────────────────────────────────── */
/**
 * Optional slots (523 only; the other seven pages pass none and render exactly as before):
 *   codeLabel      replaces the small "Error" caption above the code (e.g. "Status")
 *   codeClassName  extra classes on the <h1> code (animation)
 *   codeKey        React key on the <h1>: a changed key remounts it so its enter animation replays
 *   actions        replaces the default NavLink > Button block
 *   statusRegion   a node rendered once in the content cell (the page's single live region)
 *   contentWidth   max-width classes for the lead, divider and children (default `max-w-sm`); the 523
 *                  page widens it so its status cards do not wrap into a narrow strip on a laptop
 */
export interface ErrorLayoutProps {
    code: string;
    title: string;
    subtitle: string;
    linkTo: NavigationPath;
    linkLabel: string;
    accentClass: string;
    bgClass: string;
    illustration: ReactNode;
    leftDecor?: ReactNode;
    rightDecor?: ReactNode;
    requestId?: string | null;
    children?: ReactNode;
    /** Replaces the small "Error" caption above the code. */
    codeLabel?: ReactNode;
    /** Extra classes on the <h1> code (animation). */
    codeClassName?: string;
    /** React key on the <h1>: a changed key remounts it so its enter animation replays. */
    codeKey?: string | number;
    /** Replaces the default NavLink > Button block. */
    actions?: ReactNode;
    /** A node rendered once in the content cell (the page's single live region). */
    statusRegion?: ReactNode;
    /** max-width classes for the lead, divider and children. */
    contentWidth?: string;
    /** Fallback caption above the error code; `codeLabel` takes precedence. */
    caption?: string;
}

function ErrorLayout({ code, title, subtitle, linkTo, linkLabel, accentClass, bgClass, illustration, leftDecor, rightDecor, requestId, children, codeLabel, caption, codeClassName = "", codeKey, actions, statusRegion, contentWidth = "max-w-sm" }: ErrorLayoutProps) {
    useEffect(() => {
        injectKeyframes();
    }, []);

    return (
        <div data-client-error-page className={`relative flex items-center justify-center min-h-screen overflow-hidden font-aumovio px-6 py-16 ${bgClass}`}>
            {/* Soft radial backdrop blob */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
                <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full top-1/2 left-1/2 w-150 h-150 opacity-20 dark:opacity-10"
                    style={{
                        background: "radial-gradient(ellipse, currentColor 0%, transparent 70%)",
                    }}
                />
            </div>

            {/* ── Left side decoration (lg+ only) ──
             * Rendered as ambient art: slightly dimmed and edge-faded so the
             * decorations blend into the page surface instead of competing with
             * the centre content. Light mode dims a touch more (softer, near-white
             * surface); dark mode keeps them a little more present.
             */}
            {leftDecor && (
                <div
                    className="absolute top-0 bottom-0 left-0 hidden overflow-hidden pointer-events-none w-72 lg:block opacity-70 dark:opacity-90"
                    aria-hidden="true"
                    style={{ maskImage: "linear-gradient(to right, black 55%, transparent 100%)", WebkitMaskImage: "linear-gradient(to right, black 55%, transparent 100%)" }}
                >
                    {leftDecor}
                </div>
            )}

            {/* ── Right side decoration (lg+ only) ── */}
            {rightDecor && (
                <div
                    className="absolute top-0 bottom-0 right-0 hidden overflow-hidden pointer-events-none w-72 lg:block opacity-70 dark:opacity-90"
                    aria-hidden="true"
                    style={{ maskImage: "linear-gradient(to left, black 55%, transparent 100%)", WebkitMaskImage: "linear-gradient(to left, black 55%, transparent 100%)" }}
                >
                    {rightDecor}
                </div>
            )}

            {/*
             * ── CENTER PIECE ──
             *
             * Mobile/tablet: single column, everything stacked + centered (same as before)
             * lg+: two-column grid — code on the left, content on the right
             */}
            <div className="relative z-10 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-0 lg:divide-x lg:divide-black/10 dark:lg:divide-white/10">
                {/* ── LEFT CELL — illustration + error code ── */}
                <div className="flex flex-col items-center justify-center lg:items-end lg:pr-12">
                    {/* Illustration */}
                    <div className="mb-6 drop-shadow-2xl" style={{ animation: "err-drop .6s ease both" }}>
                        {illustration}
                    </div>

                    {/* Error code — cinematic oversized display */}
                    <div style={{ animation: "err-slide-up .5s .1s ease both", opacity: 0 }}>
                        <Text variant="small" className="block mb-1 tracking-widest text-right uppercase opacity-50 lg:pr-1">
                            {codeLabel ?? caption ?? "Error"}
                        </Text>
                        <h1 key={codeKey} className={`font-aumovio-bold tracking-tight leading-none select-none text-right ${accentClass} ${codeClassName}`.trim()} style={{ fontSize: "clamp(5rem,12vw,9rem)" }}>
                            {code}
                        </h1>
                    </div>
                </div>

                {/* ── RIGHT CELL — title, subtitle, children, cta ── */}
                <div className="flex flex-col items-center justify-center gap-4 lg:items-start lg:pl-12 lg:max-w-10/12">
                    {statusRegion}
                    {/* Title — gradient shimmer for that magical touch */}
                    <div style={{ animation: "err-slide-up .5s .2s ease both", opacity: 0 }}>
                        <H2 size="h3" gradient align="center" className="lg:text-left">
                            {title}
                        </H2>
                    </div>

                    {/* Subtitle — cinematic lead paragraph */}
                    <div style={{ animation: "err-slide-up .5s .3s ease both", opacity: 0 }}>
                        <Paragraph lead className={`${contentWidth} text-center lg:text-left`}>
                            {subtitle}
                        </Paragraph>
                    </div>

                    {/* Gradient divider — visual breathing room */}
                    <div className={`w-full ${contentWidth}`} style={{ animation: "err-slide-up .5s .33s ease both", opacity: 0 }}>
                        <Divider variant="gradient" spacing="sm" />
                    </div>

                    {children && (
                        <div
                            className={`w-full ${contentWidth} text-center lg:text-left`}
                            style={{
                                animation: "err-slide-up .5s .35s ease both",
                                opacity: 0,
                            }}
                        >
                            {children}
                        </div>
                    )}

                    <div
                        style={{
                            animation: "err-slide-up .5s .4s ease both",
                            opacity: 0,
                        }}
                    >
                        {actions ?? (
                            <NavLink to={linkTo}>
                                <Button variant="primary" size="lg" rounded>
                                    {linkLabel}
                                </Button>
                            </NavLink>
                        )}
                    </div>

                    {/* Correlation id — rendered whenever the server sent one.
                        This is the single most useful thing a user can read off
                        an error screen when they contact support, and it used to
                        appear on the 429 screen alone even though every takeover
                        hands one over. Click-to-copy; absent when unknown, never
                        a placeholder. */}
                    {requestId && (
                        <div style={{ animation: "err-slide-up .5s .45s ease both", opacity: 0 }}>
                            <RequestIdTag requestId={requestId} className="text-[10px] text-black/60 dark:text-white/60 hover:text-(--accent-foreground)" />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

/**
 * @param {{ recovered?: boolean }} props `recovered`: the service is back. The lightning and the rain fade
 *   out, then unmount (no endless storm over a healthy server); the sign flips to "BACK ONLINE" and stops pulsing.
 */
function ServerRightDecor({ recovered = false }: { recovered?: boolean }) {
    // The storm fades for ANIMATE_FADE_OUT's duration, then leaves the DOM.
    const [faded, setFaded] = useState(false);
    useEffect(() => {
        if (!recovered) return undefined;
        const t = setTimeout(() => setFaded(true), 600);
        return () => clearTimeout(t);
    }, [recovered]);
    const stormGone = recovered && faded;
    const fade = recovered ? `${ANIMATE_FADE_OUT} motion-reduce:hidden` : undefined;
    return (
        <div className="absolute inset-0">
            {/* Storm cloud with lightning */}
            <div
                className="absolute"
                style={{
                    right: 10,
                    top: "5%",
                    animation: "err-floatxs 4s ease-in-out infinite",
                }}
            >
                <svg width="150" height="110" viewBox="0 0 150 110" fill="none">
                    {/* Cloud body */}
                    <ellipse cx="75" cy="55" rx="64" ry="34" fill="var(--err-chrome-line)" opacity="0.8" />
                    <circle cx="45" cy="45" r="22" fill="var(--err-chrome-line-2)" opacity="0.8" />
                    <circle cx="80" cy="38" r="26" fill="var(--err-chrome-text)" opacity="0.8" />
                    <circle cx="110" cy="46" r="20" fill="var(--err-chrome-line-2)" opacity="0.8" />
                    {/* Lightning bolts + rain: fade out on recovery, then unmount */}
                    {!stormGone && (
                        <>
                            <path
                                d="M65 65 L55 82 L62 82 L52 100"
                                stroke="var(--err-warn-soft)"
                                strokeWidth="3.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className={fade}
                                style={recovered ? undefined : { animation: "err-thunder 2s ease-in-out infinite" }}
                            />
                            <path
                                d="M90 62 L82 76 L88 76 L80 92"
                                stroke="var(--err-warn-soft)"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className={fade}
                                style={recovered ? undefined : { animation: "err-thunder 2s 0.5s ease-in-out infinite" }}
                            />
                            {/* Rain drops */}
                            {([
                                [60, 96],
                                [72, 102],
                                [84, 98],
                                [96, 104],
                                [45, 100],
                            ] as const).map(([x, y], i) => (
                                <line
                                    key={i}
                                    x1={x}
                                    y1={y}
                                    x2={x - 3}
                                    y2={y + 10}
                                    stroke="var(--err-blue-bright)"
                                    strokeWidth="1.5"
                                    opacity="0.5"
                                    className={fade}
                                    style={recovered ? undefined : { animation: `err-drop ${0.8 + i * 0.2}s ${i * 0.15}s ease-in-out infinite` }}
                                />
                            ))}
                        </>
                    )}
                </svg>
            </div>

            {/* Sleeping server tower */}
            <div
                className="absolute"
                style={{
                    right: 20,
                    top: "42%",
                    animation: "err-floatxs 5s ease-in-out infinite",
                }}
            >
                <svg width="90" height="130" viewBox="0 0 90 130" fill="none">
                    <rect x="10" y="5" width="70" height="110" rx="6" fill="var(--err-chrome-2)" stroke="var(--err-chrome-line)" strokeWidth="2" />
                    {/* Server rack units */}
                    {[0, 1, 2, 3, 4].map((i) => (
                        <g key={i}>
                            <rect x="16" y={14 + i * 20} width="58" height="15" rx="2" fill="var(--err-chrome-3)" stroke="var(--err-chrome-line)" strokeWidth="1" />
                            {/* Error/off lights */}
                            <circle
                                cx="22"
                                cy={21 + i * 20}
                                r="3"
                                fill={i === 0 ? "var(--err-danger)" : "var(--err-chrome-line)"}
                                style={
                                    i === 0
                                        ? {
                                              animation: "err-pulse-op 1.5s ease-in-out infinite",
                                          }
                                        : {}
                                }
                            />
                            <circle cx="30" cy={21 + i * 20} r="2.5" fill="var(--err-chrome-line)" />
                            {/* Bar */}
                            <rect x="36" y={18 + i * 20} width="32" height="5" rx="2" fill="var(--err-screen)" opacity="0.8" />
                        </g>
                    ))}
                    {/* Zzz sleep indicators */}
                    {[
                        { x: 58, y: 20, sz: 10, d: "0s" },
                        { x: 65, y: 12, sz: 12, d: ".5s" },
                        { x: 74, y: 4, sz: 15, d: "1s" },
                    ].map(({ x, y, sz, d }, i) => (
                        <text
                            key={i}
                            x={x}
                            y={y}
                            fontSize={sz}
                            fill="var(--err-chrome-text)"
                            fontWeight="bold"
                            fontFamily="sans-serif"
                            style={{
                                animation: `err-zzz 2.5s ${d} ease-in-out infinite`,
                            }}
                        >
                            z
                        </text>
                    ))}
                    {/* Stand */}
                    <rect x="25" y="115" width="40" height="8" rx="3" fill="var(--err-chrome-line)" />
                    <rect x="15" y="123" width="60" height="5" rx="2.5" fill="var(--err-chrome-line)" />
                </svg>
            </div>

            {/* Screwdriver */}
            <div
                className="absolute"
                style={{
                    right: 15,
                    top: "72%",
                    animation: "err-wander 6s 1s ease-in-out infinite",
                }}
            >
                <svg width="24" height="80" viewBox="0 0 24 80" fill="none" style={{ transform: "rotate(20deg)" }}>
                    <rect x="9" y="0" width="6" height="50" rx="3" fill="var(--err-chrome-text)" />
                    <rect x="10" y="50" width="4" height="25" rx="2" fill="var(--err-chrome-text)" />
                    <path d="M8 74 L12 80 L16 74Z" fill="var(--err-chrome-line-2)" />
                    {/* Handle grip lines */}
                    {[8, 16, 24, 32].map((y) => (
                        <line key={y} x1="9" y1={y} x2="15" y2={y} stroke="var(--err-chrome-line-2)" strokeWidth="1.5" />
                    ))}
                </svg>
            </div>

            {/* Under maintenance banner -> BACK ONLINE (static, green) once the service answers */}
            <div
                className="absolute font-mono text-xs font-black border-2 rounded px-2 py-0.5"
                style={{
                    right: 5,
                    top: "88%",
                    borderColor: recovered ? "var(--err-green)" : "var(--err-warn-bright)",
                    color: recovered ? "var(--err-green)" : "var(--err-warn-bright)",
                    opacity: recovered ? 0.8 : 0.5,
                    transform: "rotate(-4deg)",
                    animation: recovered ? "none" : "err-pulse-op 2s ease-in-out infinite",
                    whiteSpace: "nowrap",
                }}
            >
                {recovered ? "BACK ONLINE" : "UNDER MAINTENANCE"}
            </div>
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════════════════════
   400 — Bad Request
   ══════════════════════════════════════════════════════════════════════════════ */
export function BadRequest({ title: titleProp, subtitle: subtitleProp, cta: ctaProp, caption, art }: ErrorPageProps = {}) {
    const { title, subtitle, requestId, stored } = useErrorOverrides("You said what now?", "The request arrived garbled beyond comprehension. Even the server looked twice.", titleProp, subtitleProp, 400);
    const { homeHref } = useSmartHome(stored?.returnTo);
    return (
        <ErrorLayout
            code="400"
            title={title}
            subtitle={subtitle}
            linkTo={homeHref}
            linkLabel={ctaProp ?? "Start fresh"}
            caption={caption}
            accentClass="text-(--warn-foreground)"
            bgClass="bg-gradient-to-br from-white via-warn-50/30 to-yellow-50/20 dark:from-[var(--bg-surface)] dark:via-[var(--bg-surface-2)] dark:to-[var(--bg-surface)]"
            requestId={requestId} illustration={art?.illustration}
            leftDecor={art?.left}
            rightDecor={art?.right}
        />
    );
}

/* ══════════════════════════════════════════════════════════════════════════════
   401 — Unauthorized
   ══════════════════════════════════════════════════════════════════════════════ */
export function Unauthorized({ title: titleProp, subtitle: subtitleProp, cta: ctaProp, caption, art }: ErrorPageProps = {}) {
    const { title, subtitle, requestId, stored } = useErrorOverrides("Access denied.", "You don't have clearance for this zone. Credentials, please.", titleProp, subtitleProp, 401);
    const { homeHref } = useSmartHome(stored?.returnTo);
    return <ErrorLayout code="401" title={title} subtitle={subtitle} linkTo={homeHref} linkLabel={ctaProp ?? "Return to safety"} caption={caption} accentClass="text-(--secondary-foreground)" bgClass="bg-gradient-to-br from-white via-purple-50/20 to-white dark:from-[var(--bg-surface)] dark:via-purple-950/30 dark:to-[var(--bg-surface)]" requestId={requestId} illustration={art?.illustration} leftDecor={art?.left} rightDecor={art?.right} />;
}

/* ══════════════════════════════════════════════════════════════════════════════
   404 — Page Not Found
   ══════════════════════════════════════════════════════════════════════════════ */
export function PageNotFound({ title: titleProp, subtitle: subtitleProp, cta: ctaProp, caption, art }: ErrorPageProps = {}) {
    const { title, subtitle, requestId, stored } = useErrorOverrides("Lost in the void.", "This page packed its bags and went exploring. We have no idea where it ended up.", titleProp, subtitleProp, 404);
    const { homeHref } = useSmartHome(stored?.returnTo);
    return <ErrorLayout code="404" title={title} subtitle={subtitle} linkTo={homeHref} linkLabel={ctaProp ?? "Beam me home"} caption={caption} accentClass="text-(--blue-foreground)" bgClass="bg-gradient-to-br from-white via-blue-50/20 to-white dark:from-[#06080F] dark:via-[#0a1020] dark:to-[#06080F]" requestId={requestId} illustration={art?.illustration} leftDecor={art?.left} rightDecor={art?.right} />;
}

/* ══════════════════════════════════════════════════════════════════════════════
   440 — Login Timeout
   ══════════════════════════════════════════════════════════════════════════════ */
export function LoginTimeOut({ title: titleProp, subtitle: subtitleProp, cta: ctaProp, caption, art }: ErrorPageProps = {}) {
    const { title, subtitle, requestId } = useErrorOverrides("Time stole your session.", "You were gone a little too long. Your session slipped away while you were distracted.", titleProp, subtitleProp, 440);

    useEffect(() => {
        if (process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_ENV !== "development") AuthService.signout();
        CsrfService.clearToken();
    }, []);

    return <ErrorLayout code="440" title={title} subtitle={subtitle} linkTo="/auth" linkLabel={ctaProp ?? "Sign in again"} caption={caption} accentClass="text-(--accent-foreground)" bgClass="bg-gradient-to-br from-white via-orange-50/20 to-white dark:from-[var(--bg-surface)] dark:via-[#180a00] dark:to-[var(--bg-surface)]" requestId={requestId} illustration={art?.illustration} leftDecor={art?.left} rightDecor={art?.right} />;
}

/* ══════════════════════════════════════════════════════════════════════════════
   498 — Invalid Token
   ══════════════════════════════════════════════════════════════════════════════ */
export function InvalidToken({ title: titleProp, subtitle: subtitleProp, cta: ctaProp, caption, art }: ErrorPageProps = {}) {
    const { title, subtitle, requestId } = useErrorOverrides("Token corrupted.", "Your access token arrived in pieces. Someone's been tampering — or time ate it.", titleProp, subtitleProp, 498);

    useEffect(() => {
        if (process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_ENV !== "development") AuthService.signout();
        CsrfService.clearToken();
    }, []);

    return (
        <ErrorLayout code="498" title={title} subtitle={subtitle} linkTo="/auth" linkLabel={ctaProp ?? "Get a fresh token"} caption={caption} accentClass="text-(--danger-foreground)" bgClass="bg-gradient-to-br from-white via-danger-50/20 to-white dark:from-[var(--bg-surface)] dark:via-[#160606] dark:to-[var(--bg-surface)]" requestId={requestId} illustration={art?.illustration} leftDecor={art?.left} rightDecor={art?.right} />
    );
}

/* ══════════════════════════════════════════════════════════════════════════════
   429 — Too Many Requests
   ══════════════════════════════════════════════════════════════════════════════

   WHY THIS VIEW EXISTS
   Before it, a 429 fell through to ServiceUnavailable (523) — "The server is
   napping", with a "Try the home page" button. Both halves were wrong: the
   server is healthy, and retrying is what sustains a rate-limit block. The
   backend limiter counts EVERY request in its window, so an auto-retrying
   client feeds the counter that is blocking it and can never recover.

   Hence the two deliberate design rules here:
     1. NO auto-retry and NO auto-redirect. The retry button stays disabled
        until the countdown reaches zero.
     2. The countdown is the primary content, because "wait N seconds" is the
        only action that actually resolves this state.

   Theme is a queue at a gate, not a fault: a red light, requests backed up
   behind a barrier, and one released at a time. Distinct from every sibling
   (vault 401, space 404, clock 440, circuit 498, seal 422, server 523).
   ══════════════════════════════════════════════════════════════════════════════ */

/** Fallback wait when no source supplies a retry delay, in seconds. */
const RATE_LIMIT_FALLBACK_SECONDS = 60;


/**
 * Normalises any of the retry-delay shapes this app can receive into seconds.
 *
 * ⚠ The backend is NOT consistent here, so string parsing is required rather
 * than optional. `RateLimiterMiddleware` sends `"252 seconds"`, while
 * `AuthService`'s account lockout sends a bare `"30"`, and the `Retry-After`
 * header is a plain integer. `parseInt` handles all three; `Number()` would
 * yield `NaN` for the first and silently fall back to the default.
 *
 * @param {*} raw
 * @returns {number|null} Whole positive seconds, or null when unusable.
 */
function parseRetrySeconds(raw: unknown): number | null {
    if (raw === null || raw === undefined) return null;
    const parsed = typeof raw === "number" ? raw : Number.parseInt(String(raw), 10);
    return Number.isFinite(parsed) && parsed > 0 ? Math.ceil(parsed) : null;
}

/**
 * Resolves the retry delay, in seconds, from the most specific source available.
 *
 * Precedence — most authoritative first:
 *   1. Router state (a same-document navigation carrying the live server error)
 *   2. The sessionStorage payload from `HttpClient`'s hard redirect
 *   3. An explicit prop
 *   4. The fallback constant
 *
 * @param {number|undefined} retryAfterProp
 * @param {object|undefined} state  - `useLocation().state`
 * @param {object|null} stored      - Payload from `useErrorOverrides`
 * @returns {number} Whole seconds, never negative.
 */
function resolveRetryAfter(retryAfterProp: unknown, state: ErrorNavState | null | undefined, stored: ErrorPagePayload | null): number {
    const details = state?._serverError?.error?.details;
    const detail = Array.isArray(details) ? (details as Array<{ field?: unknown; issue?: unknown } | null>).find((d) => d?.field === "retryAfter") : undefined;
    const fromState = detail?.issue ?? state?.retryAfter;
    return parseRetrySeconds(fromState) ?? parseRetrySeconds(stored?.retryAfter) ?? parseRetrySeconds(retryAfterProp) ?? RATE_LIMIT_FALLBACK_SECONDS;
}

/**
 * `137` → `"2:17"`, `59` → `"0:59"`.
 *
 * @param {number} totalSeconds
 * @returns {string}
 */
function formatCountdown(totalSeconds: number): string {
    const safe = Math.max(0, totalSeconds);
    const minutes = Math.floor(safe / 60);
    const seconds = safe % 60;
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/**
 * 429 — Too Many Requests.
 *
 * @param {object}  [props]
 * @param {string}  [props.title]
 * @param {string}  [props.subtitle]
 * @param {number}  [props.retryAfter] - Seconds to wait. Router state overrides this.
 * @param {string}  [props.requestId]  - Correlation id, rendered click-to-copy when present.
 */
export interface TooManyRequestsProps extends ErrorPageProps {
    /** Seconds to wait; the stash and router state win over it. */
    retryAfter?: string | number | null;
    /** Request ID fallback when the stash carries none. */
    requestId?: string | null;
}

export function TooManyRequests({ title: titleProp, subtitle: subtitleProp, cta: ctaProp, caption, art, serviceText: serviceTextProp, retryAfter: retryAfterProp, requestId: requestIdProp }: TooManyRequestsProps = {}) {
    if (!serviceTextProp) throw new Error("TooManyRequests requires server-provided localized serviceText.");
    const errors = useDictionary().errors;
    const pageCopy = serviceTextProp.tooManyRequests;
    const state = useLocation().state as ErrorNavState | null | undefined;

    // ONE consumption for the whole screen. `useErrorOverrides` already reads
    // the stashed payload in a lazy initialiser and hands it back, so this view
    // must NOT consume it a second time — reading CLEARS it, and whichever
    // reader ran second used to get null. That is why the countdown and the
    // headline are resolved from the same object here.
    const {
        title,
        subtitle,
        requestId: resolvedRequestId,
        stored,
        hydrated,
        latched,
    } = useErrorOverrides(
        errors[429].title,
        errors[429].subtitle,
        titleProp,
        subtitleProp,
        429,
    );

    const requestId = resolvedRequestId ?? requestIdProp ?? null;
    const [remaining, setRemaining] = useState(() => resolveRetryAfter(retryAfterProp, state, latched));
    // The prerendered countdown has no payload: show the payload-free value through the hydration pass.
    const shownRemaining = hydrated ? remaining : resolveRetryAfter(retryAfterProp, null, null);

    // One interval, cleared on unmount (CWE-362 — never setState after unmount).
    // Counts down to zero and stops; it never fires a request of its own,
    // because an automatic retry is exactly what keeps a rate limit engaged.
    useEffect(() => {
        if (remaining <= 0) return undefined;
        const id = setInterval(() => setRemaining((s) => (s <= 1 ? 0 : s - 1)), 1000);
        return () => clearInterval(id);
    }, [remaining]);

    const expired = shownRemaining <= 0;
    const { home, homeHref } = useSmartHome(stored?.returnTo);
    // A hard navigation BACK to where the user was — never `reload()`: this document IS
    // /too-many-requests, so reloading it only looped the user into the countdown again.
    const handleRetry = useCallback(() => {
        if (expired) homeNavigation.go(home);
    }, [expired, home]);

    return (
        <ErrorLayout
            code="429"
            title={title}
            subtitle={subtitle}
            linkTo={homeHref}
            linkLabel={ctaProp ?? errors[429].cta}
            caption={caption ?? errors.caption}
            accentClass="text-(--turquoise-foreground)"
            bgClass="bg-gradient-to-br from-white via-turquoise-50/20 to-white dark:from-[var(--bg-surface)] dark:via-[#04161a] dark:to-[var(--bg-surface)]"
            requestId={requestId} illustration={art?.illustration}
            leftDecor={art?.left}
            rightDecor={art?.right}
        >
            <div className="mt-4 space-y-3">
                {/* Countdown — the primary content, because waiting is the only
                    action that clears this state. */}
                <div className="p-4 text-center border bg-white/60 dark:bg-white/5 border-(--turquoise-foreground)/20 rounded-xl" aria-live="polite">
                    <p className="mb-1 text-xs tracking-wide uppercase text-grey-500 dark:text-grey-400 font-aumovio">{expired ? pageCopy.countdown.tryAgain : pageCopy.countdown.tryAgainIn}</p>
                    <p className={`font-aumovio-bold tabular-nums text-3xl ${expired ? "text-(--success-foreground)" : "text-(--turquoise-foreground)"}`}>{expired ? pageCopy.countdown.ready : formatCountdown(shownRemaining)}</p>
                </div>

                <Button variant="primary" fullWidth disabled={!expired} onClick={handleRetry}>
                    {expired ? pageCopy.countdown.tryAgainAction : formatText(pageCopy.countdown.pleaseWait, { time: formatCountdown(shownRemaining) })}
                </Button>

                <div className="p-4 text-sm text-left border bg-white/60 dark:bg-white/5 border-(--turquoise-foreground)/20 rounded-xl text-grey-600 dark:text-grey-400 font-aumovio">
                    <p className="mb-2 font-aumovio-bold text-black/70 dark:text-white/70">{pageCopy.waiting.title}</p>
                    <ul className="space-y-1 list-disc list-inside">
                        <li>{pageCopy.waiting.avoidRefreshing}</li>
                        <li>{pageCopy.waiting.closeDuplicateTabs}</li>
                        <li>{pageCopy.waiting.reportFrequency}</li>
                    </ul>
                </div>
            </div>
        </ErrorLayout>
    );
}

/* ══════════════════════════════════════════════════════════════════════════════
   523 — Service Unavailable
   ══════════════════════════════════════════════════════════════════════════════ */
/** Spinner icon for `Button leftIcon` (the button's own `loading` prop would natively disable it). */
function CooldownSpinner({ className = "" }: { className?: string }) {
    return <span aria-hidden="true" className={`${className} border-2 border-current border-t-transparent rounded-full ${ANIMATE_SPIN} motion-reduce:animate-none!`} />;
}

/** 523 content column: wider than the other pages (two status cards + a cadence line) on laptop screens. */
const SERVICE_CONTENT_WIDTH = "max-w-sm sm:max-w-lg xl:max-w-xl";

export function ServiceUnavailable({ title: titleProp, subtitle: subtitleProp, cta: ctaProp, caption, art, serviceText: serviceTextProp }: ErrorPageProps = {}) {
    if (!serviceTextProp) throw new Error("ServiceUnavailable requires server-provided localized serviceText.");
    const errors = useDictionary().errors;
    const pageCopy = serviceTextProp.serviceUnavailable;
    const statusText = pageCopy.status;
    const { title, subtitle, requestId, stored } = useErrorOverrides(errors[523].title, errors[523].subtitle, titleProp, subtitleProp, SERVICE_UNAVAILABLE_PAGE_CODES);
    // Mounting this page IS the outage signal (a takeover hard-navigates so the store starts idle, OR the
    // server-lock guard navigates in-app, with the store already in danger):
    // the hook reports it, joins the single probe loop and latches "available" on the first 200.
    const { status, cause, meta, checkNow, checkCooldown, continueToApp, returnTo } = useServiceRecovery({ returnTo: stored?.returnTo });
    const available = status === "available";
    // The code the server actually answered with (502/503/504/523); anything else is the page's own 523.
    // No stashed code (opened directly / from the sign-in banner): if the probe found the API up but its
    // database down, that is a 503, not 523 "Origin Unreachable".
    const fallbackCode = cause === "database" ? "503" : "523";
    const downCode = stored && SERVICE_UNAVAILABLE_PAGE_CODES.has(Number(stored.code)) ? String(Number(stored.code)) : fallbackCode;
    // Cooldown / offline: the primary button stays a normal focusable button (a natively `disabled` one
    // drops keyboard focus to <body>). It is marked aria-disabled, shows a spinner icon while a check is
    // running, and its handler is a no-op.
    const inactive = !available && (status === "offline" || checkCooldown);
    const onPrimary = inactive ? undefined : available ? continueToApp : checkNow;
    const helperPath = returnToPathname(returnTo); // PATH only: the query string may carry ids or tokens
    const { homeHref } = useSmartHome(stored?.returnTo);
    const cta = ctaProp ?? errors[523].cta;

    const actions = (
        <div className="flex flex-col items-center gap-3 lg:items-start">
            {/* ONE persistent primary node: its label and variant change, the DOM node (focus, ripple) does not. */}
            <Button
                key="service-cta"
                data-testid={SERVICE_STATUS_TEST_IDS.cta}
                variant={available ? "primary" : "outline"}
                size="lg"
                rounded
                className={`${FOCUS_RING} aria-disabled:opacity-60 aria-disabled:cursor-not-allowed`}
                leftIcon={!available && checkCooldown ? CooldownSpinner : undefined}
                aria-disabled={inactive ? "true" : undefined}
                onClick={onPrimary}
            >
                {available ? pageCopy.continueLabel : pageCopy.checkAgain}
            </Button>
            {available && helperPath && (
                <Text variant="small" className="font-mono text-grey-600 dark:text-grey-400">
                    {formatText(pageCopy.returnsTo, { path: helperPath })}
                </Text>
            )}
            {/* A button, not a link: the full returnTo (query included) is never written into a DOM href. */}
            {!available && returnTo ? (
                <Button variant="link" size="sm" onClick={continueToApp}>
                    {pageCopy.tryAnyway}
                </Button>
            ) : (
                <Link href={homeHref} variant="muted">
                    {cta}
                </Link>
            )}
        </div>
    );

    // The page's single live region: its text only changes when the status does.
    const statusRegion = (
        <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
            {statusText[status === "danger" && cause === "database" ? "databaseDanger" : status].live}
        </div>
    );

    return (
        <ErrorLayout
            code={available ? "200" : downCode}
            codeLabel={available ? pageCopy.availableLabel : pageCopy.downLabel}
            codeKey={available ? "available" : "down"}
            codeClassName={`${ANIMATE_SCALE_IN} motion-reduce:animate-none! motion-reduce:opacity-100! motion-reduce:transform-none!`}
            title={available ? pageCopy.availableTitle : title}
            subtitle={available ? pageCopy.availableLead : subtitle}
            linkTo={homeHref}
            linkLabel={cta}
            accentClass={available ? "text-(--status-success-text)" : "text-(--secondary-foreground)"}
            bgClass="bg-gradient-to-br from-white via-purple-50/20 to-white dark:from-[var(--bg-surface)] dark:via-[#120a1e] dark:to-[var(--bg-surface)]"
            requestId={available ? null : requestId}
            caption={caption ?? errors.caption}
            illustration={<ServiceUnavailableIllustration status={status} attempt={meta.attempt} />}
            leftDecor={art?.left}
            rightDecor={<ServerRightDecor recovered={available} />}
            actions={actions}
            statusRegion={statusRegion}
            contentWidth={SERVICE_CONTENT_WIDTH}
        >
            {!available && (
                <p className="text-sm italic text-grey-600 dark:text-grey-400 font-aumovio">{pageCopy.kicker}</p>
            )}
            <ServiceStatusPanel status={status} meta={meta} cause={cause} statusText={statusText} cadenceText={pageCopy.cadence} />
            {!available && (
                <div className="p-4 mt-4 text-sm text-left border bg-white/60 dark:bg-white/5 border-purple-400/20 rounded-xl text-grey-600 dark:text-grey-400 font-aumovio">
                    <p className="mb-2 font-aumovio-bold text-black/70 dark:text-white/70">{pageCopy.incidentNoteTitle}</p>
                    <ul className="space-y-1 list-disc list-inside">
                        <li>{pageCopy.incidentDetails.time}</li>
                        <li>{pageCopy.incidentDetails.activity}</li>
                        <li>{pageCopy.incidentDetails.messages}</li>
                    </ul>
                </div>
            )}
        </ErrorLayout>
    );
}

// Sparkle positions around the server (left/top in px inside the 220 x 220 illustration).
const SPARKLES = [
    [34, 40],
    [176, 34],
    [18, 118],
    [196, 120],
    [48, 186],
    [168, 190],
];
const NO_MOTION_HIDDEN = "motion-reduce:animate-none! motion-reduce:opacity-100! motion-reduce:transform-none!";

/**
 * The sleeping server. `status` drives it: down = sleeping, one red LED, Zs; restarting = one eye open,
 * accent LEDs pulsing in turn; available = open eyes + smile, green LEDs, a check sign and one celebration.
 * Decorative only (aria-hidden): the page's live region and status card carry the meaning.
 *
 * @param {{ status: string, attempt?: number }} props `attempt` replays the "ping" ring once per probe.
 */
function ServiceUnavailableIllustration({ status = "checking", attempt = 0 }: { status?: ServiceStatusKey; attempt?: number }) {
    const available = status === "available";
    const restarting = status === "restarting";
    const pinging = status === "checking" || status === "unavailable" || status === "database";
    const led = (i: number): string => {
        if (available) return "bg-(--status-success-base)";
        if (restarting) return `bg-(--accent) ${ANIMATE_PULSE} ${staggerDelay(i)} motion-reduce:animate-none!`;
        return i === 1 ? "bg-(--status-danger-base)" : "bg-grey-400 dark:bg-grey-600";
    };
    const eye = <path d="M1 1 Q7 8 13 1" stroke="var(--err-chrome-text)" strokeWidth="2" fill="none" strokeLinecap="round" />;
    const openEye = <circle cx="7" cy="4" r="3" fill="var(--err-chrome-text)" />;

    return (
        <div data-service-illustration className="relative flex items-center justify-center" aria-hidden="true" style={{ width: 220, height: 220 }}>
            {pinging && <div key={attempt} className={`absolute w-36 h-36 rounded-full border-2 border-(--accent-muted) ${ANIMATE_PING} [animation-iteration-count:1]! motion-reduce:hidden`} />}
            <div className="relative" style={{ animation: "err-float 4s ease-in-out infinite" }}>
                <div className="relative overflow-hidden border-2 bg-grey-100 dark:bg-(--bg-surface-3) border-grey-300 dark:border-grey-600 rounded-xl" style={{ width: 110, height: 130 }}>
                    {[0, 1, 2, 3].map((i) => (
                        <div key={i} className="flex items-center gap-2 px-3 py-2 border-b border-grey-200 dark:border-grey-700">
                            <div className={`w-2 h-2 rounded-full ${led(i)}`} style={!available && !restarting && i === 1 ? { animation: "err-pulse-op 1.5s ease-in-out infinite" } : undefined} />
                            <div className="flex-1 h-1.5 rounded-full bg-grey-200 dark:bg-grey-700" />
                        </div>
                    ))}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <div className="flex gap-4 mb-2">
                            <svg width="14" height="8" viewBox="0 0 14 8">
                                {available || restarting ? openEye : eye}
                            </svg>
                            <svg width="14" height="8" viewBox="0 0 14 8">
                                {available ? openEye : eye}
                            </svg>
                        </div>
                        <svg width="20" height="10" viewBox="0 0 20 10">
                            <path d="M2 2 Q10 10 18 2" stroke={available ? "var(--accent-icon)" : "var(--err-chrome-text)"} strokeWidth="2" fill="none" strokeLinecap="round" />
                        </svg>
                    </div>
                </div>
                <div className="w-full h-4 border-b-2 rounded-b-lg bg-grey-200 dark:bg-grey-700 border-x-2 border-grey-300 dark:border-grey-600" />
            </div>
            {[
                { text: "z", size: 16, style: { left: 140, top: 80, animationDelay: "0s" } },
                { text: "Z", size: 20, style: { left: 158, top: 55, animationDelay: ".5s" } },
                { text: "Z", size: 26, style: { left: 172, top: 24, animationDelay: "1s" } },
            ].map(({ text, size, style }, i) => (
                <div
                    key={i}
                    className={`absolute text-(--secondary-foreground) font-aumovio-bold ${available ? `${ANIMATE_FADE_OUT} motion-reduce:hidden` : "motion-reduce:animate-none!"}`}
                    style={{ fontSize: size, ...(available ? { left: style.left, top: style.top } : { animation: `err-zzz 2.5s ${style.animationDelay} ease-in-out infinite`, ...style }) }}
                >
                    {text}
                </div>
            ))}
            {available ? (
                <>
                    <div className={`absolute flex items-center justify-center w-8 h-8 rounded-full bottom-4 left-8 bg-(--status-success-bg) text-(--status-success-text) ${ANIMATE_BOUNCE_IN} ${ANIM_DELAY_150} ${NO_MOTION_HIDDEN}`}>
                        <CheckCircleIcon className="w-6 h-6" />
                    </div>
                    {/* One-shot celebration: the wrapper bounces in, each dot springs in turn and settles at 60 % */}
                    <div className={`absolute inset-0 pointer-events-none motion-reduce:hidden ${ANIMATE_BOUNCE_IN}`}>
                        {SPARKLES.map(([left, top], i) => (
                            <span key={i} className={`absolute w-2 h-2 rounded-full opacity-60 ${i % 2 === 0 ? "bg-(--color-gradient-from)" : "bg-(--color-gradient-to)"} ${ANIMATE_SCALE_SPRING} ${staggerDelay(i)}`} style={{ left, top }} />
                        ))}
                    </div>
                </>
            ) : (
                <div className="absolute bottom-4 left-8 motion-reduce:animate-none!" style={{ animation: "err-shake 2s ease-in-out infinite" }}>
                    <svg width="28" height="32" viewBox="0 0 28 32" fill="none">
                        <path d="M14 2L26 30H2L14 2Z" fill="var(--err-warn-soft)" stroke="var(--err-wood-dark)" strokeWidth="1.5" />
                        <rect x="2" y="24" width="24" height="4" rx="2" fill="var(--err-warn-soft)" stroke="var(--err-wood-dark)" strokeWidth="1" />
                        <path d="M13 10V18M13 22V23" stroke="var(--err-wood-dark)" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                </div>
            )}
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════════════════════
   422 — Unprocessable Entity (Signature Mismatch)
   ══════════════════════════════════════════════════════════════════════════════ */
export function SignatureMismatch({ title: titleProp, subtitle: subtitleProp, cta: ctaProp, caption, art }: ErrorPageProps = {}) {
    // Brought onto the shared resolver so all eight screens behave identically.
    // It was the only page that hardcoded its copy outright, which meant a
    // server that explained WHICH signature failed had no way to say so.
    const { title, subtitle, requestId, stored } = useErrorOverrides(
        "The seal has been broken.",
        "Your request arrived intact — but the signature doesn't match. The payload may have been altered in transit, or the wrong signing key was used.",
        titleProp,
        subtitleProp,
        422,
    );
    const { homeHref } = useSmartHome(stored?.returnTo);

    return (
        <ErrorLayout
            code="422"
            title={title}
            subtitle={subtitle}
            linkTo={homeHref}
            linkLabel={ctaProp ?? "Start over"}
            caption={caption}
            accentClass="text-(--accent-foreground)"
            bgClass="bg-gradient-to-br from-white via-orange-50/20 to-white dark:from-[var(--bg-surface)] dark:via-[#180a00] dark:to-[var(--bg-surface)]"
            requestId={requestId} illustration={art?.illustration}
            leftDecor={art?.left}
            rightDecor={art?.right}
        >
            <div className="p-4 mt-2 text-sm text-left border bg-white/60 dark:bg-white/5 border-(--accent)/20 rounded-xl text-grey-600 dark:text-grey-400 font-aumovio space-y-1">
                <p className="font-aumovio-bold text-black/70 dark:text-white/70 mb-2">Common causes:</p>
                <ul className="space-y-1 list-disc list-inside">
                    <li>Payload was modified after signing</li>
                    <li>Signing key mismatch or rotation</li>
                    <li>Replay with an expired or reused token</li>
                    <li>Missing or extra fields in the body</li>
                </ul>
            </div>
        </ErrorLayout>
    );
}

/* ─── Default exports (named) ─── */
export default {
    Unauthorized,
    BadRequest,
    PageNotFound,
    LoginTimeOut,
    InvalidToken,
    TooManyRequests,
    ServiceUnavailable,
    SignatureMismatch,
};
