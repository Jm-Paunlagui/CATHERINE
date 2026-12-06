"use client";

/**
 * ChangePassword.view.tsx — Forced / voluntary password change screen.
 *
 * Presentation layer only. Imports useChangePassword hook and Aumovio
 * components. Never imports changePassword.api.ts directly.
 *
 * Shown when:
 *   1. user.requiresPasswordChange === true — an emailed temporary password
 *      (or, during its retirement, the legacy default). The server refuses
 *      every other route for such a session (403 PasswordChangeRequiredError).
 *   2. USER navigates manually to /auth/change-password
 *
 * The `isDefaultPassword` flag is read from the stored user object to
 * tailor the subtitle text without any temp_token flow.
 *
 * Design mirrors Login.view.tsx: full-screen background image, blur
 * overlay, centred Card with Logo + Divider + form.
 */

import { LockClosedIcon } from "@heroicons/react/24/outline";
import PasswordChecklist from "react-password-checklist";

import aumovio from "@/assets/img/aumovio.jpeg";
import { assetSrc } from "@/components/ui/assetSrc";
import ApiErrorAlert from "@/components/feedback/ApiErrorAlert";
import ErrorBoundary from "@/components/feedback/ErrorBoundary";
import Input from "@/components/forms/Input";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Logo from "@/components/ui/Logo";
import Divider from "@/components/ui/typography/Divider";
import { H4 } from "@/components/ui/typography/Heading";
import Paragraph from "@/components/ui/typography/Paragraph";
import { useChangePassword } from "@/features/auth/changePassword.hook";
import type { AuthText } from "@/features/auth/i18n/en-US";

/**
 * @returns {JSX.Element}
 */
function ChangePasswordView({ text }: { text: AuthText["changePassword"] }) {
    const hook = useChangePassword(text);

    // isDefaultPassword is resolved asynchronously in the hook.
    // AuthService.isAuth() is async — never called synchronously at render.
    const isDefaultPassword = hook.isDefaultPassword;
    const isTemporaryPassword = hook.isTemporaryPassword;
    const expiresLabel = hook.temporaryPasswordExpiresAt ? new Date(hook.temporaryPasswordExpiresAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : null;
    const subtitle = isTemporaryPassword
        ? text.temporarySubtitle.replace("{expirySuffix}", expiresLabel ? text.temporaryExpirySuffix.replace("{expiresAt}", expiresLabel) : "")
        : isDefaultPassword
          ? text.defaultSubtitle
          : text.standardSubtitle;

    const canSubmit = hook.isPasswordValid && hook.form.newPassword === hook.form.confirmPassword && hook.form.newPassword.length > 0 && !hook.loading;

    return (
        <div className="fixed flex items-center w-full h-full min-h-screen font-aumovio">
            {/* Background image */}
            <div className="absolute inset-0 -z-10">
                <img alt="" className="object-cover w-full h-full" src={assetSrc(aumovio)} />
            </div>

            {/* Top-left logo — always on dark background image */}
            <div className="absolute z-50 top-2 left-2">
                <Logo variant="white" className="w-auto h-16 md:h-20 lg:h-24" />
            </div>

            {/* Blur overlay */}
            <div className="absolute inset-0 z-0">
                <div className="w-full h-full transition-colors duration-(--duration-moderate) bg-white/20 dark:bg-black/90 backdrop-blur-3xl" />
            </div>

            {/* Page content */}
            <div className="relative z-10 w-full">
                <div className="container h-full mx-auto">
                    <div className="flex items-center justify-center h-full min-h-screen py-8">
                        <div className="w-11/12 md:w-7/12 lg:w-6/12 xl:w-5/12">
                            {/* Change Password Card */}
                            <Card variant="default" padding="none" className={`transition-smooth backface-hidden ${hook.shaking ? "animate-shake ring-2 ring-danger-400" : ""}`} onAnimationEnd={() => hook.setShaking(false)}>
                                <div className="px-6 py-8 lg:px-16">
                                    {/* Card Logo — theme-aware */}
                                    <div className="flex items-center justify-center mb-2 animate-fade-in-up">
                                        <Logo className="w-auto h-16 transition-transform duration-(--duration-normal) hover:scale-110 hover:rotate-6 drop-shadow-lg" />
                                    </div>

                                    <Divider variant="gradient" spacing="sm" />

                                    {/* Title */}
                                    <H4 align="center" className="animate-fade-in-up">
                                        {text.title}
                                    </H4>

                                    {/* Subtitle */}
                                    <Paragraph size="sm" color="muted" className="mt-2 text-center opacity-80 animate-fade-in-up">
                                        {subtitle}
                                    </Paragraph>

                                    {/* Form */}
                                    <form className="mt-8 space-y-4 animate-fade-in-up" style={{ animationDelay: "0.2s" }} onSubmit={hook.handleSubmit} noValidate>
                                        <Input label={text.currentPassword} name="currentPassword" type="password" value={hook.form.currentPassword} onChange={hook.handleChange} placeholder={isTemporaryPassword || isDefaultPassword ? text.temporaryPasswordPlaceholder : text.currentPasswordPlaceholder} autoComplete="current-password" leftIcon={LockClosedIcon} />

                                        <Input label={text.newPassword} name="newPassword" type="password" value={hook.form.newPassword} onChange={hook.handleChange} placeholder={text.newPasswordPlaceholder} autoComplete="new-password" leftIcon={LockClosedIcon} />

                                        <Input label={text.confirmNewPassword} name="confirmPassword" type="password" value={hook.form.confirmPassword} onChange={hook.handleChange} placeholder={text.confirmPasswordPlaceholder} autoComplete="new-password" leftIcon={LockClosedIcon} />

                                        {/* Password checklist (shown when user starts typing new password) */}
                                        {hook.form.newPassword.length > 0 && (
                                            <div className="pt-1">
                                                <PasswordChecklist rules={["minLength", "specialChar", "number", "capital", "match"]} minLength={8} value={hook.form.newPassword} valueAgain={hook.form.confirmPassword} onChange={(valid) => hook.setIsPasswordValid(valid)} iconSize={12} className="text-sm text-black/70 dark:text-white/70 font-aumovio space-y-1" />
                                            </div>
                                        )}

                                        {/* Client validation error */}
                                        {hook.error && (
                                            <Alert variant="danger" size="sm" dismissible>
                                                {hook.error}
                                            </Alert>
                                        )}

                                        {/* Server API error with Request ID */}
                                        <ApiErrorAlert error={hook.apiError} onDismiss={() => hook.setApiError(null)} />

                                        {/* Actions */}
                                        <div className="flex flex-col gap-3 pt-2 animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
                                            <Button type="submit" variant="gradient" size="lg" fullWidth loading={hook.loading} disabled={!canSubmit}>
                                                {hook.loading ? text.submitting : text.submit}
                                            </Button>
                                        </div>
                                    </form>
                                </div>
                            </Card>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function ChangePasswordViewWrapped({ text }: { text: AuthText["changePassword"] }) {
    return (
        <ErrorBoundary>
            <ChangePasswordView text={text} />
        </ErrorBoundary>
    );
}
