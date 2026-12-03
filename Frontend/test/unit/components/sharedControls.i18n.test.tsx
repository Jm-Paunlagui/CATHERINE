import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Banner from "@/components/ui/Banner";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import ChatBubble from "@/components/ui/ChatBubble";
import Progress from "@/components/ui/Progress";
import Rating from "@/components/ui/Rating";
import SpeedDial from "@/components/ui/SpeedDial";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import VersionBadge from "@/components/ui/VersionBadge";
import Input from "@/components/forms/Input";
import Timepicker from "@/components/forms/Timepicker";
import LoadingScreen from "@/components/layout/LoadingScreen";
import { formatText } from "@/i18n/format";
import { LOCALES } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

describe("shared control dictionary translations", () => {
    it.each(LOCALES.filter((locale) => locale !== "en"))("%s translates representative shared controls and generic error copy", (locale) => {
        const english = getDictionary("en");
        const translated = getDictionary(locale);

        expect(translated.sharedControls.today).not.toBe(english.sharedControls.today);
        expect(translated.sharedControls.pageSize).not.toBe(english.sharedControls.pageSize);
        expect(translated.sharedControls.openSidebar).not.toBe(english.sharedControls.openSidebar);
        expect(translated.errors.generic.title).not.toBe(english.errors.generic.title);
        expect(translated.sharedControls.showPassword).not.toBe(english.sharedControls.showPassword);
        expect(translated.sharedControls.selectTime).not.toBe(english.sharedControls.selectTime);
        expect(translated.sharedControls.openMenu).not.toBe(english.sharedControls.openMenu);
        expect(translated.sharedControls.loadingScreen.subtitles[0]).not.toBe(english.sharedControls.loadingScreen.subtitles[0]);
        expect(translated.sharedControls.systemTheme).not.toBe(english.sharedControls.systemTheme);
        expect(translated.sharedControls.ratingManyStars).not.toBe(english.sharedControls.ratingManyStars);
        expect(translated.sharedControls.versionHistoryTitle).not.toBe(english.sharedControls.versionHistoryTitle);
        expect(translated.sharedControls.releaseStages.dev).not.toBe(english.sharedControls.releaseStages.dev);
    });

    it.each(LOCALES)("%s renders localized generic controls and loading copy", (locale) => {
        const dict = getDictionary(locale);
        const onDismiss = vi.fn();
        const onRemove = vi.fn();

        render(
            <LocaleProvider locale={locale} dict={dict}>
                <>
                    <Input type="password" aria-label="test password" />
                    <Timepicker />
                    <SpeedDial />
                    <Banner onDismiss={onDismiss}>Notice</Banner>
                    <Badge removable onRemove={onRemove}>Queued</Badge>
                    <Progress value={50} label />
                    <Avatar src="/avatar.png" />
                    <Avatar src="/named-avatar.png" name="Ada Lovelace" />
                    <ChatBubble type="image" imageUrl="/shared-image.png" />
                    <LoadingScreen />
                </>
            </LocaleProvider>,
        );

        fireEvent.click(screen.getByRole("button", { name: dict.sharedControls.showPassword }));
        expect(screen.getByRole("button", { name: dict.sharedControls.hidePassword })).toHaveAttribute("aria-pressed", "true");
        expect(screen.getByRole("button", { name: dict.sharedControls.selectTime })).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: dict.sharedControls.remove }));
        expect(onRemove).toHaveBeenCalledOnce();
        expect(screen.getByText(dict.sharedControls.progress)).toBeInTheDocument();
        expect(screen.getByRole("img", { name: dict.sharedControls.avatar })).toBeInTheDocument();
        expect(screen.getByRole("img", { name: "Ada Lovelace" })).toBeInTheDocument();
        expect(screen.getByRole("img", { name: dict.sharedControls.sharedImage })).toBeInTheDocument();

        const menuToggle = screen.getByRole("button", { name: dict.sharedControls.openMenu });
        fireEvent.click(menuToggle);
        expect(screen.getByRole("button", { name: dict.sharedControls.closeMenu })).toHaveAttribute("aria-expanded", "true");

        fireEvent.click(screen.getByRole("button", { name: dict.sharedControls.dismiss }));
        expect(onDismiss).toHaveBeenCalledOnce();

        const loadingTitle = dict.sharedControls.loadingScreen.titles[0]!;
        const titleText = `${loadingTitle.prefix} ${loadingTitle.highlight} ${loadingTitle.suffix}`.trim();
        expect(screen.getByText((_, node) => node?.tagName === "P" && node.textContent?.trim() === titleText)).toBeInTheDocument();
        expect(screen.getByText(dict.sharedControls.loadingScreen.subtitles[0]!)).toBeInTheDocument();
    });

    it("keeps a caller-provided Banner dismiss label", () => {
        render(
            <LocaleProvider locale="en" dict={getDictionary("en")}>
                <Banner dismissLabel="Close notification">Notice</Banner>
            </LocaleProvider>,
        );
        expect(screen.getByRole("button", { name: "Close notification" })).toBeInTheDocument();
    });

    it.each(LOCALES)("%s localizes theme, rating, and version labels", (locale) => {
        const dict = getDictionary(locale);
        const version = "2.4.0";
        const stage = dict.sharedControls.releaseStages.beta;
        const versionValues = { version, stage };

        renderWithProviders(
            <>
                <ThemeToggle />
                <ThemeToggle variant="segmented" />
                <Rating value={1} max={2} onChange={() => {}} />
                <VersionBadge version={version} stage="beta" to="/about/changelog" short />
                <VersionBadge version={version} stage="beta" showStage={false} />
                <VersionBadge version={version} stage="stable" short />
            </>,
            { locale, withVersion: false },
        );

        for (const label of [dict.sharedControls.systemTheme, dict.sharedControls.lightTheme, dict.sharedControls.darkTheme]) {
            expect(screen.getAllByRole("button", { name: label }).length).toBeGreaterThan(0);
        }

        expect(screen.getByRole("button", { name: formatText(dict.sharedControls.ratingOneStar, { count: 1 }) })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: formatText(dict.sharedControls.ratingManyStars, { count: 2 }) })).toBeInTheDocument();
        expect(screen.getByText(dict.sharedControls.releaseStageShortLabels.beta)).toBeInTheDocument();
        expect(screen.getByText(dict.sharedControls.releaseStageShortLabels.stable)).toBeInTheDocument();

        const versionLinkName = formatText(dict.sharedControls.versionHistoryAriaLabel, versionValues);
        const versionLink = screen.getByRole("link", { name: versionLinkName });
        expect(versionLink).toHaveAttribute("title", formatText(dict.sharedControls.versionHistoryTitle, versionValues));
        expect(screen.getByTitle(formatText(dict.sharedControls.versionBadgeTitle, versionValues))).toBeInTheDocument();
    });
});
