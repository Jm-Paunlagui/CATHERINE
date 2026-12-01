/**
 * MiraOrm.page.tsx — Server Component. Showcase for "Mira ORM", CATHERINE's built-in
 * MongoDB-style Oracle ORM (the oracle-mongo-wrapper).
 *
 * Covers capabilities, a code tour (CRUD → aggregation → transactions →
 * analytics → schema), ORM-vs-raw-SQL trade-offs, best practices, debugging,
 * and testing. Every snippet mirrors the verified library README and source
 * (src/utils/oracle-mongo-wrapper/**) — no fabricated APIs.
 *
 * Accessible at /about/mira-orm (public). Renders inside the app shell with a
 * right-hand "On this page" rail (shared DocShell).
 */

import { faBolt, faBug, faCode, faCubes, faDiagramProject, faGaugeHigh, faScaleBalanced, faShieldHalved, faSitemap, faTableCells, faTriangleExclamation, faVial } from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import type { ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { ANIMATE_ENTER_UP, ANIMATE_FADE_IN_UP, ANIM_DELAY_0, BASE_COLOR_BG, BASE_COLOR_TEXT, GRADIENT_COLOR_TEXT, HOVER_LIFT, STANDARD_BORDER, TITLE_COLOR_TEXT, TRANSITION_SPRING, staggerDelay } from "@/assets/styles/pre-set-styles";
import { Callout } from "@/components/shared/DocsPage/Callout";
import { CodeBlock } from "@/components/shared/DocsPage/CodeBlock";
import { DefRow } from "@/components/shared/DocsPage/DefRow";
import { DocShell } from "@/components/shared/DocsPage/DocShell";
import { WhereToGoNext } from "@/components/shared/DocsPage/WhereToGoNext";
import { Badge } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import type { Locale } from "@/i18n/config";
import { rich } from "@/i18n/rich";
import { getMiraOrmText } from "./i18n";

// ── Capability card ───────────────────────────────────────────────────────────
function CapabilityCard({ icon, title, children }: { icon: IconDefinition; title: string; children: ReactNode }) {
    return (
        <div className={`p-5 rounded-2xl ${BASE_COLOR_BG} ${STANDARD_BORDER} ${TRANSITION_SPRING} ${HOVER_LIFT}`}>
            <div className="w-10 h-10 rounded-xl bg-orange-400/10 dark:bg-orange-400/15 flex items-center justify-center mb-3">
                <FontAwesomeIcon icon={icon} className="text-(--accent-icon)" />
            </div>
            <h3 className={`font-bold text-sm ${TITLE_COLOR_TEXT}`}>{title}</h3>
            <p className={`text-xs mt-1.5 ${BASE_COLOR_TEXT} opacity-70 leading-relaxed`}>{children}</p>
        </div>
    );
}

// ── Pros / cons list ──────────────────────────────────────────────────────────
function ProsCons({ title, tone, points }: { title: string; tone: "pro" | "con"; points: string[] }) {
    const dot = tone === "pro" ? "text-success-400" : "text-warn-500 dark:text-warn-400";
    const icon = tone === "pro" ? faShieldHalved : faTriangleExclamation;
    return (
        <div className={`p-5 rounded-2xl ${BASE_COLOR_BG} ${STANDARD_BORDER}`}>
            <h4 className={`font-bold text-sm mb-3 ${TITLE_COLOR_TEXT}`}>{title}</h4>
            <ul className="space-y-2">
                {points.map((p) => (
                    <li key={p} className={`flex gap-2.5 text-xs ${BASE_COLOR_TEXT} opacity-85`}>
                        <FontAwesomeIcon icon={icon} className={`${dot} mt-0.5 w-3 h-3 shrink-0`} />
                        <span>{p}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

// ── Main content ──────────────────────────────────────────────────────────────
export function MiraOrmPage({ lang }: { lang: Locale }) {
    const text = getMiraOrmText(lang);
    const sections = [
        { id: "overview", label: text.sections.overview },
        { id: "why", label: text.sections.why },
        { id: "capabilities", label: text.sections.capabilities },
        { id: "crud", label: text.sections.crud },
        { id: "query", label: text.sections.query },
        { id: "aggregation", label: text.sections.aggregation },
        { id: "transactions", label: text.sections.transactions },
        { id: "advanced", label: text.sections.advanced },
        { id: "schema", label: text.sections.schema },
        { id: "orm-vs-sql", label: text.sections.ormVsSql },
        { id: "best-practices", label: text.sections.bestPractices },
        { id: "debugging", label: text.sections.debugging },
        { id: "testing", label: text.sections.testing },
        { id: "next", label: text.sections.next },
    ];

    return (
        <DocShell sections={sections}>
            {/* ── Hero ──────────────────────────────────────────────────────────── */}
            <header id="overview" className={`mb-12 scroll-mt-24 ${ANIMATE_FADE_IN_UP} ${ANIM_DELAY_0}`}>
                <p className="text-xs font-bold uppercase tracking-widest text-(--accent-foreground) mb-2">{text.hero.kicker}</p>
                <h1 className={`text-4xl sm:text-5xl font-extrabold tracking-tight ${TITLE_COLOR_TEXT}`}>
                    <span className={GRADIENT_COLOR_TEXT}>Mira</span> ORM
                </h1>
                <p className={`mt-4 text-lg leading-relaxed ${BASE_COLOR_TEXT} opacity-80 max-w-2xl`}>
                    {rich(text.hero.summary, { codeClassName: "font-mono text-base" })}
                </p>
                <div className="flex flex-wrap gap-2 mt-5 mb-5">
                    <Badge variant="orange" size="sm">
                        {text.hero.badges.mongo}
                    </Badge>
                    <Badge variant="green" size="sm">
                        {text.hero.badges.bind}
                    </Badge>
                    <Badge variant="blue" size="sm">
                        {text.hero.badges.cursors}
                    </Badge>
                    <Badge variant="purple" size="sm">
                        {text.hero.badges.pipeline}
                    </Badge>
                    <Badge variant="cyan" size="sm">
                        {text.hero.badges.transactions}
                    </Badge>
                    <Badge variant="grey" size="sm">
                        {text.hero.badges.license}
                    </Badge>
                </div>
                <CodeBlock title={text.hero.codeTitle} language="js">{`const { createDb, OracleCollection } = require("../utils/oracle-mongo-wrapper");
const db = createDb("appDb");
const users = new OracleCollection("T_USERS_DEV", db);
const admin = await users.findOne({ USERNAME: "admin" }); // → bound WHERE clause`}</CodeBlock>
            </header>

            {/* ── Why Mira ──────────────────────────────────────────────────────── */}
            <section id="why" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{text.why.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{text.why.intro}</p>
                <div className="grid gap-4 sm:grid-cols-2">
                    {[
                        { icon: faShieldHalved, ...text.why.cards.injection },
                        { icon: faBolt, ...text.why.cards.intent },
                        { icon: faCubes, ...text.why.cards.model },
                        { icon: faCode, ...text.why.cards.escape },
                    ].map((p, i) => (
                        <div key={p.title} className={`${ANIMATE_ENTER_UP} ${staggerDelay(i)}`}>
                            <CapabilityCard icon={p.icon} title={p.title}>
                                {p.body}
                            </CapabilityCard>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── Capabilities ──────────────────────────────────────────────────── */}
            <section id="capabilities" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{text.capabilities.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{rich(text.capabilities.intro, { codeClassName: "font-mono text-xs" })}</p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                        { icon: faCubes, ...text.capabilities.cards.crud },
                        { icon: faTableCells, ...text.capabilities.cards.operators },
                        { icon: faDiagramProject, ...text.capabilities.cards.aggregation },
                        { icon: faSitemap, ...text.capabilities.cards.joins },
                        { icon: faBolt, ...text.capabilities.cards.analytics },
                        { icon: faCode, ...text.capabilities.cards.schema },
                        { icon: faShieldHalved, ...text.capabilities.cards.transactions },
                        { icon: faGaugeHigh, ...text.capabilities.cards.performance },
                    ].map((c, i) => (
                        <div key={c.title} className={`${ANIMATE_ENTER_UP} ${staggerDelay(i)}`}>
                            <CapabilityCard icon={c.icon} title={c.title}>
                                {c.body}
                            </CapabilityCard>
                        </div>
                    ))}
                </div>
                <Callout tone="blue" icon={faCode} title={text.capabilities.calloutTitle}>
                    {rich(text.capabilities.callout, { codeClassName: "font-mono text-xs" })}
                </Callout>
            </section>

            {/* ── CRUD ──────────────────────────────────────────────────────────── */}
            <section id="crud" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{text.crud.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{text.crud.intro}</p>
                <CodeBlock title={text.crud.codeTitle} language="js">{`const users = new OracleCollection("T_USERS_DEV", db);

// Create
const { insertedId } = await users.insertOne({ USERNAME: "demo", IS_ACTIVE: "Y" });
await users.insertMany([{ USERNAME: "a" }, { USERNAME: "b" }]);

// Read
const one = await users.findOne({ USERNAME: "admin" });
const many = await users.find({ IS_ACTIVE: "Y" }).toArray();

// Update
await users.updateOne({ ID: 5 }, { $set: { IS_ACTIVE: "N" } });
await users.updateMany({ IS_ACTIVE: "N" }, { $set: { IS_ACTIVE: "Y" } });

// Delete + count
await users.deleteOne({ USERNAME: "demo" });
const total = await users.countDocuments({ IS_ACTIVE: "Y" });`}</CodeBlock>
                <Callout tone="warn" icon={faBolt} title={text.crud.lazyTitle}>
                    {rich(text.crud.lazyBody, { codeClassName: "font-mono text-xs" })}
                </Callout>
            </section>

            {/* ── Querying & Filters ────────────────────────────────────────────── */}
            <section id="query" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{text.query.title}</h2>
                <CodeBlock title={text.query.codeTitle} language="js">{`// Comparison + membership + range + pattern
await users.find({ AGE: { $gte: 18, $lte: 65 } }).toArray();
await users.find({ STATUS: { $in: ["active", "premium"] } }).toArray();
await users.find({ NAME: { $like: "J%" } }).toArray();

// Logical groups
await users.find({ $or: [{ CITY: "Manila" }, { CITY: "Cebu" }] }).toArray();

// Chain: filter → sort → paginate → project (page 2, 10/page)
const page = await users
  .find({ STATUS: "active" })
  .sort({ NAME: 1 })   // 1 = ASC, -1 = DESC
  .skip(10)
  .limit(10)
  .project({ NAME: 1, EMAIL: 1 })
  .toArray();`}</CodeBlock>
                <h3 className={`text-lg font-bold mb-3 mt-8 ${TITLE_COLOR_TEXT}`}>{text.query.terminalTitle}</h3>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <tbody>
                            <DefRow name=".toArray()" value={text.query.methods.toArray} />
                            <DefRow name=".next() / .hasNext()" value={text.query.methods.next} />
                            <DefRow name=".count()" value={text.query.methods.count} />
                            <DefRow name=".forEach(fn)" value={text.query.methods.forEach} />
                            <DefRow name=".explain()" value={text.query.methods.explain} />
                        </tbody>
                    </table>
                </div>
            </section>

            {/* ── Aggregation & Joins ───────────────────────────────────────────── */}
            <section id="aggregation" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{text.aggregation.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{text.aggregation.intro}</p>
                <CodeBlock title={text.aggregation.topSalesTitle} language="js">{`const report = await orders.aggregate([
  { $match: { status: "completed" } },
  { $group: { _id: "$region", total: { $sum: "$amount" } } },
  { $having: { total: { $gt: 10000 } } },  // filter AFTER grouping
  { $sort: { total: -1 } },
  { $limit: 5 },
]);`}</CodeBlock>
                <div className="h-3" />
                <CodeBlock title={text.aggregation.lookupTitle} language="js">{`await orders.aggregate([
  {
    $lookup: {
      from: "customers",
      localField: "customerId",
      foreignField: "id",
      as: "cust",
      joinType: "left",       // left | right | inner | full | self | natural
      select: ["name"],       // pull only what you need from the right table
    },
  },
  { $project: { orderId: 1, amount: 1, "cust.name": 1 } },
]);`}</CodeBlock>
                <Callout tone="warn" icon={faTriangleExclamation} title={text.aggregation.errorTitle}>
                    {rich(text.aggregation.errorBody, { codeClassName: "font-mono text-xs" })}
                </Callout>
            </section>

            {/* ── Transactions ──────────────────────────────────────────────────── */}
            <section id="transactions" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{text.transactions.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{text.transactions.intro}</p>
                <CodeBlock title={text.transactions.codeTitle} language="js">{`const { createDb, Transaction } = require("../utils/oracle-mongo-wrapper");
const db = createDb("appDb");

await new Transaction(db).withTransaction(async (session) => {
  const orders = session.collection("orders");
  const payments = session.collection("payments");

  await orders.insertOne({ item: "laptop", total: 50000 });
  await session.savepoint("after_order");

  try {
    await payments.insertOne({ amount: -999 }); // might fail
  } catch (err) {
    await session.rollbackTo("after_order");    // keep the order, drop the payment
  }
  // reach the end without throwing → COMMIT
});`}</CodeBlock>
            </section>

            {/* ── Advanced ──────────────────────────────────────────────────────── */}
            <section id="advanced" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{text.advanced.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{text.advanced.intro}</p>
                <Tabs
                    variant="pill"
                    size="sm"
                    tabs={[
                        {
                            id: "window",
                            label: text.advanced.tabs.window,
                            content: (
                                <div className="mt-4">
                                    <CodeBlock title={text.advanced.codeTitles.window} language="js">{`await orders.aggregate([
  {
    $addFields: {
      rank: { $window: { fn: "RANK", partitionBy: "region", orderBy: { amount: -1 } } },
      runningTotal: {
        $window: { fn: "SUM", field: "amount", partitionBy: "customerId", orderBy: { date: 1 } },
      },
    },
  },
]);`}</CodeBlock>
                                </div>
                            ),
                        },
                        {
                            id: "rcte",
                            label: text.advanced.tabs.rcte,
                            content: (
                                <div className="mt-4">
                                    <CodeBlock title={text.advanced.codeTitles.rcte} language="js">{`const { withRecursiveCTE } = require("../utils/oracle-mongo-wrapper");

const orgChart = await withRecursiveCTE(db, "org", {
  anchor: users.find({ managerId: null }),  // roots
  recursive: { collection: "users", joinOn: { managerId: "$org.id" } },
})
  .sort({ LVL: 1, name: 1 })  // LVL is added automatically (1 = root)
  .toArray();`}</CodeBlock>
                                </div>
                            ),
                        },
                        {
                            id: "pivot",
                            label: text.advanced.tabs.pivot,
                            content: (
                                <div className="mt-4">
                                    <CodeBlock title={text.advanced.codeTitles.pivot} language="js">{`const pivot = await sales.pivot({
  value: { $sum: "$amount" },
  pivotOn: "quarter",
  pivotValues: ["Q1", "Q2", "Q3", "Q4"],
  groupBy: "region",
});`}</CodeBlock>
                                </div>
                            ),
                        },
                        {
                            id: "sets",
                            label: text.advanced.tabs.sets,
                            content: (
                                <div className="mt-4">
                                    <CodeBlock title={text.advanced.codeTitles.sets} language="js">{`const allVip = await OracleCollection.union(
  users.find({ tier: "gold" }).project({ name: 1 }),
  users.find({ tier: "platinum" }).project({ name: 1 }),
); // both sides must return the same column count`}</CodeBlock>
                                </div>
                            ),
                        },
                    ]}
                />
            </section>

            {/* ── Schema & DCL ──────────────────────────────────────────────────── */}
            <section id="schema" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{text.schema.title}</h2>
                <CodeBlock title={text.schema.codeTitle} language="js">{`const { OracleSchema, OracleDCL } = require("../utils/oracle-mongo-wrapper");
const schema = new OracleSchema(db);

await schema.createTable("users", {
  id: { type: "NUMBER", primaryKey: true, autoIncrement: true },
  name: { type: "VARCHAR2(200)", notNull: true },
  status: { type: "VARCHAR2(20)", default: "'active'" },
});
await schema.alterTable("users", { addColumn: { phone: "VARCHAR2(20)" } });
await schema.createSequence("order_seq", { startWith: 1000, incrementBy: 1 });

const dcl = new OracleDCL(db);
await dcl.grant(["SELECT", "INSERT"], "users", "app_user");`}</CodeBlock>
            </section>

            {/* ── ORM vs Raw SQL ────────────────────────────────────────────────── */}
            <section id="orm-vs-sql" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>
                    <FontAwesomeIcon icon={faScaleBalanced} className="text-(--accent-icon) mr-2" />
                    {text.comparison.title}
                </h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{text.comparison.intro}</p>
                <div className="grid gap-4 sm:grid-cols-2">
                    <ProsCons
                        title={text.comparison.groups.miraPro.title}
                        tone="pro"
                        points={Object.values(text.comparison.groups.miraPro.points)}
                    />
                    <ProsCons
                        title={text.comparison.groups.miraCon.title}
                        tone="con"
                        points={Object.values(text.comparison.groups.miraCon.points)}
                    />
                    <ProsCons
                        title={text.comparison.groups.sqlPro.title}
                        tone="pro"
                        points={Object.values(text.comparison.groups.sqlPro.points)}
                    />
                    <ProsCons
                        title={text.comparison.groups.sqlCon.title}
                        tone="con"
                        points={Object.values(text.comparison.groups.sqlCon.points)}
                    />
                </div>
                <Callout tone="blue" icon={faScaleBalanced} title={text.comparison.ruleTitle}>
                    {rich(text.comparison.rule)}
                </Callout>
            </section>

            {/* ── Best practices ────────────────────────────────────────────────── */}
            <section id="best-practices" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-6 ${TITLE_COLOR_TEXT}`}>{text.bestPractices.title}</h2>
                <ul className={`space-y-2 text-sm ${BASE_COLOR_TEXT} opacity-85`}>
                    {Object.entries(text.bestPractices.items).map(([id, item]) => (
                        <li key={id} className="flex gap-2.5">
                            <FontAwesomeIcon icon={faShieldHalved} className="text-(--accent-icon) mt-1 w-3.5 h-3.5 shrink-0" />
                            <span>
                                <strong className={TITLE_COLOR_TEXT}>{item.title}</strong> — {item.body}
                            </span>
                        </li>
                    ))}
                </ul>
            </section>

            {/* ── Debugging ─────────────────────────────────────────────────────── */}
            <section id="debugging" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>
                    <FontAwesomeIcon icon={faBug} className="text-(--accent-icon) mr-2" />
                    {text.debugging.title}
                </h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{text.debugging.intro}</p>
                <CodeBlock title={text.debugging.codeTitle} language="js">{`// 1. The generated SQL string, without running it
const sql = await users
  .find({ status: "active", age: { $gte: 18 } })
  .sort({ name: 1 })
  .project({ name: 1, email: 1 })
  .explain();
// → SELECT "name","email" FROM "users" t0 WHERE "status" = :where_status_0 ...

// 2. Oracle's execution plan (full table scan vs index range scan)
const perf = createPerformance(db);
const plan = await perf.explainPlan(users.find({ status: "active" }));`}</CodeBlock>
                <div className="overflow-x-auto mt-6">
                    <table className="w-full text-left">
                        <tbody>
                            <DefRow name="ORA-00918" value={text.debugging.errors.ora00918} />
                            <DefRow name="ORA-00001" value={text.debugging.errors.ora00001} />
                            <DefRow name="ORA-01789" value={text.debugging.errors.ora01789} />
                        </tbody>
                    </table>
                </div>
            </section>

            {/* ── Testing ───────────────────────────────────────────────────────── */}
            <section id="testing" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>
                    <FontAwesomeIcon icon={faVial} className="text-(--accent-icon) mr-2" />
                    {text.testing.title}
                </h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>
                    {rich(text.testing.intro, { codeClassName: "font-mono text-xs" })}
                </p>
                <Tabs
                    variant="pill"
                    size="sm"
                    tabs={[
                        {
                            id: "unit",
                            label: text.testing.tabs.unit,
                            content: (
                                <div className="mt-4 space-y-3">
                                    <p className={`text-sm ${BASE_COLOR_TEXT} opacity-75`}>{rich(text.testing.unitIntro, { codeClassName: "font-mono text-xs" })}</p>
                                    <CodeBlock title={text.testing.unitCodeTitle} language="js">{`// describe / it / expect / vi are Vitest globals (globals: true).
it("findActive() filters by status", async () => {
  const collection = {
    find: vi.fn().mockReturnValue({ toArray: async () => [{ ID: 1 }] }),
  };
  const rows = await collection.find({ STATUS: "active" }).toArray();

  expect(collection.find).toHaveBeenCalledWith({ STATUS: "active" });
  expect(rows).toHaveLength(1);
});`}</CodeBlock>
                                </div>
                            ),
                        },
                        {
                            id: "integration",
                            label: text.testing.tabs.integration,
                            content: (
                                <div className="mt-4 space-y-3">
                                    <p className={`text-sm ${BASE_COLOR_TEXT} opacity-75`}>{text.testing.integrationIntro}</p>
                                    <CodeBlock title={text.testing.integrationCodeTitle} language="js">{`const { createDb, Transaction } = require("../../../src/utils/oracle-mongo-wrapper");

it("inserts and reads back a user", async () => {
  const db = createDb("appDb");
  await new Transaction(db).withTransaction(async (session) => {
    const users = session.collection("T_USERS_DEV");
    await users.insertOne({ USERNAME: "tmp_test", IS_ACTIVE: "Y" });
    const found = await users.findOne({ USERNAME: "tmp_test" });
    expect(found.IS_ACTIVE).toBe("Y");
    throw new Error("rollback");  // discard test data
  }).catch(() => {});
});`}</CodeBlock>
                                </div>
                            ),
                        },
                    ]}
                />
                <Callout tone="blue" icon={faVial} title={text.testing.calloutTitle}>
                    {rich(text.testing.callout, { codeClassName: "font-mono text-xs" })}
                </Callout>
            </section>

            {/* ── Where to go next ──────────────────────────────────────────────── */}
            <section id="next" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-6 ${TITLE_COLOR_TEXT}`}>{text.next.title}</h2>
                <WhereToGoNext
                    items={[
                        { label: text.next.items.database.label, to: "/about/database-connection", desc: text.next.items.database.desc },
                        { label: text.next.items.gettingStarted.label, to: "/about/getting-started", desc: text.next.items.gettingStarted.desc },
                        { code: "Backend/src/utils/oracle-mongo-wrapper/README.md", desc: text.next.items.readme.desc },
                        { code: "Backend/test/server/", desc: text.next.items.tests.desc },
                    ]}
                />
            </section>

            {/* ── Footer ────────────────────────────────────────────────────────── */}
            <footer className="pt-8 border-t border-grey-200/30 dark:border-grey-700/30 text-center">
                <p className={`text-sm ${BASE_COLOR_TEXT} opacity-50`}>{text.footer}</p>
            </footer>
        </DocShell>
    );
}

export default MiraOrmPage;
