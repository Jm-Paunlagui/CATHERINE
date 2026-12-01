/** Mira ORM page copy, source locale. Code sample bodies remain in the page component. */
const text = {
    sections: {
        overview: "Overview",
        why: "Why Mira",
        capabilities: "Capabilities",
        crud: "CRUD Basics",
        query: "Querying & Filters",
        aggregation: "Aggregation & Joins",
        transactions: "Transactions",
        advanced: "Advanced",
        schema: "Schema & DCL",
        ormVsSql: "ORM vs Raw SQL",
        bestPractices: "Best Practices",
        debugging: "Debugging",
        testing: "Testing",
        next: "Where to Go Next",
    },
    hero: {
        kicker: "Getting Started",
        summary:
            "Mira is CATHERINE's built-in **MongoDB-style Oracle ORM** — the `oracle-mongo-wrapper`. You write familiar JavaScript; Mira generates parameterised Oracle SQL. Same query model from a one-line `findOne` all the way to recursive CTEs and window functions.",
        badges: {
            mongo: "MongoDB-style",
            bind: "Bind-safe by default",
            cursors: "Lazy cursors",
            pipeline: "Aggregation pipeline",
            transactions: "Transactions",
            license: "Apache 2.0",
        },
        codeTitle: "The whole idea, in four lines",
    },
    why: {
        title: "Why I Reach for Mira",
        intro: "A quick pitch, dev to dev — why this beats hand-writing SQL for most of the app:",
        cards: {
            injection: { title: "Injection-safe by default", body: "Every value flows through parseFilter / parseUpdate as a bind variable. You can't forget to parameterise — the wrapper does it for you (CWE-89)." },
            intent: { title: "Less code, more intent", body: "findOne({ USERNAME }) reads like the requirement. No string building, no manual bind bookkeeping, no result-shape plumbing." },
            model: { title: "One model, all the way up", body: "The same chainable API scales from CRUD to aggregation pipelines, joins, window functions, and recursive CTEs." },
            escape: { title: "Escape hatch, always", body: "Need a hand-tuned query? Drop to raw SQL through the same connection pools any time — Mira never traps you." },
        },
    },
    capabilities: {
        title: "What It Can Do",
        intro: "Backed by `OracleCollection`, `OracleSchema`, `OracleDCL`, `Transaction`, and the pipeline/CTE/subquery builders:",
        cards: {
            crud: { title: "CRUD", body: "insertOne / insertMany, find / findOne, updateOne / updateMany, deleteOne / deleteMany, countDocuments, distinct, indexes." },
            operators: { title: "Query operators", body: "$gt $gte $lt $lte $ne $in $nin $between $like $regex $exists, and $and / $or / $nor / $not logical groups." },
            aggregation: { title: "Aggregation", body: "$match $group $project $addFields $sort $limit $skip $count $having $bucket $out $merge — chained as a pipeline." },
            joins: { title: "Joins & sets", body: "$lookup (left/right/inner/full/self/natural), multi-condition joins, UNION / INTERSECT / MINUS." },
            analytics: { title: "Analytics", body: "Window functions (RANK, LAG, running SUM…), CTEs, recursive CTEs, CONNECT BY, PIVOT / UNPIVOT, ROLLUP / CUBE." },
            schema: { title: "Schema & permissions", body: "OracleSchema for DDL (tables, columns, constraints, sequences, views) and OracleDCL for GRANT / REVOKE." },
            transactions: { title: "Transactions", body: "Transaction with savepoints, bulkWrite, MERGE / UPSERT — all-or-nothing with automatic commit/rollback." },
            performance: { title: "Performance tools", body: "createPerformance(): explainPlan, table stats, materialised views; .explain() to see generated SQL." },
        },
        calloutTitle: "This page is a tour, not the full reference",
        callout:
            "The complete operator reference lives in `Backend/src/utils/oracle-mongo-wrapper/README.md`. Below are representative, runnable examples for each area.",
    },
    crud: {
        title: "CRUD Basics",
        intro: "A collection is a reference to a table; nothing runs until a terminal method is called.",
        codeTitle: "Create · Read · Update · Delete",
        lazyTitle: "find() is lazy",
        lazyBody: "`find()` builds a query — no SQL runs until a terminal: `.toArray()`, `.next()`, `.count()`, `.forEach()`, or `.explain()`. Never chain after a terminal.",
    },
    query: {
        title: "Querying & Filters",
        codeTitle: "Operators + chaining",
        terminalTitle: "Terminal methods",
        methods: {
            toArray: "All matching rows as an array.",
            next: "First row / whether any row exists.",
            count: "Count of matching rows.",
            forEach: "Stream rows one at a time — O(1) memory for huge result sets.",
            explain: "Return the generated SQL string without running it (debugging).",
        },
    },
    aggregation: {
        title: "Aggregation & Joins",
        intro: "An aggregation is an ordered array of stages — data flows through like a conveyor belt.",
        topSalesTitle: "Top 5 regions by completed sales",
        lookupTitle: "$lookup — join (and avoid ORA-00918)",
        errorTitle: "ORA-00918: column ambiguously defined",
        errorBody: "When the joined table shares a column name with the left table, add `select: [...]` to the `$lookup` so the result set has no duplicate column.",
    },
    transactions: {
        title: "Transactions",
        intro: "All work shares one connection. Return to commit, throw to roll back — with optional savepoints for partial rollback.",
        codeTitle: "Atomic multi-step write",
    },
    advanced: {
        title: "Advanced",
        intro: "The same model reaches Oracle's analytic muscle.",
        tabs: {
            window: "Window functions",
            rcte: "Recursive CTE",
            pivot: "PIVOT",
            sets: "Set ops",
        },
        codeTitles: {
            window: "Rank within partition, running total",
            rcte: "Org chart (tree traversal)",
            pivot: "Rows → columns",
            sets: "UNION / INTERSECT / MINUS",
        },
    },
    schema: {
        title: "Schema & Permissions",
        codeTitle: "DDL with OracleSchema, DCL with OracleDCL",
    },
    comparison: {
        title: "ORM vs Raw SQL",
        intro: "Both are first-class in CATHERINE and share the same pools. An honest comparison:",
        groups: {
            miraPro: {
                title: "Mira ORM — strengths",
                points: {
                    bind: "Bind variables automatic — injection-safe without effort",
                    boilerplate: "Far less boilerplate for CRUD and aggregation",
                    composable: "Readable, composable, lazy query building",
                    model: "One mental model from simple to analytic queries",
                    features: "Built-in transactions, joins, pagination, MERGE",
                },
            },
            miraCon: {
                title: "Mira ORM — trade-offs",
                points: {
                    vocabulary: "An operator vocabulary to learn",
                    vendorSql: "Exotic / vendor-specific SQL can be awkward to express",
                    tuning: "You still must understand the generated SQL for tuning",
                    layer: "One more layer between you and the database",
                },
            },
            sqlPro: {
                title: "Raw SQL — strengths",
                points: {
                    control: "Total control — exact SQL, every Oracle feature",
                    performance: "Best fit for hand-tuned, performance-critical queries",
                    familiar: "Nothing new to learn if you're SQL-fluent",
                    client: "Trivial to paste/iterate a query from a SQL client",
                },
            },
            sqlCon: {
                title: "Raw SQL — trade-offs",
                points: {
                    bind: "You must bind every value yourself — injection risk if sloppy",
                    boilerplate: "Repetitive boilerplate for everyday CRUD",
                    plumbing: "String building and result-shape plumbing by hand",
                    consistency: "Easy to drift from one consistent style across a team",
                },
            },
        },
        ruleTitle: "My rule of thumb",
        rule:
            "Reach for **Mira** for ~90% of the app — CRUD, filtering, pagination, aggregation, transactions. Drop to **raw SQL** for the handful of hand-tuned or vendor-specific queries that profiling actually demands. Both bind their values; never concatenate user input either way (CWE-89).",
    },
    bestPractices: {
        title: "Best Practices",
        items: {
            bind: { title: "Let Mira bind — never interpolate", body: "Values flow through parseFilter / parseUpdate as binds. The only documented raw exception is PIVOT IN, which sanitises quotes — never user input." },
            lookup: { title: "Add select on a sharing $lookup", body: "When the joined table shares a column name, list the right-side columns to dodge ORA-00918." },
            lazy: { title: "Respect laziness", body: "Build with find(), then call exactly one terminal. Don't chain after .toArray() / .next()." },
            project: { title: "Project what you need", body: "Use .project({...}) / $project to fetch only the columns you use — smaller result sets, faster queries." },
            batch: { title: "Batch to avoid N+1", body: "Use $in, insertMany, or bulkUpdateByKeys instead of looping single-row calls." },
            transaction: { title: "Wrap multi-step writes in a Transaction", body: "Atomicity with savepoints for partial rollback — especially for anything money-related." },
        },
    },
    debugging: {
        title: "Debugging",
        intro: "See exactly what Mira generates — no guessing.",
        codeTitle: "Inspect the SQL and the plan",
        errors: {
            ora00918: "Ambiguous column from a $lookup — add select: [...] to the join.",
            ora00001: "Unique constraint — handle insertMany with { batchErrors: true } to isolate the failing row.",
            ora01789: "Recursive CTE column mismatch — withRecursiveCTE derives column lists for you; check anchor vs recursive shape.",
        },
    },
    testing: {
        title: "Testing",
        intro:
            "The backend test suite is **Vitest + Supertest** with Vitest globals (see `Backend/test/server/`). Two patterns for code that uses Mira (file names below are examples):",
        tabs: {
            unit: "Unit (stub the collection)",
            integration: "Integration (scratch table)",
        },
        unitIntro: "Test service logic without a database by stubbing the collection with `vi.fn()`.",
        integrationIntro: "Run against a real table inside a Transaction and never commit — clean by construction.",
        unitCodeTitle: "test/server/unit/services/userService.test.js",
        integrationCodeTitle: "test/server/integration/users.test.js",
        calloutTitle: "Assert the SQL, not just the result",
        callout:
            "For builder-heavy code, `.explain()` lets a unit test assert the generated SQL shape (e.g. that a predicate became a bind variable) without touching the database.",
    },
    next: {
        title: "Where to Go Next",
        items: {
            database: { label: "Database Connection", desc: "Pools, the connection registry, and ORM-vs-pure-SQL." },
            gettingStarted: { label: "Getting Started", desc: "Prerequisites, secrets, and running the app." },
            readme: { desc: "The complete operator reference — every stage, builder, and helper." },
            tests: { desc: "The Vitest + Supertest suite to model your tests on." },
        },
    },
    footer: "Mira ORM · oracle-mongo-wrapper © 2026 John Moises Paunlagui (Apache 2.0)",
};

export type MiraOrmText = typeof text;
export default text;
