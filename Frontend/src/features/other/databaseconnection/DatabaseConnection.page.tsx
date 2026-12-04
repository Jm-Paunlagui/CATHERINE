/**
 * DatabaseConnection.page.tsx — Server Component. How CATHERINE connects to a database.
 *
 * Documents the pluggable data layer: the .env contract, the connection
 * registry in src/config/database.ts (buildSimpleConnectString /
 * buildTNSConnectString), what the Oracle adapter (src/config/adapters/oracle.ts)
 * does, and the two ways to query — with the built-in Mira ORM (`@paunlagui/mira`,
 * re-exported by src/config/db.ts; formerly the Oracle-Mongo-Wrapper) or with
 * pure SQL via withConnection().
 *
 * Accessible at /about/database-connection (public). Renders inside the app
 * shell with a right-hand "On this page" rail (shared DocShell).
 *
 * Every fact here is verified against the live backend source — no fabrication.
 */

import { FaCircleCheck, FaCode, FaDatabase, FaLayerGroup, FaPlug, FaRoute, FaServer, FaTriangleExclamation } from "react-icons/fa6";
import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import { ANIMATE_ENTER_UP, ANIMATE_FADE_IN_UP, ANIM_DELAY_0, BASE_COLOR_BG, BASE_COLOR_TEXT, GRADIENT_COLOR_TEXT, HOVER_LIFT, STANDARD_BORDER, TITLE_COLOR_TEXT, TRANSITION_SPRING, staggerDelay } from "@/assets/styles/pre-set-styles";
import { Callout } from "@/components/shared/DocsPage/Callout";
import { CodeBlock } from "@/components/shared/DocsPage/CodeBlock";
import { DefRow } from "@/components/shared/DocsPage/DefRow";
import { DocShell } from "@/components/shared/DocsPage/DocShell";
import { WhereToGoNext } from "@/components/shared/DocsPage/WhereToGoNext";
import { Badge } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { getDatabaseConnectionText } from "@/features/other/databaseconnection/i18n";
import { rich, fillSlots } from "@/i18n/rich";
import type { Locale } from "@/i18n/config";

// ── Architecture piece card ───────────────────────────────────────────────────
function PieceCard({ icon, file, desc, color }: { icon: IconType; file: string; desc: ReactNode; color: string }) {
    const Icon = icon;

    return (
        <div className={`p-5 rounded-2xl ${BASE_COLOR_BG} ${STANDARD_BORDER} ${TRANSITION_SPRING} ${HOVER_LIFT}`}>
            <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mb-3`}>
                <Icon aria-hidden="true" focusable="false" className="text-(--accent-icon)" />
            </div>
            <code className="text-xs font-mono text-(--accent-foreground)">{file}</code>
            <p className={`text-xs mt-1.5 ${BASE_COLOR_TEXT} opacity-70 leading-relaxed`}>{desc}</p>
        </div>
    );
}

// ── Main content ──────────────────────────────────────────────────────────────
export function DatabaseConnectionPage({ lang }: { lang: Locale }) {
    const t = getDatabaseConnectionText(lang);
    const sections = [
        { id: "overview", label: t.sections.overview },
        { id: "env-setup", label: t.sections.envSetup },
        { id: "database-js", label: t.sections.databaseJs },
        { id: "adapter", label: t.sections.adapter },
        { id: "querying", label: t.sections.querying },
        { id: "transactions", label: t.sections.transactions },
        { id: "orm-optional", label: t.sections.ormOptional },
        { id: "roadmap", label: t.sections.roadmap },
        { id: "next", label: t.sections.next },
    ];

    return (
        <DocShell sections={sections}>
            {/* ── Hero ──────────────────────────────────────────────────────────── */}
            <header id="overview" className={`mb-12 scroll-mt-24 ${ANIMATE_FADE_IN_UP} ${ANIM_DELAY_0}`}>
                <p className="text-xs font-bold uppercase tracking-widest text-(--accent-foreground) mb-2">{t.hero.kicker}</p>
                <h1 className={`text-4xl sm:text-5xl font-extrabold tracking-tight ${TITLE_COLOR_TEXT}`}>
                    {fillSlots(t.hero.title, { product: <span className={GRADIENT_COLOR_TEXT}>CATHERINE</span> })}
                </h1>
                <p className={`mt-4 text-lg leading-relaxed ${BASE_COLOR_TEXT} opacity-80 max-w-2xl`}>{rich(t.hero.summary, { codeClassName: "font-mono text-base" })}</p>
                <div className="flex flex-wrap gap-2 mt-5">
                    {t.hero.badges.map((badge, index) => {
                        const variants = ["cyan", "blue", "purple", "green", "orange"] as const;
                        return (
                            <Badge key={badge} variant={variants[index] ?? "cyan"} size="sm">
                                {badge}
                            </Badge>
                        );
                    })}
                </div>

                {/* The five pieces */}
                <div className="grid gap-4 sm:grid-cols-2 mt-8">
                    {Object.values(t.pieces).map((p, i) => {
                        const icons = [FaPlug, FaLayerGroup, FaServer, FaRoute];
                        const colors = ["bg-blue-400/10 dark:bg-blue-400/15", "bg-purple-400/10 dark:bg-purple-400/15", "bg-orange-400/10 dark:bg-orange-400/15", "bg-cyan-400/10 dark:bg-cyan-400/15"];
                        return (
                            <div key={p.file} className={`${ANIMATE_ENTER_UP} ${staggerDelay(i)}`}>
                                <PieceCard icon={icons[i] ?? FaPlug} color={colors[i] ?? colors[0] ?? ""} {...p} />
                            </div>
                        );
                    })}
                </div>
            </header>

            {/* ── Setting up .env ───────────────────────────────────────────────── */}
            <section id="env-setup" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.envSetup.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>
                    {rich(t.envSetup.introBeforeEnv, { codeClassName: "font-mono text-xs" })}
                    <code className="text-(--accent-foreground) bg-orange-400/10 px-1.5 py-0.5 rounded text-xs font-mono">{t.envSetup.backendEnv}</code>
                    {rich(t.envSetup.introAfterEnv, { codeClassName: "font-mono text-xs" })}
                </p>

                <CodeBlock title={t.envSetup.codeTitle}>{`# Engine — "oracle" is the only adapter wired today
DB_TYPE=oracle

# Shared host/port + the appDb service name
DB_HOST=localhost
DB_PORT=1521
DB_APP_SERVICE_NAME=XEPDB1

# appDb credentials (the one connection a fresh template needs)
APP_DB_USERNAME=your_schema_user
APP_DB_PASSWORD=your_schema_password

# Optional per-connection pool sizing (code default 5 / 20; 2 / 10 recommended)
APP_POOL_MIN=2
APP_POOL_MAX=10

# Required for Thick mode — unzipped Oracle Instant Client folder
ORACLE_INSTANT_CLIENT=C:\\oracle\\instantclient_23_8

# ── To add a SECOND connection, give it its own vars, e.g.: ──
# RPT_DB_USERNAME=reporting_user
# RPT_DB_PASSWORD=reporting_pass
# RPT_DB_HOST=localhost
# RPT_DB_PORT=1521
# RPT_DB_SERVICE_NAME=XEPDB1`}</CodeBlock>

                <Callout tone="blue" icon={FaCircleCheck} title={t.envSetup.demoTitle}>
                    {rich(t.envSetup.demo, { codeClassName: "font-mono text-xs" })}
                </Callout>
            </section>

            {/* ── Register in database.ts ───────────────────────────────────────── */}
            <section id="database-js" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.registry.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.registry.intro, { codeClassName: "font-mono text-xs" })}</p>

                <div className="overflow-x-auto mb-6">
                    <table className="w-full text-left">
                        <tbody>
                            <DefRow name={t.registry.simpleName} value={t.registry.simpleValue} />
                            <DefRow name={t.registry.tnsName} value={t.registry.tnsValue} />
                        </tbody>
                    </table>
                </div>

                <h3 className={`text-lg font-bold mb-3 ${TITLE_COLOR_TEXT}`}>{t.registry.shippedTitle}</h3>
                <CodeBlock title={t.registry.shippedCodeTitle} language="ts">{`const connections = {
  // appDb — the only connection a fresh template needs.
  appDb: {
    user: process.env.APP_DB_USERNAME,
    password: process.env.APP_DB_PASSWORD,
    connectString: buildTNSConnectString(
      process.env.DB_HOST,
      process.env.DB_PORT,
      process.env.DB_APP_SERVICE_NAME,
    ),
    poolMin: parseInt(process.env.APP_POOL_MIN ?? "", 10) || 5,
    poolMax: parseInt(process.env.APP_POOL_MAX ?? "", 10) || 20,
    // … plus queueMax, poolTimeout and callTimeout (see the file)
  },

  // appDbBulk — same credentials, separate pool for export / backup /
  // purge / restore, so long-hold work cannot starve interactive traffic.
  appDbBulk: { /* … */ },
};`}</CodeBlock>

                <h3 className={`text-lg font-bold mb-3 mt-8 ${TITLE_COLOR_TEXT}`}>{t.registry.secondTitle}</h3>
                <p className={`mb-4 text-sm ${BASE_COLOR_TEXT} opacity-75`}>{t.registry.secondIntro}</p>
                <CodeBlock title={t.registry.secondCodeTitle} language="ts">{`const connections = {
  appDb: { /* … as above … */ },
  appDbBulk: { /* … as above … */ },

  // Second connection — EZConnect via buildSimpleConnectString
  reportingDb: {
    user: process.env.RPT_DB_USERNAME,
    password: process.env.RPT_DB_PASSWORD,
    connectString: buildSimpleConnectString(
      process.env.RPT_DB_HOST,
      process.env.RPT_DB_PORT,
      process.env.RPT_DB_SERVICE_NAME,
    ),
    poolMax: 10, // optional — overrides the global default
  },
};`}</CodeBlock>
                <p className={`mt-4 text-sm ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.registry.useConnection, { codeClassName: "font-mono text-xs" })}</p>

                <Callout tone="warn" icon={FaTriangleExclamation} title={t.registry.oracleTitle}>
                    {rich(t.registry.oracleBefore, { codeClassName: "font-mono text-xs" })}
                    <a href="#roadmap" className="text-(--accent-foreground) underline underline-offset-2">
                        {t.registry.oracleLink}
                    </a>
                    {t.registry.oracleAfter}
                </Callout>
            </section>

            {/* ── The Oracle Adapter ────────────────────────────────────────────── */}
            <section id="adapter" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.adapter.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.adapter.intro, { codeClassName: "font-mono text-xs" })}</p>

                <ul className={`space-y-2 mb-6 text-sm ${BASE_COLOR_TEXT} opacity-85`}>
                    {Object.values(t.adapter.items).map(({ name, value }) => (
                        <li key={name} className="flex gap-2.5">
                            <FaCircleCheck aria-hidden="true" focusable="false" className="text-(--success-icon) mt-1 w-3.5 h-3.5 shrink-0" />
                            <span>
                                <strong className={TITLE_COLOR_TEXT}>{name}</strong> — {value}
                            </span>
                        </li>
                    ))}
                </ul>

                <h3 className={`text-lg font-bold mb-3 ${TITLE_COLOR_TEXT}`}>{t.adapter.publicApiTitle}</h3>
                <div className="overflow-x-auto mb-8">
                    <table className="w-full text-left">
                        <tbody>
                            {Object.values(t.adapter.apiRows).map((row) => (
                                <DefRow key={row.name} name={row.name} value={row.value} />
                            ))}
                        </tbody>
                    </table>
                </div>

                <h3 className={`text-lg font-bold mb-3 ${TITLE_COLOR_TEXT}`}>{t.adapter.poolTitle}</h3>
                <p className={`mb-4 text-sm ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.adapter.poolIntro, { codeClassName: "font-mono text-xs" })}</p>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <tbody>
                            {Object.values(t.adapter.poolRows).map((row) => (
                                <DefRow key={row.name} name={row.name} value={row.value} />
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* ── Two ways to query ─────────────────────────────────────────────── */}
            <section id="querying" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.querying.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.querying.intro, { codeClassName: "font-mono text-base" })}</p>

                <Tabs
                    variant="pill"
                    size="sm"
                    tabs={[
                        {
                            id: "with-orm",
                            label: t.querying.ormTab,
                            content: (
                                <div className="mt-4 space-y-3">
                                    <p className={`text-sm ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.querying.ormIntro, { codeClassName: "font-mono text-xs" })}</p>
                                    <CodeBlock title={t.querying.codeTitle} language="ts">{`import { createDb, OracleCollection } from "../config/db";

const db = createDb("appDb");
const users = new OracleCollection("T_USERS_DEV", db);

// Read — { USERNAME: "admin" } becomes a bound WHERE clause
const admin = await users.findOne({ USERNAME: "admin" });

// Write
await users.insertOne({ USERNAME: "demo", IS_ACTIVE: "Y" });
await users.updateOne({ ID: 5 }, { $set: { IS_ACTIVE: "N" } });`}</CodeBlock>
                                </div>
                            ),
                        },
                        {
                            id: "pure-sql",
                            label: t.querying.sqlTab,
                            content: (
                                <div className="mt-4 space-y-3">
                                    <p className={`text-sm ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.querying.sqlIntro, { codeClassName: "font-mono text-xs" })}</p>
                                    <CodeBlock title={t.querying.codeTitle} language="ts">{`import db from "../config";

const rows = await db.withConnection("appDb", async (conn) => {
  const result = await conn.execute(
    \`SELECT ID, USERNAME, EMAIL
       FROM T_USERS_DEV
      WHERE USERNAME = :username\`,
    { username: "admin" },                  // bind variables — safe from injection
    { outFormat: db.OUT_FORMAT_OBJECT },    // rows as { COLUMN: value } objects
  );
  return result.rows;        // [{ ID, USERNAME, EMAIL }]
});`}</CodeBlock>
                                </div>
                            ),
                        },
                    ]}
                />

                <Callout tone="danger" icon={FaTriangleExclamation} title={t.querying.bindTitle}>
                    {t.querying.bindText}
                </Callout>
            </section>

            {/* ── Transactions ──────────────────────────────────────────────────── */}
            <section id="transactions" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.transactions.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{t.transactions.intro}</p>

                <Tabs
                    variant="pill"
                    size="sm"
                    tabs={[
                        {
                            id: "tx-orm",
                            label: t.transactions.wrapperTab,
                            content: (
                                <div className="mt-4 space-y-3">
                                    <CodeBlock title={t.transactions.codeTitle} language="ts">{`import { createDb, Transaction } from "../config/db";
const db = createDb("appDb");

await new Transaction(db).withTransaction(async (session) => {
  const users = session.collection("T_USERS_DEV");
  await users.updateOne({ ID: 5 }, { $set: { IS_ACTIVE: "N" } });
  await session.savepoint("after_user");   // optional checkpoint
  // throw to roll back; return to commit — handled automatically
});`}</CodeBlock>
                                </div>
                            ),
                        },
                        {
                            id: "tx-sql",
                            label: t.transactions.sqlTab,
                            content: (
                                <div className="mt-4 space-y-3">
                                    <CodeBlock title={t.transactions.codeTitle} language="ts">{`import db from "../config";

await db.withTransaction("appDb", async (conn) => {
  await conn.execute(
    \`UPDATE T_USERS_DEV SET IS_ACTIVE = :active WHERE ID = :id\`,
    { active: "N", id: 5 },
    { autoCommit: false },   // let withTransaction commit / rollback
  );
});`}</CodeBlock>
                                </div>
                            ),
                        },
                    ]}
                />

                <Callout tone="warn" icon={FaTriangleExclamation} title={t.transactions.autoCommitTitle}>
                    {rich(t.transactions.autoCommitBefore, { codeClassName: "font-mono text-xs" })}
                    <code className="font-mono text-xs">{t.transactions.autoCommitCode}</code>
                    {t.transactions.autoCommitMiddle}
                    <code className="font-mono text-xs">{t.transactions.autoCommitExample}</code>
                    {t.transactions.autoCommitAfter}
                </Callout>
            </section>

            {/* ── Is the ORM required? ──────────────────────────────────────────── */}
            <section id="orm-optional" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.orm.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>
                    {t.orm.introBefore}
                    <em>{t.orm.same}</em>
                    {rich(t.orm.introAfter, { codeClassName: "font-mono text-xs" })}
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className={`p-5 rounded-2xl ${BASE_COLOR_BG} ${STANDARD_BORDER}`}>
                        <div className="w-10 h-10 rounded-xl bg-orange-400/10 dark:bg-orange-400/15 flex items-center justify-center mb-3">
                            <FaDatabase aria-hidden="true" focusable="false" className="text-(--accent-icon)" />
                        </div>
                        <h3 className={`font-bold text-sm ${TITLE_COLOR_TEXT}`}>{t.orm.wrapperTitle}</h3>
                        <p className={`text-xs mt-1.5 ${BASE_COLOR_TEXT} opacity-70 leading-relaxed`}>{t.orm.wrapperDesc}</p>
                    </div>
                    <div className={`p-5 rounded-2xl ${BASE_COLOR_BG} ${STANDARD_BORDER}`}>
                        <div className="w-10 h-10 rounded-xl bg-blue-400/10 dark:bg-blue-400/15 flex items-center justify-center mb-3">
                            <FaCode aria-hidden="true" focusable="false" className="text-(--accent-icon)" />
                        </div>
                        <h3 className={`font-bold text-sm ${TITLE_COLOR_TEXT}`}>{t.orm.sqlTitle}</h3>
                        <p className={`text-xs mt-1.5 ${BASE_COLOR_TEXT} opacity-70 leading-relaxed`}>{t.orm.sqlDesc}</p>
                    </div>
                </div>
            </section>

            {/* ── Other DB engines (roadmap) ────────────────────────────────────── */}
            <section id="roadmap" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{t.roadmap.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.roadmap.intro, { codeClassName: "font-mono text-xs" })}</p>
                <CodeBlock title={t.roadmap.codeTitle} language="ts">{`function _loadAdapter(engine: string) {
  switch (engine.toLowerCase()) {
    case "oracle":
      return require("./adapters/oracle") as typeof import("./adapters/oracle");
    // case "mysql": return require("./adapters/mysql"); // planned
    default:
      throw new Error(\`Unknown DB_TYPE "\${engine}". Supported: oracle.\`);
  }
}`}</CodeBlock>
                <p className={`mt-4 text-sm ${BASE_COLOR_TEXT} opacity-75`}>{rich(t.roadmap.nextIntro, { codeClassName: "font-mono text-xs" })}</p>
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

export default DatabaseConnectionPage;
