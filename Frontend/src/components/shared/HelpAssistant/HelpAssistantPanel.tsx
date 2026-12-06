"use client";

/**
 * HelpAssistantPanel — the Help Assistant's search panel, split out of the shell's first-load JS.
 *
 * Loaded through `next/dynamic` by HelpAssistant.tsx on the first open (and prefetched on launcher
 * hover/focus), then mounted only while `open`. It owns no state: everything comes from the parent's
 * single `useHelpAssistant()` instance via `assistant`, so the hook contract is unchanged. Mounting
 * also applies the Modal-equivalent open behaviour (scroll lock, Escape, #root blur, focus into the
 * search box); unmounting undoes it. Focus RETURN to the launcher stays with HelpAssistant.tsx.
 *
 * Security notes from HelpAssistant.tsx apply unchanged (no dangerouslySetInnerHTML, internal-only
 * navigation targets).
 */
import { QuestionMarkCircleIcon, XMarkIcon, ArrowRightIcon, MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

import { ANIMATE_FADE_IN, ANIMATE_FADE_IN_UP, ANIMATE_SCALE_IN, TRANSITION_COLORS, staggerDelay } from "@/assets/styles/pre-set-styles";

import { SearchInput } from "@/components/forms/SearchInput";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { KBD } from "@/components/ui/KBD";
import { Spinner } from "@/components/ui/Spinner";
import { useDictionary } from "@/i18n/LocaleProvider";
import { formatText } from "@/i18n/format";

import { HelpArticleCard } from "@/features/support/help/components/HelpArticleCard";
import type { UseHelpAssistantResult } from "@/components/shared/HelpAssistant/useHelpAssistant";

/** @type {Record<string, string>} category colour → timeline dot bg class (mirrors HelpArticlePanel). */
const DOT_COLORS: Record<string, string> = {
    blue: "bg-blue-400",
    orange: "bg-orange-400",
    yellow: "bg-warn-400",
    grey: "bg-grey-400",
    purple: "bg-purple-400",
    turquoise: "bg-teal-400",
    red: "bg-danger-400",
};

/**
 * @type {Record<string, string>} category colour key → Badge `variant`.
 * The help data's colour vocabulary (turquoise/yellow/red) differs from the
 * Badge component's variant names (cyan/amber/red), so map explicitly rather
 * than let unmapped keys fall through to an undefined variant style.
 */
const BADGE_VARIANTS: Record<string, "blue" | "orange" | "amber" | "grey" | "purple" | "cyan" | "red"> = {
    blue: "blue",
    orange: "orange",
    yellow: "amber",
    grey: "grey",
    purple: "purple",
    turquoise: "cyan",
    red: "red",
};

/**
 * The open Help Assistant panel, portalled to document.body.
 *
 * @param props.assistant - the parent's `useHelpAssistant()` result.
 */
export default function HelpAssistantPanel({ assistant }: { assistant: UseHelpAssistantResult }) {
    const { closeAssistant, query, setQuery, clearQuery, results, totalMatches, capped, suggestion, applySuggestion, hasQuery, expandedArticleId, toggleArticle, goToHelpCenter, articlesStatus, loadArticles } = assistant;
    const dict = useDictionary();
    const copy = dict.helpAssistant;
    const starterPrompts = [copy.starterPrompts.lockouts, copy.starterPrompts.session, copy.starterPrompts.metrics, copy.starterPrompts.audit];
    const [suggestionBefore, suggestionAfter] = copy.suggestion.split("{suggestion}");
    const searchRef = useRef<HTMLDivElement | null>(null);

    // Mounted only while open: replicate the base Modal's open behaviour so this bespoke panel is
    // indistinguishable from every other modal — lock body scroll, close on Escape, move focus into the
    // search box, and frost the app behind it with `blur-sm` on #root (the platform's canonical backdrop,
    // which honours the "Transparency effects" toggle via index.css). Cleanup on unmount undoes it all.
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent): void => {
            if (e.key === "Escape") closeAssistant();
        };
        document.addEventListener("keydown", onKeyDown);
        document.body.style.overflow = "hidden";

        const root = document.getElementById("root");
        if (root) root.classList.add("blur-sm");

        const focusTimer = setTimeout(() => {
            searchRef.current?.querySelector("input")?.focus();
        }, 50);

        return () => {
            document.removeEventListener("keydown", onKeyDown);
            document.body.style.overflow = "";
            if (root) root.classList.remove("blur-sm");
            clearTimeout(focusTimer);
        };
    }, [closeAssistant]);

    return createPortal(
        <div className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 ${ANIMATE_FADE_IN}`} role="dialog" aria-modal="true" aria-labelledby="help-assistant-title" aria-describedby="help-assistant-subtitle" onClick={closeAssistant}>
            <div
                id="help-assistant-panel"
                className={`relative flex flex-col w-full sm:max-w-2xl max-h-[92vh] sm:max-h-[80vh]
                    bg-(--bg-surface) dark:bg-(--bg-surface-2)
                    rounded-t-overlay sm:rounded-overlay shadow-2xl overflow-hidden font-aumovio
                    ${ANIMATE_SCALE_IN}`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header: identity + search */}
                <div className="flex-none px-5 pt-4 pb-3 border-b border-grey-200 dark:border-grey-700">
                    <div className="flex items-center justify-between gap-3 mb-3">
                        <div className="flex items-center gap-2 min-w-0">
                            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-orange-400/10 text-(--accent-icon) shrink-0">
                                <QuestionMarkCircleIcon className="w-5 h-5" />
                            </span>
                            <div className="min-w-0">
                                <h2 id="help-assistant-title" className="text-sm font-aumovio-bold text-black/85 dark:text-white/90 leading-tight">
                                    {copy.title}
                                </h2>
                                <p id="help-assistant-subtitle" className="text-[11px] text-grey-500 dark:text-white/45 leading-tight">
                                    {copy.subtitle}
                                </p>
                            </div>
                        </div>
                        <button data-lock-exempt="" onClick={closeAssistant} aria-label={dict.common.close} className={`relative hit-area flex items-center justify-center rounded-control w-7 h-7 shrink-0 text-grey-400 hover:text-grey-600 dark:hover:text-grey-300 hover:bg-grey-100 dark:hover:bg-(--bg-surface-3) ${TRANSITION_COLORS}`}>
                            <XMarkIcon className="w-4 h-4" />
                        </button>
                    </div>

                    <div ref={searchRef}>
                        <SearchInput value={query} onChange={setQuery} placeholder={copy.searchPlaceholder} clearLabel={copy.clearSearch} debounce={120} size="md" />
                    </div>
                </div>

                {/* Body: results / starter prompts / empty state */}
                <div className="flex-1 overflow-y-auto hide-scrollbar px-5 py-4">
                    {/* Idle — no query yet: show starter prompts */}
                    {!hasQuery && (
                        <div className={ANIMATE_FADE_IN}>
                            <p className="text-[11px] uppercase tracking-wide font-aumovio-bold text-grey-400 dark:text-white/40 mb-3">{copy.tryAsking}</p>
                            <div className="flex flex-col gap-2">
                                {starterPrompts.map((prompt, i) => (
                                    <button
                                        key={prompt}
                                        type="button"
                                        onClick={() => setQuery(prompt)}
                                        className={`flex items-center gap-2 text-left rounded-control-lg px-3 py-2.5 text-sm
                                            text-black/75 dark:text-white/80
                                            bg-grey-50 dark:bg-white/5 hover:bg-grey-100 dark:hover:bg-white/10
                                            border border-transparent hover:border-grey-200 dark:hover:border-white/10
                                            ${TRANSITION_COLORS} ${ANIMATE_FADE_IN_UP} ${staggerDelay(i)}`}
                                    >
                                        <MagnifyingGlassIcon className="w-4 h-4 shrink-0 text-grey-400" />
                                        <span className="min-w-0">{prompt}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Corpus still loading (lazy `/<lang>/help-articles.json`) — query kept, results follow. */}
                    {hasQuery && (articlesStatus === "idle" || articlesStatus === "loading") && (
                        <div className={`flex justify-center py-10 ${ANIMATE_FADE_IN}`} role="status" aria-live="polite">
                            <Spinner size="md" label={dict.helpAssistant.loading} />
                        </div>
                    )}

                    {/* Corpus failed to load — localised message + retry (re-arms the store). */}
                    {hasQuery && articlesStatus === "error" && (
                        <div className={`flex flex-col items-center text-center py-10 ${ANIMATE_FADE_IN}`} role="alert">
                            <p className="text-sm text-black/80 dark:text-white/85 max-w-xs">{dict.helpAssistant.loadError}</p>
                            <div className="mt-4">
                                <Button variant="ghost" size="sm" onClick={loadArticles}>
                                    {dict.common.retry}
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Results */}
                    {hasQuery && articlesStatus === "ready" && results.length > 0 && (
                        <div className="space-y-1">
                            <div className="flex items-center justify-between mb-3">
                                <p className="text-[11px] text-grey-500 dark:text-white/45">
                                    {formatText(totalMatches === 1 ? copy.resultOne : copy.resultMany, { count: totalMatches })}
                                </p>
                            </div>
                            {results.map((result, i) => (
                                <div key={`${result.categoryId}-${result.article.id}`} className={`rounded-control-lg border border-grey-200/70 dark:border-white/10 px-3 py-2 ${ANIMATE_FADE_IN_UP} ${staggerDelay(i)}`}>
                                    <div className="flex items-center gap-2 mb-1">
                                        <Badge variant={BADGE_VARIANTS[result.categoryColor] ?? "grey"} size="sm" pill>
                                            {result.categoryLabel}
                                        </Badge>
                                    </div>
                                    <HelpArticleCard article={result.article} dotColor={DOT_COLORS[result.categoryColor] ?? "bg-grey-400"} showLine={false} expanded={expandedArticleId === result.article.id} onToggle={toggleArticle} />
                                </div>
                            ))}
                            {capped && (
                                <p className="pt-2 text-center text-[11px] text-grey-400 dark:text-white/40">
                                    {formatText(copy.cappedResults, { shown: results.length, total: totalMatches })}
                                </p>
                            )}
                        </div>
                    )}

                    {/* Empty — query typed, no matches. Always offers a
                        way forward: a "did you mean?" correction when a
                        close corpus word exists, then a clear-search and a
                        full-Help-Center fallback so the user is never left
                        at a dead end. */}
                    {hasQuery && articlesStatus === "ready" && results.length === 0 && (
                        <div className={`flex flex-col items-center text-center py-10 ${ANIMATE_FADE_IN}`}>
                            <span className="flex items-center justify-center w-12 h-12 rounded-full bg-grey-100 dark:bg-white/5 text-grey-400 mb-3">
                                <MagnifyingGlassIcon className="w-6 h-6" />
                            </span>
                            <p className="text-sm font-aumovio-bold text-black/80 dark:text-white/85">{formatText(copy.noResults, { query: query.trim() })}</p>

                            {suggestion ? (
                                <p className="text-xs text-grey-500 dark:text-white/45 mt-1 max-w-xs">
                                    {suggestionBefore}
                                    <button type="button" onClick={applySuggestion} className={`font-aumovio-bold text-(--text-accent) hover:text-(--text-accent-hover) underline underline-offset-2 ${TRANSITION_COLORS}`}>
                                        {suggestion}
                                    </button>
                                    {suggestionAfter}
                                </p>
                            ) : (
                                <p className="text-xs text-grey-500 dark:text-white/45 mt-1 max-w-xs">{copy.noResultsHint}</p>
                            )}

                            <div className="flex items-center gap-4 mt-4">
                                <button type="button" onClick={clearQuery} className={`text-xs font-aumovio-bold text-(--text-accent) hover:text-(--text-accent-hover) ${TRANSITION_COLORS}`}>
                                    {copy.clearSearch}
                                </button>
                                <button type="button" onClick={goToHelpCenter} className={`inline-flex items-center gap-1 text-xs font-aumovio-bold text-grey-500 dark:text-white/50 hover:text-grey-700 dark:hover:text-white/80 ${TRANSITION_COLORS}`}>
                                    {copy.browseHelpCenter} <ArrowRightIcon className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer: full Help Center CTA + shortcut hint */}
                <div className="flex-none flex items-center justify-between gap-3 px-5 py-3 border-t border-grey-200 dark:border-grey-700 bg-grey-50 dark:bg-white/5">
                    <span className="hidden sm:flex items-center gap-1.5 text-[11px] text-grey-400 dark:text-white/40">
                        <KBD keys={["Ctrl", "K"]} size="sm" /> {copy.toggleHint}
                    </span>
                    <Button variant="ghost" size="sm" rightIcon={ArrowRightIcon} onClick={goToHelpCenter}>
                        {copy.openHelpCenter}
                    </Button>
                </div>
            </div>
        </div>,
        document.body,
    );
}
