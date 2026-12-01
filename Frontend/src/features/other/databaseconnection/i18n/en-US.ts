import type { AppPath } from "@/lib/navigation/types";

/** Database Connection page copy. Code sample bodies remain in the page component. */
const text = {
    sections: {
        overview: "Overview",
        envSetup: "Setting Up .env",
        databaseJs: "Register in database.js",
        adapter: "The Oracle Adapter",
        querying: "Two Ways to Query",
        transactions: "Transactions",
        ormOptional: "Is the ORM Required?",
        roadmap: "Other DB Engines",
        next: "Where to Go Next",
    },
    hero: {
        kicker: "Database Connection",
        titleLead: "Connect",
        titleSuffix: "to your database",
        summary:
            "The backend has a small, pluggable data layer: a **connection registry**, a lazy **pool-managing adapter**, and an optional **MongoDB-style ORM** (the Oracle-Mongo-Wrapper). The example ships **one** connection — but you can register as many as you need.",
        badges: ["OracleDB", "node-oracledb (Thick)", "Connection Pooling", "Bind-variable safe", "Optional ORM"],
    },
    pieces: {
        env: { file: ".env", desc: "Engine (DB_TYPE) + per-connection credentials and pool sizing. Skipped entirely when DEMO_MODE=true." },
        registry: { file: "src/config/database.js", desc: "Connection registry. Maps a name (e.g. appDb) to { user, password, connectString } using buildSimpleConnectString / buildTNSConnectString." },
        oracleAdapter: { file: "src/config/adapters/oracle.js", desc: "Lazy connection pools, retry + backoff, background health monitoring, and the withConnection / withTransaction helpers." },
        adapterFactory: { file: "src/config/index.js", desc: "Adapter factory. Picks the adapter from DB_TYPE and re-exports it together with database.js as one unified import." },
    },
    envSetup: {
        title: "Setting Up .env",
        introBeforeEnv:
            "The example file ships a **single** connection called `appDb` (the standalone template schema). Each connection needs its own credentials in ",
        introAfterEnv: " — then one entry in `database.js`. Add as many as you like.",
        backendEnv: "Backend/.env",
        codeTitle: "Backend/.env",
        demoTitle: "Demo Mode skips the database",
        demo: "With `DEMO_MODE=true` no Oracle pool is opened — auth, audit logs, admin management, and the changelog are served from in-memory fixtures. The database section below only applies when you run against a real schema.",
    },
    registry: {
        title: "Register Connections in database.js",
        intro:
            "Connections are registered **manually** in `src/config/database.js`. You never hardcode passwords — only `process.env` references. Two built-in helpers build the connect string for you:",
        simpleName: "buildSimpleConnectString(host, port, service)",
        simpleValue: 'Returns "host:port/service" — Oracle EZConnect. Simplest; good for local dev and single-instance databases.',
        tnsName: "buildTNSConnectString(host, port, sid)",
        tnsValue:
            "Returns a full (DESCRIPTION=(ADDRESS=…)…) string with LOAD_BALANCE and FAILOVER_MODE (SELECT/BASIC). Use for RAC / high-availability targets. This is what appDb uses.",
        shippedTitle: "The shipped appDb entry",
        shippedCodeTitle: "src/config/database.js",
        secondTitle: "Adding a second connection",
        secondIntro: "Add the env vars (above), then one more entry. Nothing else changes — pools are created on first use.",
        secondCodeTitle: "src/config/database.js",
        useConnection:
            "Use it anywhere with `withConnection(\"reportingDb\", …)` or `createDb(\"reportingDb\")`.",
        oracleTitle: "Oracle only — for now",
        oracleBefore: "Both helpers and the registry currently target **Oracle** (`DB_TYPE=oracle` is the only adapter wired in `config/index.js`). A **MySQL adapter is planned** for a future update — see ",
        oracleLink: "Other DB Engines",
        oracleAfter: ".",
    },
    adapter: {
        title: "What the Oracle Adapter Does",
        intro:
            "You never edit `src/config/adapters/oracle.js` to add a connection — it reads the registry and handles everything automatically:",
        items: {
            lazyPools: { name: "Lazy pools", value: "A pool is created the first time a connection name is used — and reused after that." },
            thickThinMode: { name: "Thick / Thin mode", value: "When ORACLE_INSTANT_CLIENT points at a valid client (oci.dll, oraociei23.dll), it runs in Thick mode (supports all password verifiers). Otherwise Thin mode." },
            retryBackoff: { name: "Retry with backoff", value: "Pool creation retries up to 3 times with exponential backoff — min(1000 · 2ⁿ, 10000) ms." },
            healthMonitoring: { name: "Health monitoring", value: "A background monitor pings every pool every 30s and marks it unhealthy after 3 consecutive failures (and logs recovery). Live pool saturation feeds the Observability dashboard." },
            releaseTimeouts: { name: "Auto-release + timeouts", value: "Connections are released after each operation; a slow operation (>5s) is logged; connection acquisition times out at 15s." },
            gracefulShutdown: { name: "Graceful shutdown", value: "closeAll() drains every pool on process exit." },
        },
        publicApiTitle: "Public API",
        apiRows: {
            withConnection: { name: "withConnection(name, cb)", value: "Acquire → run async (conn) => result → release." },
            withTransaction: { name: "withTransaction(name, cb)", value: "Same as withConnection, wrapped in BEGIN / COMMIT / ROLLBACK." },
            withBatchConnection: { name: "withBatchConnection(name, ops[])", value: "Run an array of operations on one shared connection; returns per-op { success, result/error, index }." },
            getPoolStats: { name: "getPoolStats()", value: "Monitoring snapshot — open/in-use connections, queue length, utilisation, recommendation." },
            poolHealth: { name: "isPoolHealthy(name) / getHealthMetrics()", value: "Health probe used by the /health route and observability dashboard." },
            executeOptions: { name: "oracledb · OUT_FORMAT_OBJECT · EXECUTE_OPTIONS", value: "The raw driver and execute presets, for pure-SQL queries (see below)." },
        },
        poolTitle: "Pool defaults",
        poolIntro: "Applied to every pool unless overridden per-connection in `database.js` (appDb overrides poolMin/poolMax to 2 / 10).",
        poolRows: {
            poolSizing: { name: "poolMin / poolMax / poolIncrement", value: "10 / 50 / 5" },
            poolPing: { name: "poolTimeout / poolPingInterval", value: "30s / 30s" },
            connectionTimeouts: { name: "connectTimeout / queueTimeout", value: "15s / 15s" },
            callTimeout: { name: "callTimeout", value: "60s (max wait for a single query)" },
            statementCache: { name: "stmtCacheSize", value: "50 cached statements per connection" },
        },
    },
    querying: {
        title: "Two Ways to Query",
        intro:
            "CATHERINE ships a built-in ORM — the **Oracle-Mongo-Wrapper** — that lets you write MongoDB-style JavaScript and get bind-safe Oracle SQL. It is **optional**: you can drop to pure SQL through the same connection pools any time. Both paths use bind variables.",
        ormTab: "With Oracle-Mongo-Wrapper",
        ormIntro:
            "`createDb(name)` binds to a registered pool; `OracleCollection` gives you MongoDB-style CRUD that compiles to bind-variable SQL.",
        sqlTab: "Pure SQL (no ORM)",
        sqlIntro:
            "Import the config and run raw SQL through `withConnection`. Pass values as **bind variables** — never string-concatenate input.",
        codeTitle: "A backend service",
        bindTitle: "Always bind, never concatenate (CWE-89)",
        bindText:
            "Both styles parameterise values. Never build SQL by string concatenation with user input — the wrapper does this for you; in pure SQL you must pass a binds object as shown.",
    },
    transactions: {
        title: "Transactions",
        intro: "All-or-nothing work, either way:",
        wrapperTab: "With the wrapper",
        sqlTab: "Pure SQL",
        codeTitle: "A backend service",
        autoCommitTitle: "Inside withTransaction, set autoCommit: false",
        autoCommitBefore:
            "`EXECUTE_OPTIONS` has `autoCommit: true` — fine for single statements, but it would commit each step of a transaction. Inside ",
        autoCommitCode: "withTransaction",
        autoCommitMiddle: ", pass ",
        autoCommitExample: "{ autoCommit: false }",
        autoCommitAfter: " so the wrapper controls commit/rollback.",
    },
    orm: {
        title: "Is the ORM Required?",
        introBefore: "No. The Oracle-Mongo-Wrapper is a convenience layer over the ",
        same: "same",
        introAfter:
            " connection pools — `createDb(name)` and `withConnection(name, …)` draw from one registry. Mix freely:",
        wrapperTitle: "Reach for the wrapper",
        wrapperDesc: "Everyday CRUD, filtering, pagination, aggregation pipelines, joins, and transactions — with automatic bind safety and less boilerplate.",
        sqlTitle: "Reach for pure SQL",
        sqlDesc: "Hand-tuned queries, vendor-specific syntax, or anything the wrapper doesn't express — straight through withConnection, still pooled and bind-safe.",
    },
    roadmap: {
        title: "Other DB Engines",
        intro:
            "The data layer is engine-agnostic by design — `config/index.js` selects an adapter from `DB_TYPE`. Today only the **Oracle** adapter is wired; a **MySQL adapter is planned** for a future update.",
        codeTitle: "src/config/index.js",
        nextIntro:
            "When the MySQL adapter lands: create `src/config/adapters/mysql.js` exposing the same API (`withConnection`, `withTransaction`, …), add a `case \"mysql\"`, and set `DB_TYPE=mysql`. No feature code changes.",
    },
    next: {
        title: "Where to Go Next",
        items: {
            corsSetup: { label: "CORS Setup", to: "/about/cors-setup" as AppPath, desc: "LAN IP access and the CORS_ORIGINS allow-list." },
            gettingStarted: { label: "Getting Started", to: "/about/getting-started" as AppPath, desc: "Prerequisites, secrets, and running the app." },
            wrapperReadme: { code: "Backend/src/utils/oracle-mongo-wrapper/README.md", desc: "The full MongoDB-style Oracle API — operators, pipelines, joins, CTEs." },
            databaseRegistry: { code: "Backend/src/config/database.js", desc: "The connection registry you edit to add connections." },
            envExample: { code: "Backend/.env.example", desc: "Every documented env var with safe defaults." },
            backendGuide: { code: "Backend/CLAUDE.md", desc: "Backend architecture, the dual-pool pattern, and conventions." },
        },
    },
    footer: "CATHERINE Template · Oracle-Mongo-Wrapper © 2026 John Moises Paunlagui (Apache 2.0)",
};

export type DatabaseConnectionText = typeof text;
export default text;
