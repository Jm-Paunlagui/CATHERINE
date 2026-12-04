/**
 * CORSSetup.page.tsx — Server Component. How to configure cross-origin access for CATHERINE.
 *
 * CATHERINE listens on all interfaces by default — backend HOST=0.0.0.0 and
 * `next dev` without -H — so you reach it at your machine's LAN IP, not localhost.
 * Next.js 16 blocks cross-origin access to dev resources (/_next/*, HMR socket)
 * unless the host is in `allowedDevOrigins` (Frontend/next.config.ts).
 * This page documents that, plus the real CorsMiddleware behaviour
 * (CORS_ORIGINS allow-list + dynamic patterns, dev vs production, CWE-942).
 *
 * Accessible at /about/cors-setup (public). Renders inside the app shell with a
 * right-hand "On this page" rail (shared DocShell). Verified against
 * Backend/src/middleware/security/CorsMiddleware.ts, Frontend/next.config.ts,
 * next/dist/server/lib/router-utils/block-cross-site-dev.js, and both .env.example files.
 */

import { FaCircleCheck, FaGlobe, FaNetworkWired, FaServer, FaShieldHalved, FaTriangleExclamation } from "react-icons/fa6";
import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import { ANIMATE_ENTER_UP, ANIMATE_FADE_IN_UP, ANIM_DELAY_0, BASE_COLOR_BG, BASE_COLOR_TEXT, GRADIENT_COLOR_TEXT, HOVER_LIFT, STANDARD_BORDER, TITLE_COLOR_TEXT, TRANSITION_SPRING, staggerDelay } from "@/assets/styles/pre-set-styles";
import { Callout } from "@/components/shared/DocsPage/Callout";
import { CodeBlock } from "@/components/shared/DocsPage/CodeBlock";
import { DefRow } from "@/components/shared/DocsPage/DefRow";
import { DocShell } from "@/components/shared/DocsPage/DocShell";
import { WhereToGoNext } from "@/components/shared/DocsPage/WhereToGoNext";
import { Badge } from "@/components/ui/Badge";
import { getCORSSetupText } from "@/features/other/corssetup/i18n";
import { rich, fillSlots } from "@/i18n/rich";
import type { Locale } from "@/i18n/config";

// ── Step / point card ─────────────────────────────────────────────────────────
function PointCard({ icon, title, children, color }: { icon: IconType; title: string; children: ReactNode; color: string }) {
    const Icon = icon;

    return (
        <div className={`p-5 rounded-2xl ${BASE_COLOR_BG} ${STANDARD_BORDER} ${TRANSITION_SPRING} ${HOVER_LIFT}`}>
            <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mb-3`}>
                <Icon aria-hidden="true" focusable="false" className="text-(--accent-icon)" />
            </div>
            <h3 className={`font-bold text-sm ${TITLE_COLOR_TEXT}`}>{title}</h3>
            <p className={`text-xs mt-1.5 ${BASE_COLOR_TEXT} opacity-70 leading-relaxed`}>{children}</p>
        </div>
    );
}

// ── Main content ──────────────────────────────────────────────────────────────
export function CORSSetupPage({ lang }: { lang: Locale }) {
    const t = getCORSSetupText(lang);
    const sections = [
        { id: "overview", label: t.sections.overview },
        { id: "lan-ip", label: t.sections.lanIp },
        { id: "find-ip", label: t.sections.findIp },
        { id: "configure", label: t.sections.configure },
        { id: "how-it-works", label: t.sections.howItWorks },
        { id: "allowed", label: t.sections.allowed },
        { id: "production", label: t.sections.production },
        { id: "troubleshooting", label: t.sections.troubleshooting },
        { id: "next", label: t.sections.next },
    ];

    return (
        <DocShell sections={sections}>
            {/* ── Hero ──────────────────────────────────────────────────────────── */}
            <header id="overview" className={`mb-12 scroll-mt-24 ${ANIMATE_FADE_IN_UP} ${ANIM_DELAY_0}`}>
                <p className="text-xs font-bold uppercase tracking-widest text-(--accent-foreground) mb-2">{t.hero.kicker}</p>
                <h1 className={`text-4xl sm:text-5xl font-extrabold tracking-tight ${TITLE_COLOR_TEXT}`}>
                    {fillSlots(t.hero.title, { product: <span className={GRADIENT_COLOR_TEXT}>CORS</span> })}
                </h1>
                <p className={`mt-4 text-lg leading-relaxed ${BASE_COLOR_TEXT} opacity-80 max-w-2xl`}>{rich(t.hero.summary, { codeClassName: "font-mono text-base" })}</p>
                <div className="flex flex-wrap gap-2 mt-5">
                    {t.hero.badges.map((badge, index) => {
                        const variants = ["cyan", "blue", "green", "amber"] as const;
                        return (
                            <Badge key={badge} variant={variants[index] ?? "cyan"} size="sm">
                                {badge}
                            </Badge>
                        );
                    })}
                </div>
            </header>

            {/* ── Use your LAN IP ───────────────────────────────────────────────── */}
            <section id="lan-ip" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.lanIp.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.lanIp.intro, { codeClassName: "font-mono text-xs" })}</p>

                <div className="grid gap-4 sm:grid-cols-2 mb-6">
                    {Object.values(t.lanIp.cards).map((card, i) => (
                        <div key={card.title} className={`${ANIMATE_ENTER_UP} ${staggerDelay(i)}`}>
                            <PointCard icon={i === 0 ? FaServer : FaGlobe} title={card.title} color={i === 0 ? "bg-cyan-400/10 dark:bg-cyan-400/15" : "bg-blue-400/10 dark:bg-blue-400/15"}>
                                {card.body}
                            </PointCard>
                        </div>
                    ))}
                </div>

                <CodeBlock title={t.lanIp.backendEnvTitle}>{`HOST=0.0.0.0   # bind all interfaces — reachable at your LAN IP
PORT=2108`}</CodeBlock>
                <p className={`mt-6 mb-3 text-sm ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.lanIp.devOriginsIntro, { codeClassName: "font-mono text-xs" })}</p>
                <CodeBlock title={t.lanIp.nextConfigTitle} language="ts">{`const nextConfig: NextConfig = {
    output: "export",
    // …existing options…

    // Dev-only: hostnames (no scheme, no port) allowed to load /_next/* and the HMR socket.
    allowedDevOrigins: ["192.168.0.193"], // or a pattern, e.g. "192.168.*.*"
};`}</CodeBlock>
            </section>

            {/* ── Find your IP ──────────────────────────────────────────────────── */}
            <section id="find-ip" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.findIp.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.findIp.intro)}</p>
                <CodeBlock title={t.findIp.devOutputTitle}>{`▲ Next.js 16.4.6 (Turbopack)
- Local:         http://localhost:5173
- Network:       http://192.168.0.193:5173   ←  your LAN IP`}</CodeBlock>
                <div className="h-3" />
                <CodeBlock title={t.findIp.lookupTitle}>{`# Windows — read the "IPv4 Address" line
ipconfig

# Linux / macOS
ip addr | grep "inet "`}</CodeBlock>
                <Callout tone="blue" icon={FaNetworkWired} title={t.findIp.calloutTitle}>
                    {t.findIp.callout}
                </Callout>
            </section>

            {/* ── Configure CORS ────────────────────────────────────────────────── */}
            <section id="configure" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.configure.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.configure.intro, { codeClassName: "font-mono text-xs" })}</p>

                <h3 className={`text-lg font-bold mb-3 ${TITLE_COLOR_TEXT}`}>{t.configure.frontendStep}</h3>
                <CodeBlock title={t.configure.frontendEnvTitle}>{`NEXT_PUBLIC_API_BASE_URL=http://192.168.0.193:2108/api/v1/`}</CodeBlock>

                <h3 className={`text-lg font-bold mb-3 mt-8 ${TITLE_COLOR_TEXT}`}>{t.configure.backendStep}</h3>
                <p className={`mb-4 text-sm ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.configure.origins, { codeClassName: "font-mono text-xs" })}</p>
                <CodeBlock title={t.configure.backendEnvTitle}>{`CORS_ORIGINS=http://192.168.0.193:5173,http://localhost:5173`}</CodeBlock>

                <Callout tone="warn" icon={FaTriangleExclamation} title={t.configure.restartTitle}>
                    {rich(t.configure.restart, { codeClassName: "font-mono text-xs" })}
                </Callout>
            </section>

            {/* ── How CORS resolves ─────────────────────────────────────────────── */}
            <section id="how-it-works" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.resolve.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.resolve.intro, { codeClassName: "font-mono text-xs" })}</p>
                <ol className={`space-y-2 mb-6 text-sm ${BASE_COLOR_TEXT} opacity-85 list-decimal pl-5`}>
                    {t.resolve.decisions.map((decision) => (
                        <li key={decision}>{rich(decision, { codeClassName: "font-mono text-xs" })}</li>
                    ))}
                </ol>

                <h3 className={`text-lg font-bold mb-3 ${TITLE_COLOR_TEXT}`}>{t.resolve.patternsTitle}</h3>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <tbody>
                            {Object.values(t.resolve.patterns).map((pattern) => (
                                <DefRow key={pattern.name} name={pattern.name} value={pattern.value} />
                            ))}
                        </tbody>
                    </table>
                </div>
                <Callout tone="success" icon={FaCircleCheck} title={t.resolve.developmentTitle}>
                    {rich(t.resolve.development, { codeClassName: "font-mono text-xs" })}
                </Callout>
            </section>

            {/* ── Methods & headers ─────────────────────────────────────────────── */}
            <section id="allowed" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.allowed.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.allowed.intro, { codeClassName: "font-mono text-xs" })}</p>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <tbody>
                            {Object.values(t.allowed.rows).map((row) => (
                                <DefRow key={row.name} name={row.name} value={row.value} />
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* ── Production hardening ───────────────────────────────────────────── */}
            <section id="production" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.production.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.production.intro)}</p>
                <ul className={`space-y-2 mb-6 text-sm ${BASE_COLOR_TEXT} opacity-85`}>
                    {Object.values(t.production.items).map((item) => (
                        <li key={item.title} className="flex gap-2.5">
                            <FaShieldHalved aria-hidden="true" focusable="false" className="text-(--accent-icon) mt-1 w-3.5 h-3.5 shrink-0" />
                            <span>
                                {rich(`**${item.title}**`)} — {item.body}
                            </span>
                        </li>
                    ))}
                </ul>
                <CodeBlock title={t.production.envTitle}>{`NODE_ENV=production
CORS_ORIGINS=https://app.example.com
CORS_ALLOW_BROAD_PATTERNS=false   # keep false for internet-facing deployments`}</CodeBlock>
                <Callout tone="danger" icon={FaTriangleExclamation} title={t.production.wildcardTitle}>
                    {rich(t.production.wildcard, { codeClassName: "font-mono text-xs" })}
                </Callout>
            </section>

            {/* ── Troubleshooting ───────────────────────────────────────────────── */}
            <section id="troubleshooting" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-6 ${TITLE_COLOR_TEXT}`}>{t.troubleshooting.title}</h2>
                <div className="space-y-3">
                    {Object.values(t.troubleshooting.items).map((item) => (
                        <div key={item.symptom} className={`p-4 rounded-xl ${BASE_COLOR_BG} ${STANDARD_BORDER}`}>
                            <p className={`text-sm font-semibold ${TITLE_COLOR_TEXT}`}>{item.symptom}</p>
                            <p className={`text-sm mt-1 ${BASE_COLOR_TEXT} opacity-75`}>{item.fix}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── Where to go next ──────────────────────────────────────────────── */}
            <section id="next" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-6 ${TITLE_COLOR_TEXT}`}>{t.next.title}</h2>
                <WhereToGoNext items={Object.values(t.next.items)} />
            </section>

            {/* ── Footer ────────────────────────────────────────────────────────── */}
            <footer className="pt-8 border-t border-grey-200/30 dark:border-grey-700/30 text-center">
                <p className={`text-sm ${BASE_COLOR_TEXT} opacity-50`}>{t.footer}</p>
            </footer>
        </DocShell>
    );
}

export default CORSSetupPage;
