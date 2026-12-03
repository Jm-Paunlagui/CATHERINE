/**
 * Home.page.tsx — Project Catherine landing page.
 *
 * Inspired by Anthropic's Project Glasswing announcement page, adapted to the
 * Aumovio Design System v3.1. A long-form, section-based narrative page that
 * introduces Project Catherine — securing critical web apps for the AI era.
 *
 * Uses the DocShell layout (left article + right "On this page" rail) for
 * consistent documentation-style navigation with scroll-spy.
 *
 * Architecture: Server Component (no directive, no hooks) — all data comes from
 * home.content.ts, section-level rendering is extracted into the sibling
 * components/ folder. The only client island is the live security demo.
 */

import { DocShell } from "@/components/shared/DocsPage/DocShell";
import { WhereToGoNext } from "@/components/shared/DocsPage/WhereToGoNext";
import { Banner } from "@/components/ui/Banner";
import { Divider } from "@/components/ui/typography/Divider";
import { H2 } from "@/components/ui/typography/Heading";
import type { Locale } from "@/i18n/config";
import ArchitectureSection from "@/features/home/components/ArchitectureSection";
import BenchmarksSection from "@/features/home/components/BenchmarksSection";
import CybersecuritySection from "@/features/home/components/CybersecuritySection";
import FaqSection from "@/features/home/components/FaqSection";
import HeroSection from "@/features/home/components/HeroSection";
import IntroductionSection from "@/features/home/components/IntroductionSection";
import RoadmapSection from "@/features/home/components/RoadmapSection";
import SecurityDemoSection from "@/features/home/components/SecurityDemoSection";
import SourcesSection from "@/features/home/components/SourcesSection";
import TechStackSection from "@/features/home/components/TechStackSection";
import { getHomeContent } from "@/features/home/home.content";
import { getHomeText } from "@/features/home/i18n";

// ─────────────────────────────────────────────────────────────────────────────
// Main view — composes section components with static content
// ─────────────────────────────────────────────────────────────────────────────

export function HomePage({ lang }: { lang: Locale }) {
    const text = getHomeText(lang);
    const { sections, announcement, threatStats, attackDemos, defenseLayers, middlewareSteps, roadmapItems, faqItems, nextLinks } = getHomeContent(text);

    return (
        <>
            {/* ── Announcement banner ─────────────────────────────────────
                Deliberately NOT `sticky`. The Navbar is `sticky top-0 z-50`; a
                second sticky bar pinned to the same top-0 paints over it (it is
                later in the DOM), which is what this used to do. Let it scroll
                away instead — the Navbar is the only thing that stays pinned. */}
            <Banner variant="promo" dismissible dismissLabel={text.bannerDismiss}>
                {text.banner}
            </Banner>

            {/* ── Hero ────────────────────────────────────────────────── */}
            <HeroSection announcement={announcement} text={text.hero} />

            {/* ── Article body (DocShell provides "On this page" rail) ─ */}
            <DocShell sections={sections}>
                {/* §1 — Introduction */}
                <IntroductionSection text={text.introduction} />

                <Divider variant="gradient" spacing="lg" />

                {/* §2 — Cybersecurity in the Age of AI */}
                <CybersecuritySection threatStats={threatStats} text={text.cybersecurity} statSourcePrefix={text.statSourcePrefix} />

                <Divider variant="gradient" spacing="lg" />

                {/* §3 — Catherine Security Demo */}
                <SecurityDemoSection attackDemos={attackDemos} text={text.securityDemo} liveDemoText={text.liveDemo} />

                <Divider variant="gradient" spacing="lg" />

                {/* §4 — Architecture & Defense Layers */}
                <ArchitectureSection middlewareSteps={middlewareSteps} defenseLayers={defenseLayers} text={text.architecture} />

                <Divider variant="gradient" spacing="lg" />

                {/* §5 — Technology Stack */}
                <TechStackSection text={text.techStack} />

                <Divider variant="gradient" spacing="lg" />

                {/* §6 — Security Coverage */}
                <BenchmarksSection text={text.benchmarks} />

                <Divider variant="gradient" spacing="lg" />

                {/* §7 — Plans for Project Catherine */}
                <RoadmapSection roadmapItems={roadmapItems} text={text.roadmap} badgeStatus={text.badgeStatus} />

                <Divider variant="gradient" spacing="lg" />

                {/* §8 — FAQ */}
                <FaqSection faqItems={faqItems} text={text.faq} />

                <Divider variant="gradient" spacing="lg" />

                {/* §9 — Sources & References */}
                <SourcesSection text={text.sources} />

                <Divider variant="gradient" spacing="lg" />

                {/* §10 — Where to Go Next */}
                <section id="next" className="scroll-mt-24 mb-8">
                    <H2 className="mb-6">{text.next.title}</H2>
                    <WhereToGoNext items={nextLinks} />
                </section>
            </DocShell>
        </>
    );
}

export default HomePage;
