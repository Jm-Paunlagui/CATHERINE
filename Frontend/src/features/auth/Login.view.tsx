"use client";

/**
 * Login.view.tsx — Login page.
 *
 * Presentation layer only. All logic lives in auth.hook.ts.
 * Uses the Aumovio design-system components throughout.
 */

import { LockClosedIcon, UserIcon } from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useHydrated } from "@/hooks/useHydrated";
import { Navigate } from "@/lib/navigation";
import ApiErrorAlert from "@/components/feedback/ApiErrorAlert";
import { ErrorBoundary } from "@/components/feedback/ErrorBoundary";

import Input from "@/components/forms/Input";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Logo from "@/components/ui/Logo";
import Divider from "@/components/ui/typography/Divider";
import { H4 } from "@/components/ui/typography/Heading";
import Paragraph from "@/components/ui/typography/Paragraph";
import Text from "@/components/ui/typography/Text";
import { useAuth } from "@/features/auth/auth.hook";
import type { NavigationPath } from "@/lib/navigation/types";
import { hasSessionHint, resolveSignedInDestination } from "@/features/auth/signedInDestination";
import type { AuthHookText, AuthText } from "@/features/auth/i18n/en-US";
import { pickSignInSubtitle } from "@/features/auth/signInSubtitles";
import { formatText } from "@/i18n/format";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "App";

function formatCountdown(secs: number): string {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    if (m === 0) return `${s}s`;
    return `${m}m ${s.toString().padStart(2, "0")}s`;
}

/** Field a local (client-side) validation error belongs to. Key-based so translated text never breaks the wiring. */
type LocalError = "" | "username" | "password";

export interface LoginViewProps {
    text: AuthText["login"];
    hookText: AuthHookText;
}

export default function LoginView({ text, hookText }: LoginViewProps) {
    const { loading, error, integrityError, login, rateLimitSeconds, clearRateLimit, accountLocked } = useAuth(hookText);
    const [form, setForm] = useState({ username: "", password: "" });
    const [errorEffect, setErrorEffect] = useState(false);
    const [localError, setLocalError] = useState<LocalError>("");
    const [countdown, setCountdown] = useState(0);
    // Chosen once per mount via a lazy initializer so the greeting stays stable
    // across re-renders (typing, countdown ticks) but differs every visit.
    // The random pick differs from the prerendered HTML, so the first client pass shows the fixed
    // first line and the latched pick applies right after hydration (no mismatch).
    const hydrated = useHydrated();
    const [latchedSubtitle] = useState(() => pickSignInSubtitle(text.subtitles));
    const signInSubtitle = hydrated ? latchedSubtitle : text.subtitles[0];

    // Already signed in (valid session) → back to where they left off, or their role page, instead of
    // a login form they have already cleared. The form still renders meanwhile, so a stale hint costs
    // the visitor nothing; no hint → no request at all.
    const [signedInTarget, setSignedInTarget] = useState<NavigationPath | null>(null);
    useEffect(() => {
        if (!hasSessionHint()) return undefined;
        let active = true;
        resolveSignedInDestination()
            .then((dest) => {
                if (active && dest) setSignedInTarget(dest);
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, []);

    // Seed `countdown` from `rateLimitSeconds` whenever the hook reports a new
    // value (including going back to falsy after a successful clear). Adjusted
    // during render — not in a useEffect — per React's documented "adjusting
    // state when a prop changes" pattern (see SearchInput.tsx / Datepicker.tsx):
    // it lands in the same commit as the prop change instead of a synchronous
    // setState-in-effect that triggers a second render.
    const [prevRateLimitSeconds, setPrevRateLimitSeconds] = useState(rateLimitSeconds);
    if (rateLimitSeconds !== prevRateLimitSeconds) {
        setPrevRateLimitSeconds(rateLimitSeconds);
        setCountdown(rateLimitSeconds || 0);
    }

    // Effect owns ONLY the interval subscription — no synchronous setState in
    // its body. The per-tick decrement below runs inside the setInterval
    // callback (deferred, not synchronous with the effect's own execution),
    // so it does not trip react-hooks/set-state-in-effect.
    useEffect(() => {
        if (!rateLimitSeconds) return;
        const id = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    clearInterval(id);
                    clearRateLimit();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(id);
    }, [rateLimitSeconds, clearRateLimit]);

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
        setErrorEffect(false);
        setLocalError("");
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (loading || countdown > 0) return;

        if (!form.username.trim()) {
            setLocalError("username");
            setErrorEffect(true);
            return;
        }
        if (!form.password.trim()) {
            setLocalError("password");
            setErrorEffect(true);
            return;
        }

        const ok = await login(form);
        if (!ok) setErrorEffect(true);
    };

    const localMessage = localError ? text[localError].required : "";
    const displayError = localMessage || error?.message;

    if (signedInTarget) return <Navigate to={signedInTarget} replace />;

    return (
        <ErrorBoundary>
            {/* Top-left logo — always on dark background image */}
            <div className="fixed z-50 top-2 left-2">
                <Logo variant="white" className="w-auto h-16 md:h-20 lg:h-24" />
            </div>

            {/* Login Card */}
            <Card variant="default" padding="none" className={`transition-smooth backface-hidden ${errorEffect ? "animate-shake ring-2 ring-danger-400" : ""}`} onAnimationEnd={() => setErrorEffect(false)}>
                <div className="px-6 py-8 lg:px-16">
                    {/* Card Logo — theme-aware */}
                    <div className="flex items-center justify-center mb-2 animate-fade-in-up">
                        <Logo className="w-auto h-16 transition-transform duration-300 hover:scale-110 hover:rotate-6 drop-shadow-lg" />
                    </div>

                    <Divider variant="gradient" spacing="sm" />

                    {/* Title */}
                    <H4 align="center" className="animate-fade-in-up">
                        {formatText(text.title, { app: APP_NAME })}
                    </H4>

                    {/* Subtitle — rotates per visit; every phrase of a locale pool has the same length so the layout never reflows */}
                    <Paragraph size="sm" color="muted" className="mt-2 text-center opacity-80 animate-fade-in-up">
                        {signInSubtitle}
                    </Paragraph>

                    {/* Form */}
                    <form className="mt-8 space-y-4 animate-fade-in-up" style={{ animationDelay: "0.2s" }} onSubmit={handleSubmit}>
                        <Input label={text.username.label} name="username" type="text" placeholder={text.username.placeholder} value={form.username} onChange={handleChange} autoComplete="username" leftIcon={UserIcon} error={errorEffect && localError === "username" ? localMessage : undefined} />

                        <Input label={text.password.label} name="password" type="password" placeholder={text.password.placeholder} value={form.password} onChange={handleChange} autoComplete="current-password" leftIcon={LockClosedIcon} error={errorEffect && localError === "password" ? localMessage : undefined} />

                        {/* Rate-limit lockout alert */}
                        {countdown > 0 && (
                            <Alert variant="warning" title={text.rateLimit.title} size="sm">
                                {formatText(text.rateLimit.body, { time: formatCountdown(countdown) })}
                            </Alert>
                        )}

                        {/* Permanent lockout alert (admin reset required) */}
                        {accountLocked && (
                            <Alert variant="danger" title={text.locked.title} size="sm">
                                {text.locked.body}
                            </Alert>
                        )}

                        {/* Account integrity error (tampered/corrupted record) */}
                        {integrityError && displayError && countdown === 0 && (
                            <Alert variant="warning" title={text.integrityTitle} size="sm" dismissible>
                                {displayError}
                            </Alert>
                        )}

                        {/* Server error (non-rate-limit, non-integrity) */}
                        {!integrityError && !accountLocked && error && !localError && countdown === 0 && <ApiErrorAlert error={error} onDismiss={() => {}} />}

                        {/* Actions */}
                        <div className="flex flex-col gap-3 pt-2 animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
                            <Text variant="italic">{formatText(text.credentialsHint, { app: APP_NAME })}</Text>
                            <Button type="submit" variant="gradient" size="lg" fullWidth loading={loading} disabled={loading || countdown > 0 || accountLocked}>
                                {loading ? text.submit.busy : countdown > 0 ? formatText(text.submit.lockedOut, { time: formatCountdown(countdown) }) : accountLocked ? text.submit.accountLocked : text.submit.idle}
                            </Button>
                        </div>
                    </form>
                </div>
            </Card>
        </ErrorBoundary>
    );
}
