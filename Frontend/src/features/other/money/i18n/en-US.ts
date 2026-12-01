/** Money reference-page copy, source locale. Code sample bodies remain in the page component. */
const text = {
    sections: {
        overview: "Overview",
        whyNotNumber: "Why not Number",
        currencyModel: "The currency model",
        moneyTable: "Defining a money table",
        signing: "Signing a money row",
        idempotency: "Idempotent money routes",
        streaming: "Streaming a balance",
        export: "Exporting money",
        accounting: "Accounting rules",
        next: "Where to Go Next",
    },
    hero: {
        kicker: "Reference",
        titleSuffix: " and Currency",
        summary:
            "CATHERINE ships a money **capability**, not a money feature. You get exact-decimal arithmetic, a currency registry, money-aware row signing, idempotent routes, live streaming, and money-safe export — but no Wallet and no Finance group. This page is the reference for building your own money domain on top, correctly, on day one.",
        badges: {
            decimals: "Exact decimals (BigInt)",
            iso: "ISO 4217",
            column: "No currency column",
            ledgers: "Append-only ledgers",
            idempotent: "Idempotent",
            license: "Apache 2.0",
        },
        calloutTitle: "These are booking rules, not style preferences",
        callout:
            "Every rule on this page has an **audit consequence** if broken. A rounding error is not a formatting nit — it is the accounting identity failing. Read this page before you add a single money column.",
    },
    why: {
        title: "Why Not `Number`",
        intro:
            "A JavaScript `Number` is an IEEE-754 double. It fails money in two distinct ways, both with real values:",
        cards: {
            fractions: {
                title: "Fractions don't represent",
                body:
                    "0.1 + 0.2 === 0.30000000000000004. Sum a column of these and the total drifts. Money.from(\"0.1\").add(Money.from(\"0.2\")).toStorage() === \"0.3000\" — exactly.",
            },
            scale: {
                title: "Scale overflows silently",
                body:
                    "Held as scaled integers, an amount past 9.0e11 at scale 4 crosses MAX_SAFE_INTEGER and rounds without error. A BigInt coefficient has no ceiling — the value survives intact.",
            },
        },
        codeTitle: "Money — a BigInt coefficient plus an integer scale",
        precisionTitle: "Nothing rounds — over-precision is rejected, not truncated",
        precisionBody:
            "`toStorage()` throws **400** on a value with more than four non-zero decimals rather than quietly truncating it into a `NUMBER(19,4)`. A silent truncation is a lost cent; a thrown error is a bug you find at the call site.",
    },
    currency: {
        title: "The Currency Model",
        intro:
            "The base currency is a **system fact**, held in config (`MONEY_BASE_CURRENCY`) — never a column on a transaction row. Only the three-letter ISO 4217 code is ever persisted; symbols are presentation, resolved from the registry.",
        codeTitle: "The registry — code, display scale, symbol, locale",
        definitions: {
            storageScale: {
                name: "Storage scale",
                value:
                    "Always 4 (NUMBER(19,4)), for every currency — so two money columns are always summable without knowing a per-currency scale.",
            },
            displayScale: {
                name: "Display scale",
                value: "0–3, per currency. Presentation only — it formats, never rounds the stored value.",
            },
            persisted: {
                name: "Persisted",
                value:
                    "The 3-letter code only, and only where a code is genuinely needed (e.g. a rate row). Never a symbol.",
            },
        },
        invariantTitle: "The invariant a copier must not break",
        invariant:
            "A non-base amount never reaches a money column raw. Conversion happens at the **read boundary** using the rate effective on the row's own date — so inserting a newer rate never changes a past figure.",
    },
    table: {
        title: "Defining a Money Table",
        intro:
            "Two column classes, never one. A posted amount and a rate are different value types with different scales — do not mix them.",
        ddlTitle: "Column contract (reference DDL — the template ships none)",
        bindTitle: "Bind the fixed-scale STRING — never a double",
        calloutTitle: "Full reference DDL is in the schema README",
        callout:
            "`Backend/sql/README.md` carries commented DDL for `T_FX_RATE_DEV`, the base-currency epoch table, and a single-entry ledger — copy them when you build a money domain, not before.",
    },
    signing: {
        title: "Signing a Money Row",
        intro:
            "An HMAC only verifies when signer and verifier build a **byte-identical** field object. Money must be canonicalised first, or four spellings of one amount produce four digests.",
        spellingsTitle: "Four spellings, four digests — the failure to avoid",
        projectionTitle: "One projection, money-canonicalised, shared by signer and verifier",
        calloutTitle: "One builder, never four",
        callout:
            "One earlier project's projection drifted into four copies — two used `parseFloat`, two used `Number()` — so a corrected row read TAMPERED forever. There must be exactly one projection function. Row hashes are defence in depth; **append-only** is the primary control.",
    },
    idempotency: {
        title: "Making a Money Route Idempotent",
        intro:
            "A duplicated money-moving request is not recoverable after the fact. The client sends an `Idempotency-Key`; a replay returns the stored outcome instead of posting twice.",
        codeTitle: "Mount after RateLimiter, before the handler",
        definitions: {
            methods: {
                name: "Guarded methods",
                value: "POST, PUT, PATCH. GET/DELETE pass through untouched.",
            },
            bodyHash: {
                name: "Body hash",
                value:
                    "SHA-256 of a stable, sorted-key JSON — a reordered body is the SAME request, not a conflict.",
            },
            caller: {
                name: "Caller scope",
                value:
                    "user id → ip → 'anonymous'. One caller's key never replays another's response (CWE-639).",
            },
            storage: {
                name: "Storage",
                value:
                    "A dedicated cache-registry store with its own TTL. Only 2xx outcomes are stored.",
            },
        },
    },
    streaming: {
        title: "Streaming a Balance",
        intro:
            "`ScopedSsePoller` shares one poll across every client watching a scope; `useLiveStream` owns the connection lifecycle on the client.",
        codeTitle: "Server + client",
        calloutTitle: "The load-bearing ordering rule",
        callout:
            "Purge the cache **before** broadcasting the `update` event. A client that refetches on the event must never be served the stale rows it was told changed.",
    },
    export: {
        title: "Exporting Money",
        intro:
            "An exported figure with no stated conversion basis is not auditable. Every workbook carries the currency and the basis; every money cell uses the registry-derived format.",
        codeTitle: "Registry-driven format + a mandatory basis header",
        calloutTitle: "Two silent defects this closes",
        callout:
            "A hardcoded `\"#,##0.00\"` truncates a 3-decimal currency; `moneyFmtFor` reads the display scale from the registry. And `toExcelDate` pre-shifts by the value's own timezone offset, fixing the UTC-vs-local drift that wrote `06:01 AM` as the previous day's `10:01 PM`.",
    },
    accounting: {
        title: "Accounting Rules",
        intro:
            "Representation settles how money is stored; these settle how it is allowed to behave. Each is a rule with an audit consequence.",
        cards: {
            postedDerived: {
                title: "Posted vs derived",
                body:
                    "allocate() is posted — parts sum to the total EXACTLY, largest-remainder, deterministic tie-break on a stable ID. divide() is derived — precision required, remainder returned as evidence.",
            },
            allocation: {
                title: "allocate() always balances",
                body:
                    "Split ₱100 three ways and get 33.3334 / 33.3333 / 33.3333 — never 33/33/33, never a refusal. A rounding-difference account is the wrong instrument for apportionment.",
            },
            ledger: {
                title: "Ledgers are append-only",
                body:
                    "A posted row is never UPDATEd. Correct with a reversing entry (equal-and-opposite) plus the right one, both visible. Row hashes are defence in depth.",
            },
            entry: {
                title: "Single-entry is a stated limit",
                body:
                    "The demo ledger records DIRECTION + AMOUNT: a correct balance, but no trial balance and no missing-counter-posting detection. Double-entry would add paired zero-sum postings.",
            },
            rates: {
                title: "Rates are append-only too",
                body:
                    "A rate is never edited; a correction closes the window and opens a new one. Converting a historical row reproduces the same figure forever (rule 4).",
            },
            base: {
                title: "Base currency is an epoch",
                body:
                    "Under IAS 21 a base change is prospective — never restated. The base is a time-keyed epoch; a row uses the base in force at its own CREATED_AT. bootGuard refuses an in-place change.",
            },
            duties: {
                title: "Segregation of duties",
                body:
                    "A money-moving route supports maker/checker via requireAccess(predicate): the initiator cannot also be the checker.",
            },
            close: {
                title: "Period close & cut-off",
                body:
                    "Once a period closes, no posting lands inside it. Retro-posting into a closed period is the most common money defect and is invisible until reconciliation.",
            },
            retention: {
                title: "Retention",
                body:
                    "Money records: BIR RR 17-2013 = 10 years, SOX = 7 years. Set retention deliberately; do not inherit a default.",
            },
        },
        calloutTitle: "Exact arithmetic is close to free",
        callout:
            "BigInt is native, no dependency, and the money path is not hot — there is no tradeoff to weigh. The one decision that carries cost is the driver's `fetchTypeHandler`: selecting on `scale > 0` keeps its blast radius at zero until a money column exists.",
    },
    next: {
        title: "Where to Go Next",
        items: {
            mira: {
                label: "Mira ORM",
                desc: "The query layer — transactions, bind-safe writes, and $lookup joins for a money domain.",
            },
            database: {
                label: "Database Connection",
                desc: "Pools and the connection registry the money path runs on.",
            },
            backend: {
                code: "Backend/CLAUDE.md → Money",
                desc: "The enforced backend contract: value type, column classes, transaction discipline, accounting rules.",
            },
            schema: {
                code: "Backend/sql/README.md",
                desc: "Commented reference DDL for the rate table, base-currency epochs, and a single-entry ledger.",
            },
        },
    },
    footer: "Money capability · exact-decimal, ISO 4217 © 2026 John Moises Paunlagui (Apache 2.0)",
};

export type MoneyText = typeof text;
export default text;
