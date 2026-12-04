/**
 * Money.page.tsx — Server Component. Reference documentation for CATHERINE's money capability.
 *
 * The template ships a money CAPABILITY, not a money feature: exact-decimal
 * arithmetic (`Money`), an ISO 4217 registry, money-aware row signing,
 * idempotent money routes, live balance streaming, and money-safe export — but
 * no Wallet, no Transactions route, and no Finance nav group. This page is the
 * worked reference a copier reads before building a money domain on top.
 *
 * Every rule here is a BOOKING rule with an audit consequence, not an
 * engineering preference. Snippets mirror the verified library source
 * (Backend/src/utils/money.ts, constants/currencies.ts, utils/integrity/signedFields.ts,
 * middleware/security/IdempotencyMiddleware.ts, utils/sse/ScopedSsePoller.ts,
 * utils/excelFormat.ts) — no fabricated APIs.
 *
 * Accessible at /about/money. Renders inside the app shell with a right-hand
 * "On this page" rail (shared DocShell).
 */

import { FaArrowRightArrowLeft, FaBan, FaBolt, FaCalculator, FaCoins, FaDatabase, FaFileExcel, FaKey, FaScaleBalanced, FaShieldHalved, FaSignature, FaTableCells, FaTowerBroadcast, FaTriangleExclamation } from "react-icons/fa6";
import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import { ANIMATE_ENTER_UP, ANIMATE_FADE_IN_UP, ANIM_DELAY_0, BASE_COLOR_BG, BASE_COLOR_TEXT, GRADIENT_COLOR_TEXT, HOVER_LIFT, STANDARD_BORDER, TITLE_COLOR_TEXT, TRANSITION_SPRING, staggerDelay } from "@/assets/styles/pre-set-styles";
import { Callout } from "@/components/shared/DocsPage/Callout";
import { CodeBlock } from "@/components/shared/DocsPage/CodeBlock";
import { DefRow } from "@/components/shared/DocsPage/DefRow";
import { DocShell } from "@/components/shared/DocsPage/DocShell";
import { WhereToGoNext } from "@/components/shared/DocsPage/WhereToGoNext";
import { Badge } from "@/components/ui/Badge";
import { getMoneyText, type MoneyText } from "./i18n";
import { rich, fillSlots } from "@/i18n/rich";
import type { Locale } from "@/i18n/config";

// ── Section registry — drives the "On this page" rail + scroll spy ────────────
const sections = (text: MoneyText) => [
    { id: "overview", label: text.sections.overview },
    { id: "why-not-number", label: text.sections.whyNotNumber },
    { id: "currency-model", label: text.sections.currencyModel },
    { id: "money-table", label: text.sections.moneyTable },
    { id: "signing", label: text.sections.signing },
    { id: "idempotency", label: text.sections.idempotency },
    { id: "streaming", label: text.sections.streaming },
    { id: "export", label: text.sections.export },
    { id: "accounting", label: text.sections.accounting },
    { id: "next", label: text.sections.next },
];

// ── Capability card ───────────────────────────────────────────────────────────
function CapabilityCard({ icon, title, children }: { icon: IconType; title: string; children: ReactNode }) {
    const Icon = icon;

    return (
        <div className={`p-5 rounded-2xl ${BASE_COLOR_BG} ${STANDARD_BORDER} ${TRANSITION_SPRING} ${HOVER_LIFT}`}>
            <div className="w-10 h-10 rounded-xl bg-orange-400/10 dark:bg-orange-400/15 flex items-center justify-center mb-3">
                <Icon aria-hidden="true" focusable="false" className="text-(--accent-icon)" />
            </div>
            <h3 className={`font-bold text-sm ${TITLE_COLOR_TEXT}`}>{title}</h3>
            <p className={`text-xs mt-1.5 ${BASE_COLOR_TEXT} opacity-70 leading-relaxed`}>{children}</p>
        </div>
    );
}

// ── Main content ──────────────────────────────────────────────────────────────
export function MoneyPage({ lang }: { lang: Locale }) {
    const text = getMoneyText(lang);
    return (
        <DocShell sections={sections(text)}>
            {/* ── Hero ──────────────────────────────────────────────────────────── */}
            <header id="overview" className={`mb-12 scroll-mt-24 ${ANIMATE_FADE_IN_UP} ${ANIM_DELAY_0}`}>
                <p className="text-xs font-bold uppercase tracking-widest text-(--accent-foreground) mb-2">{text.hero.kicker}</p>
                <h1 className={`text-4xl sm:text-5xl font-extrabold tracking-tight ${TITLE_COLOR_TEXT}`}>
                    {fillSlots(text.hero.title, { highlight: <span className={GRADIENT_COLOR_TEXT}>{text.hero.titleHighlight}</span> })}
                </h1>
                <p className={`mt-4 text-lg leading-relaxed ${BASE_COLOR_TEXT} opacity-80 max-w-2xl`}>{rich(text.hero.summary)}</p>
                <div className="flex flex-wrap gap-2 mt-5 mb-5">
                    <Badge variant="orange" size="sm">
                        {text.hero.badges.decimals}
                    </Badge>
                    <Badge variant="green" size="sm">
                        {text.hero.badges.iso}
                    </Badge>
                    <Badge variant="blue" size="sm">
                        {text.hero.badges.column}
                    </Badge>
                    <Badge variant="purple" size="sm">
                        {text.hero.badges.ledgers}
                    </Badge>
                    <Badge variant="cyan" size="sm">
                        {text.hero.badges.idempotent}
                    </Badge>
                    <Badge variant="grey" size="sm">
                        {text.hero.badges.license}
                    </Badge>
                </div>
                <Callout tone="danger" icon={FaScaleBalanced} title={text.hero.calloutTitle}>
                    {rich(text.hero.callout)}
                </Callout>
            </header>

            {/* ── Why not Number ────────────────────────────────────────────────── */}
            <section id="why-not-number" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{rich(text.why.title, { codeClassName: "font-mono" })}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{rich(text.why.intro, { codeClassName: "font-mono text-xs" })}</p>
                <div className="grid gap-4 sm:grid-cols-2 mb-6">
                    {[
                        { icon: FaBan, ...text.why.cards.fractions },
                        { icon: FaTriangleExclamation, ...text.why.cards.scale },
                    ].map((p, i) => (
                        <div key={p.title} className={`${ANIMATE_ENTER_UP} ${staggerDelay(i)}`}>
                            <CapabilityCard icon={p.icon} title={p.title}>
                                {rich(p.body)}
                            </CapabilityCard>
                        </div>
                    ))}
                </div>
                <CodeBlock title={text.why.codeTitle} language="ts">{`import { Money } from "../utils/money";

// Construct from a STRING (canonical) or a BigInt — never a JS number.
Money.from("0.1").add(Money.from("0.2")).toStorage();  // "0.3000"  (exact)
Money.from(0.1);                                        // throws — a number is
                                                       // already rounded to a double

// Serialises as a STRING everywhere, never a number.
JSON.stringify({ amount: Money.from("1500.5") });      // {"amount":"1500.5000"}`}</CodeBlock>
                <Callout tone="warn" icon={FaBan} title={text.why.precisionTitle}>
                    {rich(text.why.precisionBody, { codeClassName: "font-mono text-xs" })}
                </Callout>
            </section>

            {/* ── The currency model ────────────────────────────────────────────── */}
            <section id="currency-model" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{text.currency.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{rich(text.currency.intro, { codeClassName: "font-mono text-xs" })}</p>
                <CodeBlock title={text.currency.codeTitle} language="ts">{`import { getCurrency, getDisplayScale } from "../constants/currencies";

getDisplayScale("JPY");  // 0  — no minor unit
getDisplayScale("USD");  // 2
getDisplayScale("KWD");  // 3  — still STORED at scale 4

// Frontend: format at the currency's own display scale.
import { formatMoney } from "@/components/shared/money";
formatMoney("1500.5000", "PHP");  // "₱1,500.50"
formatMoney("1500",      "JPY");  // "¥1,500"
formatMoney("1.2345",    "KWD");  // "KD 1.234"`}</CodeBlock>
                <div className="overflow-x-auto mt-6">
                    <table className="w-full text-left">
                        <tbody>
                            <DefRow name={text.currency.definitions.storageScale.name} value={text.currency.definitions.storageScale.value} />
                            <DefRow name={text.currency.definitions.displayScale.name} value={text.currency.definitions.displayScale.value} />
                            <DefRow name={text.currency.definitions.persisted.name} value={text.currency.definitions.persisted.value} />
                        </tbody>
                    </table>
                </div>
                <Callout tone="danger" icon={FaShieldHalved} title={text.currency.invariantTitle}>
                    {rich(text.currency.invariant)}
                </Callout>
            </section>

            {/* ── Defining a money table ─────────────────────────────────────────── */}
            <section id="money-table" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{text.table.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{text.table.intro}</p>
                <CodeBlock title={text.table.ddlTitle} language="sql">{`-- Posted amount: exact, scale 4, non-negative guard.
BALANCE       NUMBER(19,4) DEFAULT 0 NOT NULL CHECK (BALANCE >= 0),
AMOUNT        NUMBER(19,4)           NOT NULL,
DIRECTION     VARCHAR2(6)            NOT NULL CHECK (DIRECTION IN ('CREDIT','DEBIT')),

-- Rate / unit price: higher precision, NEVER a posting (§3.7.3).
RATE          NUMBER(19,8)           NOT NULL,
CURRENCY_CODE VARCHAR2(3)            NOT NULL,  -- ISO 4217, rate rows only`}</CodeBlock>
                <div className="h-3" />
                <CodeBlock title={text.table.bindTitle} language="js">{`// toStorage() gives the canonical fixed-scale-4 string.
const amount = Money.from("1500.5").toStorage();  // "1500.5000"

// Bind through parseUpdate — the value never round-trips through a JS number.
await ledger.insertOne({ DIRECTION: "CREDIT", AMOUNT: amount });

// A fetchTypeHandler reads any NUMBER with scale > 0 back as a STRING, so the
// read side is exact too. Scale-0 columns (IDs, counts) stay numbers.`}</CodeBlock>
                <Callout tone="blue" icon={FaDatabase} title={text.table.calloutTitle}>
                    {rich(text.table.callout, { codeClassName: "font-mono text-xs" })}
                </Callout>
            </section>

            {/* ── Signing a money row ────────────────────────────────────────────── */}
            <section id="signing" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{text.signing.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{rich(text.signing.intro)}</p>
                <CodeBlock title={text.signing.spellingsTitle} language="js">{`// Raw interpolation in CryptoVault.buildPayload:  \`\${k}=\${fields[k]}\`
1500        ->  "1500"
1500.00     ->  "1500"        // JS drops trailing zeros on a Number
"1500.5000" ->  "1500.5000"
1500.5      ->  "1500.5"
// A row signed at write time from a string and verified at read time from an
// Oracle NUMBER (a JS number) can NEVER match — legitimate rows read TAMPERED.`}</CodeBlock>
                <div className="h-3" />
                <CodeBlock title={text.signing.projectionTitle} language="ts">{`import { makeSignedFields } from "../utils/integrity/signedFields";

const ledgerSig = makeSignedFields({
  domain: "T_LEDGER_DEV",
  fields: ["DIRECTION", "AMOUNT", "MEMO"],
  moneyFields: ["AMOUNT"],   // run through Money.toStorage() before signing
});

const sig = await ledgerSig.sign(row);      // canonical, deterministic
const ok  = await ledgerSig.verify(row, sig);`}</CodeBlock>
                <Callout tone="warn" icon={FaSignature} title={text.signing.calloutTitle}>
                    {rich(text.signing.callout, { codeClassName: "font-mono text-xs" })}
                </Callout>
            </section>

            {/* ── Idempotent money routes ────────────────────────────────────────── */}
            <section id="idempotency" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{text.idempotency.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{rich(text.idempotency.intro, { codeClassName: "font-mono text-xs" })}</p>
                <CodeBlock title={text.idempotency.codeTitle} language="ts">{`import { IdempotencyMiddleware } from "../middleware/security/IdempotencyMiddleware";
const idem = new IdempotencyMiddleware({ ttl: 86400 });  // 24h

router.post("/ledger", idem.handle, ledgerController.post);

// Key + route + caller + body-hash -> stored outcome (2xx only).
//   same key, same body  -> replay the stored response (header Idempotent-Replay: true)
//   same key, diff body  -> 409 Conflict
//   missing key          -> 400 (required by default)`}</CodeBlock>
                <div className="overflow-x-auto mt-6">
                    <table className="w-full text-left">
                        <tbody>
                            <DefRow name={text.idempotency.definitions.methods.name} value={text.idempotency.definitions.methods.value} />
                            <DefRow name={text.idempotency.definitions.bodyHash.name} value={text.idempotency.definitions.bodyHash.value} />
                            <DefRow name={text.idempotency.definitions.caller.name} value={text.idempotency.definitions.caller.value} />
                            <DefRow name={text.idempotency.definitions.storage.name} value={text.idempotency.definitions.storage.value} />
                        </tbody>
                    </table>
                </div>
            </section>

            {/* ── Streaming a balance ────────────────────────────────────────────── */}
            <section id="streaming" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{text.streaming.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{rich(text.streaming.intro, { codeClassName: "font-mono text-xs" })}</p>
                <CodeBlock title={text.streaming.codeTitle} language="ts">{`// Server — one readCursor() per scope per tick, fanned out to all subscribers.
import ScopedSsePoller from "../utils/sse/ScopedSsePoller";
const poller = new ScopedSsePoller({
  name: "ledger-balance",
  pollIntervalMs: 5000,
  readCursor: (scope) => readBalanceCursor(scope.meta),  // composite signature
  onChange: (scope) => purgeBalanceCache(scope.meta),    // runs BEFORE "update"
});
const close = poller.open(res, { key: \`ledger:\${accountId}\`, meta: { accountId } });
req.on("close", close);

// Client — connect, refetch on "update", tear down cleanly on unmount.
const { isLive } = useLiveStream({
  url: \`/api/v1/ledger/\${accountId}/stream\`,
  onUpdate: () => refetch(),
});`}</CodeBlock>
                <Callout tone="danger" icon={FaTowerBroadcast} title={text.streaming.calloutTitle}>
                    {rich(text.streaming.callout, { codeClassName: "font-mono text-xs" })}
                </Callout>
            </section>

            {/* ── Exporting money ────────────────────────────────────────────────── */}
            <section id="export" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{text.export.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{text.export.intro}</p>
                <CodeBlock title={text.export.codeTitle} language="ts">{`import { moneyFmtFor, exportCurrencyBasis } from "../utils/excelFormat";

sheet.getColumn("amount").numFmt = moneyFmtFor("USD");  // negatives in red
sheet.addRow([exportCurrencyBasis({
  currencyCode: "USD",
  baseCurrency: "PHP",
  asOf: row.CREATED_AT,   // rate as of the row's own date
})]);`}</CodeBlock>
                <Callout tone="warn" icon={FaFileExcel} title={text.export.calloutTitle}>
                    {rich(text.export.callout, { codeClassName: "font-mono text-xs" })}
                </Callout>
            </section>

            {/* ── Accounting rules ───────────────────────────────────────────────── */}
            <section id="accounting" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-2 ${TITLE_COLOR_TEXT}`}>{text.accounting.title}</h2>
                <p className={`mb-6 ${BASE_COLOR_TEXT} opacity-75`}>{text.accounting.intro}</p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                        { icon: FaScaleBalanced, ...text.accounting.cards.postedDerived },
                        { icon: FaCalculator, ...text.accounting.cards.allocation },
                        { icon: FaKey, ...text.accounting.cards.ledger },
                        { icon: FaTableCells, ...text.accounting.cards.entry },
                        { icon: FaArrowRightArrowLeft, ...text.accounting.cards.rates },
                        { icon: FaCoins, ...text.accounting.cards.base },
                        { icon: FaShieldHalved, ...text.accounting.cards.duties },
                        { icon: FaBolt, ...text.accounting.cards.close },
                        { icon: FaDatabase, ...text.accounting.cards.retention },
                    ].map((c, i) => (
                        <div key={c.title} className={`${ANIMATE_ENTER_UP} ${staggerDelay(i)}`}>
                            <CapabilityCard icon={c.icon} title={c.title}>
                                {rich(c.body)}
                            </CapabilityCard>
                        </div>
                    ))}
                </div>
                <Callout tone="success" icon={FaScaleBalanced} title={text.accounting.calloutTitle}>
                    {rich(text.accounting.callout, { codeClassName: "font-mono text-xs" })}
                </Callout>
            </section>

            {/* ── Where to go next ──────────────────────────────────────────────── */}
            <section id="next" className="mb-14 scroll-mt-24">
                <h2 className={`text-2xl font-extrabold mb-6 ${TITLE_COLOR_TEXT}`}>{text.next.title}</h2>
                <WhereToGoNext
                    items={[
                        { label: text.next.items.mira.label, to: "/about/mira-orm", desc: text.next.items.mira.desc },
                        { label: text.next.items.database.label, to: "/about/database-connection", desc: text.next.items.database.desc },
                        { code: text.next.items.backend.code, desc: text.next.items.backend.desc },
                        { code: text.next.items.schema.code, desc: text.next.items.schema.desc },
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

export default MoneyPage;
