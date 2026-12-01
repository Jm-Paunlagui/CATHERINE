/**
 * GettingStarted.page.tsx — Server Component. Developer-friendly onboarding page.
 *
 * Styled like the Tailwind CSS docs: left sidebar table-of-contents,
 * numbered step cards with code blocks (copy-to-clipboard), and a clean
 * documentation layout using the Aumovio design system.
 *
 * Accessible at /about/getting-started (public — no auth required so new
 * developers can read it before setting up the database).
 */

import { faArrowRight, faChartBar, faCircleCheck, faShieldHalved, faUserShield } from "@fortawesome/free-solid-svg-icons";
import type { ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { ANIMATE_ENTER_UP, ANIMATE_FADE_IN_UP, ANIM_DELAY_0, ANIM_DELAY_100, BASE_COLOR_BG, BASE_COLOR_TEXT, GRADIENT_COLOR_TEXT, HOVER_LIFT, STANDARD_BORDER, TITLE_COLOR_TEXT, TRANSITION_SPRING, staggerDelay } from "@/assets/styles/pre-set-styles";
import { CodeBlock } from "@/components/shared/DocsPage/CodeBlock";
import { DocShell } from "@/components/shared/DocsPage/DocShell";
import { WhereToGoNext } from "@/components/shared/DocsPage/WhereToGoNext";
import { Badge, type BadgeProps } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { rich } from "@/i18n/rich";
import type { Locale } from "@/i18n/config";
import { getGettingStartedText } from "@/features/other/gettingstarted/i18n";

const OPTIONAL_PREREQUISITES = new Set(["instantClient", "sqlClient"]);

// ── Numbered step card ────────────────────────────────────────────────────────
function StepCard({ number, title, children, className = "" }: { number: number | string; title: ReactNode; children: ReactNode; className?: string }) {
    return (
        <div className={`flex gap-4 ${className}`}>
            <div className="shrink-0 flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-orange-400 text-(--on-accent-text) flex items-center justify-center text-sm font-bold shadow-md shadow-orange-400/25">{number}</div>
                <div className="flex-1 w-px bg-grey-300/30 dark:bg-grey-600/30 mt-2" />
            </div>
            <div className="pb-8 min-w-0 flex-1">
                <h3 className={`text-lg font-bold mb-3 ${TITLE_COLOR_TEXT}`}>{title}</h3>
                <div className="space-y-4">{children}</div>
            </div>
        </div>
    );
}

// ── Prerequisite row ──────────────────────────────────────────────────────────
function PrereqRow({ name, version, note, required = true, optionalLabel }: { name: string; version?: string; note?: ReactNode; required?: boolean; optionalLabel: string }) {
    return (
        <div className={`flex items-start gap-3 p-3 rounded-lg ${BASE_COLOR_BG} ${STANDARD_BORDER}`}>
            <FontAwesomeIcon icon={faCircleCheck} className={`mt-0.5 ${required ? "text-(--success-icon)" : "text-grey-400"}`} />
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className={`font-semibold text-sm ${TITLE_COLOR_TEXT}`}>{name}</span>
                    {version && (
                        <Badge variant="blue" size="xs">
                            {version}
                        </Badge>
                    )}
                    {!required && (
                        <Badge variant="grey" size="xs">
                            {optionalLabel}
                        </Badge>
                    )}
                </div>
                {note && <p className={`text-xs mt-0.5 ${BASE_COLOR_TEXT} opacity-70`}>{note}</p>}
            </div>
        </div>
    );
}

// ── Env var table row ─────────────────────────────────────────────────────────
function EnvRow({ name, purpose }: { name: string; purpose: ReactNode }) {
    return (
        <tr className="border-b border-grey-200/30 dark:border-grey-700/30">
            <td className="py-2.5 pr-4">
                <code className="text-xs font-mono px-1.5 py-0.5 rounded bg-orange-400/10 text-(--accent-foreground)">{name}</code>
            </td>
            <td className={`py-2.5 text-sm ${BASE_COLOR_TEXT} opacity-80`}>{purpose}</td>
        </tr>
    );
}

// ── Troubleshooting row ───────────────────────────────────────────────────────
function TroubleRow({ symptom, fix }: { symptom: ReactNode; fix: ReactNode }) {
    return (
        <div className={`p-4 rounded-xl ${BASE_COLOR_BG} ${STANDARD_BORDER}`}>
            <p className={`text-sm font-semibold ${TITLE_COLOR_TEXT}`}>{symptom}</p>
            <p className={`text-sm mt-1 ${BASE_COLOR_TEXT} opacity-75`}>{fix}</p>
        </div>
    );
}

// ── Main content ──────────────────────────────────────────────────────────────
export function GettingStartedPage({ lang }: { lang: Locale }) {
    const t = getGettingStartedText(lang);
    const sections = [
        { id: "overview", label: t.sections.overview },
        { id: "prerequisites", label: t.sections.prerequisites },
        { id: "quick-start", label: t.sections.quickStart },
        { id: "backend-setup", label: t.sections.backendSetup },
        { id: "secrets", label: t.sections.secrets },
        { id: "database", label: t.sections.database },
        { id: "frontend-setup", label: t.sections.frontendSetup },
        { id: "running", label: t.sections.running },
        { id: "demo-accounts", label: t.sections.demoAccounts },
        { id: "features", label: t.sections.features },
        { id: "troubleshooting", label: t.sections.troubleshooting },
    ];
    return (
        <DocShell sections={sections}>
                    {/* ── Hero ──────────────────────────────────────────────────── */}
                    <header id="overview" className={`mb-12 scroll-mt-24 ${ANIMATE_FADE_IN_UP} ${ANIM_DELAY_0}`}>
                        <p className="text-xs font-bold uppercase tracking-widest text-(--accent-foreground) mb-2">{t.hero.kicker}</p>
                        <h1 className={`text-4xl sm:text-5xl font-extrabold tracking-tight ${TITLE_COLOR_TEXT}`}>
                            {t.hero.titleLead} <span className={GRADIENT_COLOR_TEXT}>CATHERINE</span> {t.hero.titleSuffix}
                        </h1>
                        <p className={`mt-4 text-lg leading-relaxed ${BASE_COLOR_TEXT} opacity-80 max-w-2xl`}>
                            {rich(t.hero.summary)}
                        </p>
                        <div className="flex flex-wrap gap-2 mt-5">
                            <Badge variant="orange" size="sm">{t.hero.badges[0]}</Badge>
                            <Badge variant="blue" size="sm">{t.hero.badges[1]}</Badge>
                            <Badge variant="purple" size="sm">{t.hero.badges[2]}</Badge>
                            <Badge variant="green" size="sm">{t.hero.badges[3]}</Badge>
                            <Badge variant="cyan" size="sm">{t.hero.badges[4]}</Badge>
                            <Badge variant="amber" size="sm">{t.hero.badges[5]}</Badge>
                        </div>
                    </header>

                    {/* ── Prerequisites ─────────────────────────────────────────── */}
                    <section id="prerequisites" className={`mb-14 scroll-mt-24 ${ANIMATE_FADE_IN_UP} ${ANIM_DELAY_100}`}>
                        <h2 className={`text-2xl font-extrabold mb-6 ${TITLE_COLOR_TEXT}`}>{t.prerequisites.title}</h2>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {Object.entries(t.prerequisites.items).map(([key, item]) => <PrereqRow key={item.name} {...item} required={!OPTIONAL_PREREQUISITES.has(key)} optionalLabel={t.labels.optional} />)}
                        </div>
                    </section>

                    {/* ── Quick Start (Demo Mode) ──────────────────────────────── */}
                    <section id="quick-start" className="mb-14 scroll-mt-24">
                        <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.quickStart.title}</h2>
                        <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>
                            {rich(t.quickStart.intro)}
                        </p>

                        <StepCard number={1} title={t.quickStart.steps.clone}>
                            <CodeBlock title="Terminal">{`git clone https://github.com/Jm-Paunlagui/CATHERINE.git
cd CATHERINE`}</CodeBlock>
                            <CodeBlock title="Terminal — Backend">{`cd Backend
bun install`}</CodeBlock>
                            <CodeBlock title="Terminal — Frontend">{`cd ../Frontend
bun install`}</CodeBlock>
                        </StepCard>

                        <StepCard number={2} title={t.quickStart.steps.env}>
                            <p className={`text-sm ${BASE_COLOR_TEXT} opacity-75`}>{t.quickStart.copyExamples}</p>
                            <CodeBlock title="Terminal — Backend">{`cd Backend
cp .env.example .env`}</CodeBlock>
                            <p className={`text-sm ${BASE_COLOR_TEXT} opacity-75`}>{t.quickStart.generateEachSecret}</p>
                            <CodeBlock title="Terminal">{`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`}</CodeBlock>
                            <p className={`text-sm ${BASE_COLOR_TEXT} opacity-75`}>
                                {t.quickStart.setThese} <code className="text-(--accent-foreground) bg-orange-400/10 px-1.5 py-0.5 rounded text-xs font-mono">Backend/.env</code>:
                            </p>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="border-b border-grey-300/30 dark:border-grey-700/30">
                                            <th className={`py-2 pr-4 text-xs font-bold uppercase tracking-wider ${TITLE_COLOR_TEXT}`}>{t.quickStart.variable}</th>
                                            <th className={`py-2 text-xs font-bold uppercase tracking-wider ${TITLE_COLOR_TEXT}`}>{t.quickStart.purpose}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <EnvRow name="JWT_SECRET" purpose={t.quickStart.envRows.jwt} />
                                        <EnvRow name="CSRF_SECRET" purpose={t.quickStart.envRows.csrf} />
                                        <EnvRow name="COOKIE_SECRET" purpose={t.quickStart.envRows.cookie} />
                                        <EnvRow name="ARGON2_PEPPER" purpose={t.quickStart.envRows.pepper} />
                                        <EnvRow name="DATA_SIGNING_SECRET" purpose={t.quickStart.envRows.signing} />
                                        <EnvRow name="CHANGELOG_ENCRYPTION_KEY" purpose={t.quickStart.envRows.changelog} />
                                    </tbody>
                                </table>
                            </div>
                        </StepCard>

                        <StepCard number={3} title={t.quickStart.steps.demo}>
                            <p className={`text-sm ${BASE_COLOR_TEXT} opacity-75`}>
                                {t.quickStart.addLine} <code className="text-(--accent-foreground) bg-orange-400/10 px-1.5 py-0.5 rounded text-xs font-mono">Backend/.env</code>:
                            </p>
                            <CodeBlock title="Backend/.env">{`DEMO_MODE=true`}</CodeBlock>
                        </StepCard>

                        <StepCard number={4} title={t.quickStart.steps.servers}>
                            <Tabs
                                variant="pill"
                                size="sm"
                                tabs={[
                                    {
                                        id: "two-terminals",
                                        label: t.quickStart.terminals,
                                        content: (
                                            <div className="space-y-3 mt-4">
                                                <CodeBlock title="Terminal 1 — Backend">{`cd Backend && bun run start`}</CodeBlock>
                                                <CodeBlock title="Terminal 2 — Frontend">{`cd Frontend && bun run dev`}</CodeBlock>
                                            </div>
                                        ),
                                    },
                                    {
                                        id: "concurrently",
                                        label: t.quickStart.concurrently,
                                        content: (
                                            <div className="mt-4">
                                                <CodeBlock title="Terminal (from root)">{`# Install concurrently globally first:
bun add -g concurrently

concurrently "cd Backend && bun run start" "cd Frontend && bun run dev"`}</CodeBlock>
                                            </div>
                                        ),
                                    },
                                ]}
                            />
                        </StepCard>

                        <StepCard number={5} title={t.quickStart.steps.open}>
                            <p className={`text-sm ${BASE_COLOR_TEXT} opacity-75`}>
                                {t.quickStart.openMachine} <code className="text-(--accent-foreground) bg-orange-400/10 px-1.5 py-0.5 rounded text-xs font-mono">http://192.168.0.193:5173</code>{rich(t.quickStart.openMachineRest, { codeClassName: "font-mono text-xs" })}
                            </p>
                        </StepCard>
                    </section>

                    {/* ── Backend Setup (Full) ─────────────────────────────────── */}
                    <section id="backend-setup" className="mb-14 scroll-mt-24">
                        <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.backend.title}</h2>
                        <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{t.backend.intro}</p>

                        <StepCard number={1} title={t.backend.steps.install}>
                            <CodeBlock title="Terminal">{`cd Backend
bun install`}</CodeBlock>
                        </StepCard>

                        <StepCard number={2} title={t.backend.steps.env}>
                            <CodeBlock title="Terminal">{`cp .env.example .env
# Windows PowerShell:
# Copy-Item .env.example .env`}</CodeBlock>
                        </StepCard>

                        <StepCard number={3} title={t.backend.steps.database}>
                            <p className={`text-sm ${BASE_COLOR_TEXT} opacity-75`}>
                                {t.backend.setThese} <code className="text-(--accent-foreground) bg-orange-400/10 px-1.5 py-0.5 rounded text-xs font-mono">Backend/.env</code>:
                            </p>
                            <CodeBlock title="Backend/.env">{`DB_TYPE=oracle
DB_HOST=localhost
DB_PORT=1521
DB_APP_SERVICE_NAME=XEPDB1
ORACLE_INSTANT_CLIENT=C:\\oracle\\instantclient_23_8

APP_DB_USERNAME=your_schema_user
APP_DB_PASSWORD=your_schema_password

PASSWORD_HASH_MODE=argon2
PORT=2108
HOST=0.0.0.0`}</CodeBlock>
                        </StepCard>
                    </section>

                    {/* ── Generate Secrets ──────────────────────────────────────── */}
                    <section id="secrets" className="mb-14 scroll-mt-24">
                        <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.secrets.title}</h2>
                        <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>
                            {rich(t.secrets.intro)}
                        </p>
                        <CodeBlock title="Terminal">{`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`}</CodeBlock>

                        <div className="mt-6 overflow-x-auto">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="border-b border-grey-300/30 dark:border-grey-700/30">
                                        <th className={`py-2 pr-4 text-xs font-bold uppercase tracking-wider ${TITLE_COLOR_TEXT}`}>{t.secrets.variable}</th>
                                        <th className={`py-2 text-xs font-bold uppercase tracking-wider ${TITLE_COLOR_TEXT}`}>{t.secrets.purpose}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <EnvRow name="JWT_SECRET" purpose={t.secrets.rows.jwt} />
                                    <EnvRow name="CSRF_SECRET" purpose={t.secrets.rows.csrf} />
                                    <EnvRow name="COOKIE_SECRET" purpose={t.secrets.rows.cookie} />
                                    <EnvRow name="ARGON2_PEPPER" purpose={t.secrets.rows.pepper} />
                                    <EnvRow name="DATA_SIGNING_SECRET" purpose={t.secrets.rows.signing} />
                                    <EnvRow name="CHANGELOG_ENCRYPTION_KEY" purpose={t.secrets.rows.changelog} />
                                </tbody>
                            </table>
                        </div>

                        <div className={`mt-6 p-4 rounded-xl border border-warn-400/30 bg-warn-400/5`}>
                            <p className={`text-sm font-semibold text-(--warn-foreground)`}>{t.secrets.important}</p>
                            <p className={`text-sm mt-1 ${BASE_COLOR_TEXT} opacity-75`}>
                                {rich(t.secrets.warning, { codeClassName: "font-mono text-xs" })}
                            </p>
                        </div>
                    </section>

                    {/* ── Database Setup ────────────────────────────────────────── */}
                    <section id="database" className="mb-14 scroll-mt-24">
                        <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.database.title}</h2>
                        <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{t.database.intro}</p>

                        <h3 className={`text-lg font-bold mb-3 ${TITLE_COLOR_TEXT}`}>{t.database.glance}</h3>
                        <div className="grid gap-3 sm:grid-cols-3 mb-8">
                            {(
                                Object.values(t.database.tables).map((table, index) => ({
                                    ...table,
                                    color: (["blue", "purple", "orange"] as const)[index],
                                })) satisfies { table: string; desc: string; color: BadgeProps["variant"] }[]
                            ).map((t) => (
                                <div key={t.table} className={`p-4 rounded-xl ${BASE_COLOR_BG} ${STANDARD_BORDER}`}>
                                    <Badge variant={t.color} size="xs">
                                        {t.table}
                                    </Badge>
                                    <p className={`text-xs mt-2 ${BASE_COLOR_TEXT} opacity-70`}>{t.desc}</p>
                                </div>
                            ))}
                        </div>

                        <StepCard number={1} title={t.database.steps.schema}>
                            <CodeBlock title="SQL*Plus / SQLcl">{`-- Connect as your app schema owner:
sqlplus APP_USER/APP_PW@//localhost:1521/XEPDB1

-- Run the schema (idempotent — safe to re-run):
@Backend/sql/01_schema.sql`}</CodeBlock>
                        </StepCard>

                        <StepCard number={2} title={t.database.steps.audit}>
                            <p className={`text-sm ${BASE_COLOR_TEXT} opacity-75`}>{t.database.seedAudit}</p>
                            <CodeBlock title="SQL*Plus / SQLcl">{`@Backend/sql/02_seed_demo.sql`}</CodeBlock>
                        </StepCard>

                        <StepCard number={3} title={t.database.steps.accounts}>
                            <p className={`text-sm ${BASE_COLOR_TEXT} opacity-75`}>
                                {rich(t.database.seedAccounts, { codeClassName: "font-mono text-xs" })}
                            </p>
                            <CodeBlock title="Terminal">{`cd Backend
bun run db:seed:template`}</CodeBlock>
                        </StepCard>
                    </section>

                    {/* ── Frontend Setup ────────────────────────────────────────── */}
                    <section id="frontend-setup" className="mb-14 scroll-mt-24">
                        <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.frontend.title}</h2>

                        <StepCard number={1} title={t.frontend.steps.install}>
                            <CodeBlock title="Terminal">{`cd Frontend
bun install
cp .env.example .env`}</CodeBlock>
                        </StepCard>

                        <StepCard number={2} title={t.frontend.steps.variables}>
                            <p className={`text-sm ${BASE_COLOR_TEXT} opacity-75`}>
                                {t.frontend.keyVariables} <code className="text-(--accent-foreground) bg-orange-400/10 px-1.5 py-0.5 rounded text-xs font-mono">Frontend/.env</code>:
                            </p>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="border-b border-grey-300/30 dark:border-grey-700/30">
                                            <th className={`py-2 pr-4 text-xs font-bold uppercase tracking-wider ${TITLE_COLOR_TEXT}`}>{t.frontend.variable}</th>
                                            <th className={`py-2 text-xs font-bold uppercase tracking-wider ${TITLE_COLOR_TEXT}`}>{t.frontend.setTo}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <EnvRow name="VITE_API_BASE_URL" purpose={t.frontend.envRows.api} />
                                        <EnvRow name="VITE_APP_NAME" purpose={t.frontend.envRows.name} />
                                        <EnvRow name="VITE_SESSION_TIMEOUT_MS" purpose={t.frontend.envRows.timeout} />
                                    </tbody>
                                </table>
                            </div>
                            <div className={`mt-4 p-4 rounded-xl border border-blue-400/30 bg-blue-400/5`}>
                                <p className={`text-sm ${BASE_COLOR_TEXT} opacity-75`}>
                                    {rich(t.frontend.tip, { codeClassName: "font-mono text-xs" })}
                                </p>
                            </div>
                        </StepCard>
                    </section>

                    {/* ── Running the App ───────────────────────────────────────── */}
                    <section id="running" className="mb-14 scroll-mt-24">
                        <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.running.title}</h2>
                        <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{t.running.intro}</p>

                        <CodeBlock title="Terminal 1 — Backend">{`cd Backend && bun run start
# HOST=0.0.0.0 → reachable at http://192.168.0.193:2108`}</CodeBlock>
                        <div className="h-4" />
                        <CodeBlock title="Terminal 2 — Frontend">{`cd Frontend && bun run dev
# Vite prints the Network URL → http://192.168.0.193:5173`}</CodeBlock>

                        <p className={`mt-6 text-sm ${BASE_COLOR_TEXT} opacity-75`}>
                            {rich(t.running.bodyBefore, { codeClassName: "font-mono text-xs" })}<em>{t.running.network}</em>{rich(t.running.bodyAfter, { codeClassName: "font-mono text-xs" })}
                        </p>
                    </section>

                    {/* ── Demo Accounts ─────────────────────────────────────────── */}
                    <section id="demo-accounts" className="mb-14 scroll-mt-24">
                        <h2 className={`text-2xl font-extrabold mb-6 ${TITLE_COLOR_TEXT}`}>{t.demoAccounts.title}</h2>
                        <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>
                            {t.demoAccounts.intro} <code className="font-mono text-xs">bun run db:seed:template</code>{t.demoAccounts.introEnd}
                        </p>

                        <div className="overflow-x-auto rounded-xl border border-grey-200/30 dark:border-grey-700/30">
                            <table className="w-full text-left">
                                <thead className="bg-grey-50 dark:bg-white/5">
                                    <tr>
                                        <th className={`px-4 py-3 text-xs font-bold uppercase tracking-wider ${TITLE_COLOR_TEXT}`}>{t.demoAccounts.headers.username}</th>
                                        <th className={`px-4 py-3 text-xs font-bold uppercase tracking-wider ${TITLE_COLOR_TEXT}`}>{t.demoAccounts.headers.password}</th>
                                        <th className={`px-4 py-3 text-xs font-bold uppercase tracking-wider ${TITLE_COLOR_TEXT}`}>{t.demoAccounts.headers.role}</th>
                                        <th className={`px-4 py-3 text-xs font-bold uppercase tracking-wider ${TITLE_COLOR_TEXT}`}>{t.demoAccounts.headers.access}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className="border-b border-grey-200/20 dark:border-grey-700/20">
                                        <td className="px-4 py-3">
                                            <code className="font-mono text-sm text-(--accent-foreground)">admin</code>
                                        </td>
                                        <td className="px-4 py-3">
                                            <code className="font-mono text-sm text-grey-300">Demo@123</code>
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge variant="purple" size="xs">
                                                SUPER_ADMIN
                                            </Badge>
                                        </td>
                                        <td className={`px-4 py-3 text-sm ${BASE_COLOR_TEXT} opacity-75`}>{t.demoAccounts.rows.admin}</td>
                                    </tr>
                                    <tr className="border-b border-grey-200/20 dark:border-grey-700/20">
                                        <td className="px-4 py-3">
                                            <code className="font-mono text-sm text-(--accent-foreground)">manager</code>
                                        </td>
                                        <td className="px-4 py-3">
                                            <code className="font-mono text-sm text-grey-300">Demo@123</code>
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge variant="blue" size="xs">
                                                ADMIN
                                            </Badge>
                                        </td>
                                        <td className={`px-4 py-3 text-sm ${BASE_COLOR_TEXT} opacity-75`}>{t.demoAccounts.rows.manager}</td>
                                    </tr>
                                    <tr>
                                        <td className="px-4 py-3">
                                            <code className="font-mono text-sm text-(--accent-foreground)">user</code>
                                        </td>
                                        <td className="px-4 py-3">
                                            <code className="font-mono text-sm text-grey-300">Demo@123</code>
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge variant="green" size="xs">
                                                USER
                                            </Badge>
                                        </td>
                                        <td className={`px-4 py-3 text-sm ${BASE_COLOR_TEXT} opacity-75`}>{t.demoAccounts.rows.user}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* ── Features to Explore ──────────────────────────────────── */}
                    <section id="features" className="mb-14 scroll-mt-24">
                        <h2 className={`text-2xl font-extrabold mb-6 ${TITLE_COLOR_TEXT}`}>{t.features.title}</h2>
                        <div className="grid gap-4 sm:grid-cols-2">
                            {[
                                {
                                    icon: faChartBar,
                                    ...t.features.items.observability,
                                    color: "text-purple-400",
                                    bg: "bg-purple-400/10 dark:bg-purple-400/15",
                                },
                                {
                                    icon: faUserShield,
                                    ...t.features.items.admin,
                                    color: "text-(--danger-foreground)",
                                    bg: "bg-danger-400/10 dark:bg-danger-400/15",
                                },
                                {
                                    icon: faArrowRight,
                                    ...t.features.items.history,
                                    color: "text-blue-400",
                                    bg: "bg-blue-400/10 dark:bg-blue-400/15",
                                },
                                {
                                    icon: faShieldHalved,
                                    ...t.features.items.security,
                                    color: "text-(--accent-icon)",
                                    bg: "bg-orange-400/10 dark:bg-orange-400/15",
                                },
                            ].map((f, i) => (
                                <div key={f.title} className={`p-5 rounded-2xl ${BASE_COLOR_BG} ${STANDARD_BORDER} ${TRANSITION_SPRING} ${HOVER_LIFT} ${ANIMATE_ENTER_UP} ${staggerDelay(i)}`}>
                                    <div className={`w-10 h-10 rounded-xl ${f.bg} flex items-center justify-center mb-3`}>
                                        <FontAwesomeIcon icon={f.icon} className={`${f.color}`} />
                                    </div>
                                    <h3 className={`font-bold text-sm ${TITLE_COLOR_TEXT}`}>{f.title}</h3>
                                    <p className={`text-xs mt-1.5 ${BASE_COLOR_TEXT} opacity-70 leading-relaxed`}>{f.desc}</p>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* ── Useful Commands ───────────────────────────────────────── */}
                    <section className="mb-14 scroll-mt-24">
                        <h2 className={`text-2xl font-extrabold mb-6 ${TITLE_COLOR_TEXT}`}>{t.commands.title}</h2>
                        <Tabs
                            variant="pill"
                            size="sm"
                            tabs={[
                                {
                                    id: "backend-cmds",
                                    label: t.commands.backend.title,
                                    content: (
                                        <div className="mt-4 overflow-x-auto">
                                            <table className="w-full text-left">
                                                <thead>
                                                    <tr className="border-b border-grey-300/30 dark:border-grey-700/30">
                                                        <th className={`py-2 pr-4 text-xs font-bold uppercase tracking-wider ${TITLE_COLOR_TEXT}`}>{t.commands.command}</th>
                                                        <th className={`py-2 text-xs font-bold uppercase tracking-wider ${TITLE_COLOR_TEXT}`}>{t.commands.whatItDoes}</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    <EnvRow name="bun run start" purpose={t.commands.backend.start} />
                                                    <EnvRow name="bun run test" purpose={t.commands.backend.test} />
                                                    <EnvRow name="bun run test:unit" purpose={t.commands.backend.unit} />
                                                    <EnvRow name="bun run db:seed:template" purpose={t.commands.backend.seed} />
                                                    <EnvRow name="bun run build" purpose={t.commands.backend.build} />
                                                </tbody>
                                            </table>
                                        </div>
                                    ),
                                },
                                {
                                    id: "frontend-cmds",
                                    label: t.commands.frontend.title,
                                    content: (
                                        <div className="mt-4 overflow-x-auto">
                                            <table className="w-full text-left">
                                                <thead>
                                                    <tr className="border-b border-grey-300/30 dark:border-grey-700/30">
                                                        <th className={`py-2 pr-4 text-xs font-bold uppercase tracking-wider ${TITLE_COLOR_TEXT}`}>{t.commands.command}</th>
                                                        <th className={`py-2 text-xs font-bold uppercase tracking-wider ${TITLE_COLOR_TEXT}`}>{t.commands.whatItDoes}</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    <EnvRow name="bun run dev" purpose={t.commands.frontend.dev} />
                                                    <EnvRow name="bun run build" purpose={t.commands.frontend.build} />
                                                    <EnvRow name="bun run lint" purpose={t.commands.frontend.lint} />
                                                    <EnvRow name="bun run preview" purpose={t.commands.frontend.preview} />
                                                </tbody>
                                            </table>
                                        </div>
                                    ),
                                },
                            ]}
                        />
                    </section>

                    {/* ── Troubleshooting ───────────────────────────────────────── */}
                    <section id="troubleshooting" className="mb-14 scroll-mt-24">
                        <h2 className={`text-2xl font-extrabold mb-6 ${TITLE_COLOR_TEXT}`}>{t.troubleshooting.title}</h2>
                        <div className="space-y-3">
                            {Object.values(t.troubleshooting.items).map((item) => <TroubleRow key={item.symptom} symptom={item.symptom} fix={item.fix} />)}
                        </div>
                    </section>

                    {/* ── Where to go next ──────────────────────────────────────── */}
                    <section className="mb-14 scroll-mt-24">
                        <h2 className={`text-2xl font-extrabold mb-6 ${TITLE_COLOR_TEXT}`}>{t.next.title}</h2>
                        <WhereToGoNext
                            items={[
                                t.next.items.database,
                                t.next.items.cors,
                                t.next.items.sql,
                                t.next.items.backend,
                                t.next.items.frontend,
                                t.next.items.orm,
                            ]}
                        />
                    </section>

                    {/* ── Footer ────────────────────────────────────────────────── */}
                    <footer className={`pt-8 border-t border-grey-200/30 dark:border-grey-700/30 text-center`}>
                        <p className={`text-sm ${BASE_COLOR_TEXT} opacity-50`}>{t.footer}</p>
                    </footer>
        </DocShell>
    );
}

export default GettingStartedPage;
