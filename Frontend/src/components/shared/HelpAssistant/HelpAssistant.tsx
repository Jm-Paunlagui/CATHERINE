/**
 * HelpAssistant.tsx — Global, platform-wide help launcher (tier-2 shared).
 *
 * WHAT THIS FILE DOES
 * ───────────────────
 * A floating action button that lives on EVERY page — including the
 * unauthenticated /auth screen — opening a searchable panel where a user types
 * a question or keyword and matching Help Center articles surface inline. It
 * reads like a chatbot (ask → answer) but is a deterministic lookup over the
 * same article corpus the Help Center renders — no model, no hallucination
 * surface. The corpus is NOT in the page payload: the first open (or launcher
 * hover/focus) loads the static same-origin `/<lang>/help-articles.json` once
 * per locale; the panel shows a localised loading / error + retry state until
 * it is ready. The launcher and Ctrl/Cmd+K work before the data arrives.
 * The panel itself (HelpAssistantPanel.tsx) is a lazy `next/dynamic` chunk:
 * prefetched on launcher hover/focus, fetched at the latest on first open.
 *
 * ARCHITECTURE (React specialisation — three-tier sharing model)
 * ──────────────────────────────────────────────────────────────
 * Tier 2 (src/components/shared/) because it is consumed by the global app
 * shell across all features, not by one feature. It owns its own UX and pulls:
 *   - DATA      from features/support/help/help.data      (metadata + localised corpus via lazy HelpArticlesProvider)
 *   - RENDERING from features/support/help/components      (HelpArticleCard,
 *                                                           AnswerBody)
 *   - STATE     from ./useHelpAssistant                    (search + role gate)
 * The presentational article renderer is reused verbatim so a launcher answer
 * is pixel-identical to the same article in the full Help Center — highlights,
 * detail JSX, and tag chips included.
 *
 * ANIMATION (UI/UX + Design System v3.1)
 * ──────────────────────────────────────
 * FAB uses BUTTON_SPRING. Panel reuses the Modal's ANIMATE_FADE_IN backdrop +
 * ANIMATE_SCALE_IN panel. Result rows enter with ANIMATE_FADE_IN_UP +
 * staggerDelay(i) in index order. No hard-coded durations.
 *
 * DARK MODE (first-class)
 * ───────────────────────
 * Every surface, border, text, and hover state carries a dark: counterpart
 * against the editorial surface tokens.
 *
 * SECURITY (Cybersecurity specialisation)
 * ───────────────────────────────────────
 * - CWE-79: no dangerouslySetInnerHTML anywhere; AnswerBody builds nodes from
 *   plain string slices.
 * - CWE-601: the only navigation targets are hard-coded internal /about/help
 *   paths with param values passed through encodeURIComponent — no open-redirect
 *   surface, no user-controlled destination.
 * - CWE-287/863: role gating is UX-only over public help text; no sensitive
 *   data is indexed or exposed.
 *
 * @module HelpAssistant
 */

import { QuestionMarkCircleIcon } from "@heroicons/react/24/outline";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";

import { BUTTON_SPRING } from "@/assets/styles/pre-set-styles";

import { useHelpAssistant } from "@/components/shared/HelpAssistant/useHelpAssistant";
import { useDictionary } from "@/i18n/LocaleProvider";

/**
 * The panel (search UI, results, article renderer) is a separate chunk: closed on every first paint, so it
 * stays out of the shell's first-load JS. `loadPanel` is the same import, fired on launcher hover/focus so
 * the chunk is usually cached before the click (the bundler dedupes both into one chunk).
 */
const HelpAssistantPanel = dynamic(() => import("@/components/shared/HelpAssistant/HelpAssistantPanel"), { ssr: false });
const loadPanel = (): void => {
    void import("@/components/shared/HelpAssistant/HelpAssistantPanel").catch(() => undefined);
};

/**
 * How long the FAB comet keeps orbiting after the last pointer interaction
 * before it fades out and settles. Mirrors SearchInput's COMET_IDLE_MS exactly
 * so both surfaces share the same "run while engaged, settle on idle" cadence —
 * the FAB no longer snaps off the instant the mouse leaves.
 */
const COMET_IDLE_MS = 900;

/**
 * The global Help Assistant. Mounted once in the app shell; renders its own
 * portal so it escapes the shell's overflow-hidden clip.
 *
 * @returns {JSX.Element}
 */
export function HelpAssistant() {
    const hook = useHelpAssistant();
    const { open, openAssistant, hidden, showHint, dismissHint, loadArticles } = hook;
    const dict = useDictionary();

    // The launcher element, so focus can be RESTORED to it when the panel closes
    // (accessibility: keyboard/AT users are returned to the control they invoked
    // instead of being dropped at the top of the document — mirrors Modal.tsx).
    const fabRef = useRef<HTMLButtonElement | null>(null);
    const restoreFocusRef = useRef(false);

    // ── FAB comet: hover-sustained, idle-settling (mirrors SearchInput) ─────────
    // The search comet runs WHILE typing and settles ~COMET_IDLE_MS after the
    // user pauses. The FAB mirrors that cadence with one refinement that matches
    // hover semantics: the orbit runs for the ENTIRE time the pointer is over the
    // FAB (a still cursor still counts as engaged, unlike a paused keyboard), and
    // only when the pointer LEAVES do we start the idle-settle — the comet lingers
    // ~COMET_IDLE_MS then fades out smoothly instead of snapping off.
    //   • `hovering` — true from mouseEnter/focus until mouseLeave/blur; keeps the
    //     orbit lit the whole hover, no matter how long the cursor rests.
    //   • `settling` — a short post-leave grace window; the idle timer flips it
    //     off after COMET_IDLE_MS so the fade-out matches the search's settle.
    // The shared `.ai-typing` class is applied while (hovering || settling).
    const [hovering, setHovering] = useState(false);
    const [settling, setSettling] = useState(false);
    const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const startHover = useCallback(() => {
        // Any deliberate engagement with the FAB (hover or keyboard focus) means
        // the user has DISCOVERED it — retire the one-time hint immediately so it
        // never nags again. Idempotent in the hook, so calling it every hover is
        // free after the first. Also prefetches the lazily loaded article corpus
        // (deduped/no-op once ready) so the panel usually opens with data.
        dismissHint();
        loadArticles();
        loadPanel();
        if (idleTimer.current) clearTimeout(idleTimer.current);
        setHovering(true);
        setSettling(false);
    }, [dismissHint, loadArticles]);
    const endHover = useCallback(() => {
        setHovering(false);
        setSettling(true);
        if (idleTimer.current) clearTimeout(idleTimer.current);
        idleTimer.current = setTimeout(() => setSettling(false), COMET_IDLE_MS);
    }, []);
    const cometActive = hovering || settling;
    // Clear the idle timer on unmount so it can't setState on a gone component.
    useEffect(
        () => () => {
            if (idleTimer.current) clearTimeout(idleTimer.current);
        },
        [],
    );

    // Return focus to the FAB after a real open→close so keyboard/AT users land back on the control they
    // invoked (mirrors Modal). The open-side behaviour (scroll lock, Escape, #root blur, focus into the
    // search box) lives in HelpAssistantPanel, which is mounted only while open.
    useEffect(() => {
        if (open) {
            restoreFocusRef.current = true;
            return;
        }
        if (restoreFocusRef.current) {
            restoreFocusRef.current = false;
            fabRef.current?.focus();
        }
    }, [open]);

    // Suppress the launcher entirely on routes that already ARE the help
    // surface (/about/help). Placed AFTER all
    // hooks so the Rules of Hooks are honoured (hooks run every render; only the
    // render OUTPUT is gated). Renders nothing — no FAB and no Ctrl+K-triggered
    // panel. The hook force-closes `open` alongside this, because returning
    // null does not unmount and would otherwise strand the body scroll lock.
    if (hidden) return null;

    return (
        <>
            {/* ── Floating launcher button (visible on every route) ──
                Circular by default; on hover/focus it expands into a pill and
                reveals a "Need Help?" label (see .fab-label in index.css) rather
                than a native title tooltip. It stays rounded-full so the .ai-ring
                comet orbit follows the pill edge and stays visible throughout.

                POSITIONING: sits at bottom-6/right-6 and adds the iOS safe-area
                inset so it clears the home indicator on notched phones, and the
                extra gap keeps it clear of bottom-right toasts which stack above.

                DISCOVERABILITY: on a user's first ever visit `showHint` drives a
                one-time auto-peek of the label plus a soft attention pulse
                (.fab-hint — see index.css), retired permanently the instant the
                user hovers/focuses/opens it or after the hook's peek timeout. */}
            {!open && (
                <button
                    ref={fabRef}
                    type="button"
                    onClick={openAssistant}
                    onMouseEnter={startHover}
                    onMouseLeave={endHover}
                    onFocus={startHover}
                    onBlur={endHover}
                    aria-label={dict.helpAssistant.launcherAriaLabel}
                    aria-haspopup="dialog"
                    aria-expanded={open}
                    aria-controls="help-assistant-panel"
                    className={`group ai-ring ai-ring-fab${cometActive ? " ai-typing" : ""}${showHint ? " fab-hint" : ""} fixed bottom-6 right-6 z-40 flex items-center justify-center h-14 rounded-full
                        bg-orange-400 text-white shadow-lg shadow-orange-400/30
                        hover:bg-orange-500 focus-visible:bg-orange-500 ${BUTTON_SPRING}
                        dark:shadow-black/40 font-aumovio`}
                    style={{ marginBottom: "env(safe-area-inset-bottom, 0px)", marginRight: "env(safe-area-inset-right, 0px)" }}
                >
                    {/* Icon box is a full 3.5rem circle while collapsed (icon
                        centred) and shrinks on hover so the expanded pill spaces
                        the icon and label evenly — see .fab-icon-box / .fab-label
                        in index.css. The comet orbit follows the pill edge. */}
                    <span className="fab-icon-box flex items-center justify-center h-14 shrink-0">
                        <QuestionMarkCircleIcon className="w-7 h-7 shrink-0" />
                    </span>
                    <span className="fab-label text-sm font-semibold leading-none">{dict.helpAssistant.launcherLabel}</span>
                </button>
            )}

            {/* ── Assistant panel (lazy chunk, portalled, chatbot-like) ── */}
            {open && <HelpAssistantPanel assistant={hook} />}
        </>
    );
}

export default HelpAssistant;
