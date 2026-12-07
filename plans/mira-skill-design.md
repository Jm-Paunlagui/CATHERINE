# Design: a `mira` skill for `@paunlagui/mira` (Oracle query library)

_Status: design draft, 2026-12-07, revision 2 (re-verified against the Mira source repo). Nothing installed into `.claude/`; no skill, source or Mira file edited._
_Package studied: `@paunlagui/mira` **3.1.1**. Primary authority: the Mira source repo at the same version (`package.json` 3.1.1, HEAD `a165395` "chore(release): 3.1.1"). Secondary: the published `dist/` in `Backend/node_modules/@paunlagui/mira`. Dependency `oracledb ^7.0.0` (package) / `^7.0.1` (Backend `package.json`)._

## 0. Evidence rules used in this document

Every API name, option, default, signature, and error below was read from one of these files. Each claim carries a short source tag. Paths are relative to the Mira repo root unless noted.

| Tag | File |
| --- | --- |
| `[src:X]` | `src/<X>.ts` (**authority**; e.g. `[src:pipeline/aggregatePipeline:449]` = file:line at 3.1.1) |
| `[test:X:n]` | `test/<X>.test.ts` line n (unit, integration, security, reliability, chaos). A test **proves** the behaviour; `DEFECT:` tests assert fixed defects |
| `[types:X]` | `test/types/<X>.types.ts` (compile-time type tests, `bun run typecheck`) |
| `[sim:X]` | `sim/stages/<X>.ts` (enterprise usage stages run against a real Oracle) |
| `[RESEARCH]` | `sim/RESEARCH.md`. Its part-2 catalog line numbers predate later fixes; used **only** where re-checked in `src` |
| `[idx]` / `[d.ts:X]` | `dist/index.d.ts` / `dist/<X>.d.ts` (generated from `src`; what consumers see) |
| `[README §S]`, `[CHG x.y.z]`, `[MIG §n]`, `[SEC]` | `README.md`, `CHANGELOG.md`, `docs/MIGRATION-3.0.md`, `SECURITY.md` |
| `[ROADMAP x]` | `docs/ROADMAP-x.md` |

Revision 1 cited compiled `dist/*.js` as `[js:X]`. Revision 2 re-tags those as `[src:X]` because `dist` is `tsc` output of the same 3.1.1 `src` (`prepack` = `build`). Only the claims carrying a line number (`[src:X:n]`), and those in sections 8 and 9, were re-read line by line in `src`; the other `[src:X]` tags were carried over from the compiled-JS reading. `[repo:…]` (CATHERINE) tags are gone from section 4; CATHERINE usage now lives only in 5.5, destined for `project-profile.md`.

`SECURITY.md` exists in the source repo but is not in the package `files` list, so consumers do not get it. `sim/` and `test/` do not ship either; that matters for where the skill lives (section 10).

Anything not confirmed is marked **`unverified`**. Examples are labelled **tested** (copied or trimmed from a Mira test or sim stage that asserts the result; file:line given), **verified** (copied from README or source JSDoc that matches the code) or **illustrative** (written for this doc; shape checked against `src`, not run). Tested beats verified beats illustrative.

Where the README or JSDoc and the code disagree, **the skill documents code behaviour** and the disagreement is filed as a Mira-side finding (section 9) for the owner to fix upstream.

---

## 1. Purpose, audience, and relationship to `senior-oracle-engineer`

### 1.1 Purpose

Give any agent working on Oracle code in this fleet a **complete, correct, version-pinned usage reference** for Mira 3.1.1. That means every exported function, class and type, every filter, update and expression operator, and every pipeline stage. Each comes with its real signature, defaults, gotchas and failure modes, so the agent stops guessing from MongoDB intuition. MongoDB intuition is wrong in several verified places: `$unwind` is a no-op, `$facet` returns `UNION ALL` rows, `$group` single-key output is not named `_id`, and identifiers are case-sensitive.

### 1.2 Audience

- `senior-oracle-engineer` (+ planner). They are the primary consumers.
- `senior-test-engineer` (mocking Mira in Vitest), `code-reviewer-cwe-cve` / `senior-cybersecurity-engineer` (which Mira inputs are bound and which are SQL text), `senior-performance-engineer` (keyset paging, `$in` padding, explain plans), `senior-chaos-resilience-engineer` (`MiraDbError.kind` / `outcomeUnknown`, breaker states), `senior-data-analytics-engineer` (pipelines, window functions, ROLLUP/CUBE, MATCH_RECOGNIZE).
- The main session, when a user asks "how do I do X with Mira".

### 1.3 Overlap with `senior-oracle-engineer`

| Concern | `senior-oracle-engineer` today | Proposed `mira` skill |
| --- | --- | --- |
| Discipline: bind safety, laziness, bulkhead intent, optimisation order, N+1 | yes (its core) | no. It links back |
| Exhaustive API: signatures, options, defaults, operator tables | a one-line "exports to master" list | yes (its core) |
| Errors: `MiraDbError`, codes, retry policy | absent | yes |
| Typed tables, relations, JSON columns, migrations, `sql` tag, `onQuery` (2.1+) | absent | yes |
| Testing / mocking Mira | absent | yes |
| Project facts (pool names, `createDb`, file paths) | asserts several (some stale, see 5.3) | none. It points at `project-profile.md` |

### 1.4 Decision: **new standalone `mira` skill with a `references/` library**, linked from `senior-oracle-engineer`

Options considered:

| Option | For | Against |
| --- | --- | --- |
| A. Extend `senior-oracle-engineer/SKILL.md` | one place | Puts ~2,500 lines of reference into a discipline skill. Every invocation loads it all, which defeats progressive disclosure. Reference and discipline change on different clocks: Mira upgrades vs. engineering judgement. |
| B. Add `senior-oracle-engineer/references/mira-*.md` only | cheap; matches the existing precedent of other skills linking `senior-cybersecurity-engineer/references/` | No trigger of its own. An agent that is not the Oracle engineer, such as the test engineer mocking Mira, never discovers it unless someone links it. "Which Mira operator does X" has no entry point. |
| **C. Standalone `mira` skill + `references/`** | Its own triggers for API-shaped questions. Progressive disclosure. Other skills link into its `references/` exactly as they link to the cybersecurity references today. One sync script owns one folder. | One more skill in the listing. Trigger collision risk with `senior-oracle-engineer`. |

**Chosen: C.** The constraint that decides it is **trigger collision**. Task-shaped phrases ("write an Oracle query", "aggregate this", "recursive CTE", "transaction") already belong to `senior-oracle-engineer` [repo:`.claude/skills/senior-oracle-engineer/SKILL.md` frontmatter]. The `mira` skill therefore triggers only on **API-shaped** phrases: the package name, export names, "which Mira operator", "Mira signature", "MiraDbError", "defineTable", "createMira", "mock Mira". When both could fire, `senior-oracle-engineer` owns the judgement and loads the `mira` references it needs. The `mira` skill never restates discipline. It links to it.

Follow-up, out of scope here because no existing skills are being edited: add one row to `senior-oracle-engineer`'s "Reference library" table pointing at `../mira/SKILL.md` and its `references/`. Do the same for `senior-test-engineer` (testing reference) and `senior-data-analytics-engineer` (pipeline and window references).

---

## 2. Proposed file tree and progressive disclosure

```
.claude/skills/mira/                  # canonical in the Mira repo, shipped in the npm package, synced into consumers (section 10)
├── SKILL.md                         # lean router: triggers, 12 non-negotiables, which reference to open
├── VERSION                          # "3.1.1" — the Mira version the references were verified against
├── scripts/
│   └── check-mira-sync.ts           # grep-check + version check (section 6.3)
└── references/
    ├── cheat-sheet.md               # one page: the 40 calls you use daily + top gotchas
    ├── decision-table.md            # "I need X" → which API
    ├── connection-and-pools.md      # createMira, defineConfig, fromEnv, PoolConfig, driver, logger, health, db handle
    ├── collections-and-crud.md      # OracleCollection methods, QueryBuilder chain/terminals, find-and-modify, indexes, merge
    ├── filters.md                   # every filter operator, $now, JSON paths, subquery operators, sanitizeFilter
    ├── updates.md                   # every update operator incl. JSON-path $set/$unset/$push/$pull
    ├── aggregation.md               # every stage + every expression operator, $group/$bucket/$facet semantics
    ├── joins-and-lookup.md          # $lookup (all joinTypes, on[], select, pipeline), $lateralJoin, relations/include, updateFromJoin
    ├── ctes-and-hierarchies.md      # withCTE, withRecursiveCTE (set/while/aggregate), series, connectBy, $connectBy
    ├── window-functions.md          # $window, buildWindowExpr, frames, RANK/LAG/…, $matchRecognize
    ├── set-operations.md            # union/intersect/minus, SetResultBuilder
    ├── transactions.md              # Transaction, Session, savepoints, read-only snapshot, forUpdate
    ├── bulk-operations.md           # insertMany, bulkUpdateByKeys, bulkWrite, insertFromQuery, $out/$merge, batchErrors
    ├── pagination-and-streaming.md  # skip/limit, after() keyset, withTies, forEach, for await
    ├── performance.md               # createPerformance, explain(), onQuery, $in padding, hints (none), MVs
    ├── errors.md                    # MiraDbError/kind/code/outcomeUnknown, MiraConfigError, validation/concurrency errors, ORA/NJS/DPI table
    ├── typescript.md                # defineTable, t.*, RowOf/InsertOf/Filter/Update, TypedCollection, generic toArray<T>()
    ├── testing.md                   # SQL-shape tests on exported builders, stub connections, app-module mock, fault injection
    ├── security.md                  # what is bound, what is SQL text by design, sanitizeFilter, sql tag, identifiers
    ├── schema-ddl-migrations.md     # OracleSchema, OracleDCL, createMigrator, CLI
    ├── anti-patterns.md             # mistakes seen in code, docs and the old skill
    └── migration-notes.md           # in-repo wrapper copy → Mira 2.x → 3.0 → 3.1.1, plus the open Mira findings (M-xx)
```

**Why `schema-ddl-migrations.md` and `security.md` were added to the requested list.** Mira exports `OracleSchema`, `OracleDCL` and `createMigrator` [idx]. A "complete" reference without them would leave exports undocumented. Security is spread across five topics, so it gets one consolidated page.

### 2.1 Progressive disclosure: what loads when

| Level | Loaded | Content | Budget |
| --- | --- | --- | --- |
| L0 | always (skill listing) | frontmatter `name` + `description` | ~90 words |
| L1 | when the skill is invoked | `SKILL.md` body: non-negotiables + router table | ≤ 150 lines |
| L2 | on demand, by router row | one or two `references/*.md` for the task | 100–350 lines each |
| L3 | never auto-loaded | `scripts/check-mira-sync.ts` (run, not read) | — |

Router rules, written into SKILL.md:

- "How do I …" or "which API …": `decision-table.md` first, then the one topic file it names.
- Writing a query: `cheat-sheet.md` + `filters.md` (+ `aggregation.md` if it is a pipeline).
- Reviewing for injection: `security.md` only.
- Writing tests: `testing.md` + `errors.md`.
- Upgrading Mira: `migration-notes.md`, then run the sync script.
- Never load all references at once. If more than three seem needed, the task is a `senior-oracle-engineer` task. Invoke that skill instead.

---

## 3. Draft `SKILL.md` (complete)

```markdown
---
name: mira
description: Complete, version-pinned usage reference for Mira (`@paunlagui/mira`), the MongoDB-style Oracle query library over `oracledb`. Use it for the exact signature, option, default, operator, pipeline stage, error code, or TypeScript type of any Mira export, and for how to mock Mira in Vitest. Trigger on "@paunlagui/mira", "Mira API", "which Mira operator", "Mira signature", "OracleCollection", "QueryBuilder", "createMira", "defineTable", "t.money", "sanitizeFilter", "sql tag", "MiraDbError", "outcomeUnknown", "withRecursiveCTE options", "$lookup select", "$jsonTable", "$matchRecognize", "mock Mira", "upgrade Mira". For designing or reviewing Oracle query logic itself (judgement, optimisation, bulkheads), use senior-oracle-engineer, which loads these references.
---

# Mira reference (`@paunlagui/mira`)

Verified against the version in `VERSION`. If the installed package differs
(`node_modules/@paunlagui/mira/package.json`), say so before relying on any
reference, and run `scripts/check-mira-sync.ts`.

Mira is **Oracle**. The syntax rhymes with MongoDB; the engine, errors and
semantics are Oracle's. Real MongoDB (`mongodb`, `mongoose`, `mongodb://`)
belongs to senior-mongodb-engineer.

## Non-negotiables (each is expanded in a reference)

1. Import only from the package root `@paunlagui/mira`; deep `dist/...` paths are not API. → connection-and-pools.md
2. Identifiers are double-quoted, so **case-sensitive**: `{ status: 1 }` means column `"status"`, not `STATUS`. Use the column's stored case. → filters.md
3. `find()` is lazy; SQL runs at a terminal (`toArray`, `next`, `hasNext`, `count`, `forEach`, `for await`, `explain`, or `await`). Chaining after a terminal throws. → collections-and-crud.md
4. Request input never becomes a filter as is: `sanitizeFilter(input)` and add operators in code. → security.md
5. Raw SQL only through the `sql` tag (values are binds; `sql.ident` for names). `$inSelect` refuses plain strings. → security.md
6. Some inputs are SQL text by design (DDL `type`/`default`/`check`/`t.raw`, `createView` / `createMaterializedView` literal inlining, PIVOT IN values, `$facet` names, explainPlan / MV string SQL): trusted code only. → security.md
7. `$lookup` against a table sharing column names: list `select: [...]` (ORA-00918). → joins-and-lookup.md
8. Set operations need equal column counts. → set-operations.md
9. Multi-statement atomic work: `new Transaction(db).withTransaction(async (session) => …)`; use `session.collection(...)` inside, never the outer collection. → transactions.md
10. Every DB error is a `MiraDbError`: retry only `connectivity`/`saturation` with `outcomeUnknown === false`; never retry `statement`. → errors.md
11. Money: scaled `NUMBER` reads back as an exact **string**; never `Number()` it. → typescript.md
12. Project facts (pool names, the app's db-handle factory, the one-instance rule, test-fake paths) are **not** in this skill: read `../project-manager-architect/references/project-profile.md` and the surface `CLAUDE.md`.

## Router: open only what the task needs

| Task | Open |
| --- | --- |
| "Which API do I use for …" | references/decision-table.md |
| Quick syntax lookup | references/cheat-sheet.md |
| Pools, createMira, fromEnv, driver mode, logger, health, shutdown | references/connection-and-pools.md |
| find / insert / update / delete / findOneAnd* / indexes / merge | references/collections-and-crud.md |
| Filter operators, JSON paths, $now, EXISTS / IN-subquery | references/filters.md |
| Update operators | references/updates.md |
| Aggregation stages and expressions | references/aggregation.md |
| Joins, $lookup, lateral, relations / include | references/joins-and-lookup.md |
| CTEs, recursive CTEs, series, CONNECT BY | references/ctes-and-hierarchies.md |
| Window functions, MATCH_RECOGNIZE | references/window-functions.md |
| UNION / INTERSECT / MINUS | references/set-operations.md |
| Transactions, savepoints, row locks, snapshots | references/transactions.md |
| insertMany, bulkUpdateByKeys, bulkWrite, INSERT…SELECT | references/bulk-operations.md |
| Paging, keyset, streaming | references/pagination-and-streaming.md |
| Explain plan, slow queries, MVs | references/performance.md |
| Errors, ORA / NJS / DPI codes, retries | references/errors.md |
| TypeScript types, typed tables | references/typescript.md |
| Mocking Mira in tests | references/testing.md |
| Is this injectable? | references/security.md |
| DDL, grants, migrations, CLI | references/schema-ddl-migrations.md |
| Review for mistakes | references/anti-patterns.md |
| Upgrading / old wrapper code | references/migration-notes.md |

If a task seems to need more than three references, it is design work:
invoke senior-oracle-engineer.

## Authority

The Mira source at the installed version (`src/` in the Mira repo; a consumer
has `dist/*.d.ts`, then `dist/*.js`) > Mira's tests > the package README >
these references. Where the README or JSDoc and the code disagree, the code
wins; `references/migration-notes.md` lists the open Mira findings (M-xx). Project facts: the code >
the surface `CLAUDE.md` > `project-profile.md` > this skill.
```

---

## 4. Reference content (drafts, one subsection per `references/*.md`)

Conventions in every reference file:
- `db` means a Mira db handle (`mira.db(pool)` or the app's equivalent factory: see section 5).
- `T` stands for any `OracleCollection`.
- Column names in examples are written in the case they were stored. Most real schemas use UPPERCASE (see rule 2 of the non-negotiables).

### 4.A `references/cheat-sheet.md`

**Setup** [README §Connect, d.ts:driver/createMira]
```ts
import { createMira, OracleCollection, Transaction, sql, sanitizeFilter, MiraDbError } from "@paunlagui/mira";
const mira = createMira({ pools: { appDb: { user, password, connectString: "host:1521/SVC" } } });
const db = mira.db();                       // handle; mira.collection("T") == new OracleCollection("T", db)
await mira.db().withConnection((c) => c.ping());   // fail fast at boot (README)
await mira.close();                         // shutdown
```

**Read**
```ts
const T = new OracleCollection("ORDERS", db);
await T.findOne({ ID: 7 });                                    // row | null
await T.find({ STATUS: "open", TOTAL: { $gte: 100 } })        // lazy until terminal
       .sort({ CREATED_AT: -1, ID: 1 }).skip(20).limit(10)
       .project({ ID: 1, TOTAL: 1 }).toArray();
await T.find(f).next();  await T.find(f).hasNext();  await T.find(f).count();
await T.countDocuments(f);  await T.distinct("STATUS", f);  await T.estimatedDocumentCount();
await T.find(f).explain();                                     // SQL text, not run
for await (const row of T.find(f).sort({ ID: 1 })) { /* streamed */ }
```

**Write**
```ts
await T.insertOne(doc, { returning: ["ID"] });                // { insertedId, returning? }
await T.insertMany(docs, { returning: [], batchErrors: true });
await T.updateOne({ ID: 7 }, { $set: { STATUS: "paid" }, $inc: { N: 1 } }, { upsert: true });
await T.updateMany(f, { $currentDate: { UPDATED_AT: { $type: "timestamp" } } });
await T.deleteOne({ ID: 7 });  await T.deleteMany(f, { limit: 500 });
await T.findOneAndUpdate(f, u, { returnDocument: "after" }); // default "before"
await T.bulkUpdateByKeys(rows, { keys: ["ID"] });            // one executeMany
```

**Aggregate**
```ts
await T.aggregate([
  { $match: { STATUS: "done" } },
  { $group: { _id: "$REGION", TOTAL: { $sum: "$AMOUNT" }, N: { $count: "*" } } },
  { $having: { TOTAL: { $gt: 10000 } } },
  { $sort: { TOTAL: -1 } }, { $limit: 5 },
]);
```

**Transaction**
```ts
await new Transaction(db).withTransaction(async (s) => {
  await s.collection("ORDERS").insertOne(o);
  await s.savepoint("sp1");
  try { await s.collection("PAYMENTS").insertOne(p); } catch { await s.rollbackTo("sp1"); }
});                                                           // commit on return, rollback on throw
```

**Raw SQL (binds only)**
```ts
await sql`SELECT ID FROM ${sql.ident("ORDERS")} WHERE ID IN (${ids}) AND TOTAL >= ${min}`.rows<{ ID: number }>(db);
```

**Top 10 gotchas** (each verified; sources in the topic files)
1. Identifiers are quoted, so case-sensitive (`quoteIdentifier` wraps in `"…"`) [src:shared/utils].
2. `$group` with a single `_id: "$COL"` outputs column `COL`, not `_id` [src:pipeline/aggregatePipeline `_buildGroup`, string `_id` branch].
3. Every computed alias (`$group` accumulators, `$project`/`$addFields` expressions, `$count`, `$bucket.output`) is upper-cased, and pipeline `$sort` upper-cases its keys. Read results with UPPERCASE keys [src:pipeline/aggregatePipeline].
4. `$unwind` is a passthrough no-op. Use `$jsonTable` [src:pipeline/aggregatePipeline].
5. `$facet` returns `UNION ALL` rows tagged `facet_name`, not one document [src:pipeline/aggregatePipeline].
6. `$merge` (stage) must be last and needs `fields` [src:pipeline/aggregatePipeline, CHG 2.0.0].
7. Empty `$in: []` is `1=0`; empty `$nin: []` is `1=1` [src:parsers/filterParser].
8. `sql` tag refuses `undefined`, functions, plain objects and empty arrays [README §Raw SQL, d.ts:core/sql].
9. Money (`NUMBER` with scale > 0) reads as an exact string [README §Typed Tables, d.ts:typed/columns].
10. `deleteMany({})` deletes every row [d.ts:core/OracleCollection JSDoc].

### 4.B `references/decision-table.md`

| I need to… | Use | Not | Ref |
| --- | --- | --- | --- |
| one row by key | `T.findOne(filter)` | `find().toArray()[0]` | collections |
| existence check | `T.find(f).hasNext()` | `countDocuments(f) > 0` (counts all) | collections |
| count matching rows | `T.countDocuments(f)` / `find(f).count()` (ignores sort/limit/skip) | `toArray().length` | collections |
| fast approximate table size | `T.estimatedDocumentCount()` | `countDocuments({})` | collections |
| page for UI with stable order | `.sort({…, PK: 1}).after(lastRow).limit(n)` | deep `.skip(n)` | pagination |
| "page N" with jump | `.skip((N-1)*k).limit(k)` | — | pagination |
| top-N including ties | `.sort(s).limit(n, { withTies: true })` | `limit` alone | pagination |
| export millions of rows | `.forEach(fn)` or `for await` | `toArray()` | pagination |
| filter from request input | `{ ...sanitizeFilter(req.query), ...codeOps }` | spreading `req.query` raw | security |
| statement Mira cannot express | `` sql`…`.rows(db) `` / `.execute(target)` | string concatenation, `conn.execute(str + val)` | security |
| set one column, bump counter | `updateOne(f, { $set, $inc })` | read-modify-write | updates |
| update many rows, each with different values | `bulkUpdateByKeys(rows, { keys })` | `updateOne` loop (N+1) | bulk |
| insert many rows | `insertMany(docs)` | `insertOne` loop | bulk |
| insert-or-update one row | `updateOne(f, u, { upsert: true })` or `merge(src, {localField, foreignField}, {whenMatched, whenNotMatched: "insert"})` | find-then-insert race | collections |
| sync table from table | `mergeFrom(sourceTable, {localField, foreignField}, {whenMatched: {$set}})` | — | collections |
| copy query result into table | `insertFromQuery(target, qb)` or pipeline `$out` | fetch + insertMany | bulk |
| upsert pipeline output into table | pipeline `$merge` (last stage) | — | bulk |
| update from joined table | `updateFromJoin({ target, join, set, where })` | loop | joins |
| group + totals | `aggregate([$match, $group, $sort])` | JS reduce over `toArray()` | aggregation |
| subtotals / grand total | `$group._id: { $rollup / $cube / $groupingSets }` | multiple queries | aggregation |
| rank / running total / prev row | `$addFields: { X: { $window: {…} } }` | JS loop | window |
| detect runs/streaks | `$matchRecognize` | JS scan | window |
| join two tables | `$lookup` (+ `select` when names clash) | N+1 per row | joins |
| "latest X before each row" | `$lateralJoin` with `subquery` | correlated loop | joins |
| related rows nested per parent (typed) | `relations()` + `.include()` | per-row query | joins |
| tree (org chart, BOM) | `withRecursiveCTE` (calc per level) or `connectBy` / `$connectBy` | recursive JS | ctes |
| calendar / number series | `series(db, …)` | JS-generated binds | ctes |
| combine two queries | `OracleCollection.union/intersect/minus` | JS dedupe | set-ops |
| rows → columns | `T.pivot(spec)` | — | aggregation |
| atomic multi-table write | `new Transaction(db).withTransaction` | separate calls | transactions |
| consistent multi-table read | `withReadOnlyTransaction` | separate reads | transactions |
| lock rows for a queue | `.forUpdate("skip locked")` / `{ skipLocked: true }` in a transaction | app-level lock | transactions |
| see SQL | `.explain()` / `aggregate(p)._buildSQL()` | — | performance |
| execution plan | `createPerformance(db).explainPlan(qb)` | — | performance |
| slow-query log | `onQuery(listener)` | wrapping every call | performance |
| typed rows | `defineTable` + `t.*` + `.on(db)`; or `toArray<Row>()` | `as` casts | typescript |
| schema change | migration via `createMigrator` / `mira migrate` | ad-hoc DDL | schema |
| decide whether to retry | `MiraDbError.kind` + `outcomeUnknown` | regex on message only | errors |

### 4.C `references/connection-and-pools.md`

#### `createMira(config)` [d.ts:driver/createMira]
```ts
declare function createMira<P extends string>(input: MiraConfig<P> | ResolvedMiraConfig<P>): Mira<P>;
```
- Validates `input`, registers its pools in the process-wide registry, returns `Mira<P>`. **Pools open lazily** on first use.
- Throws `MiraConfigError` for an invalid config. Throws `Error` when a pool name is already open or held by another live instance (two live instances cannot share a pool name).
- Mira reads **no** environment variable, writes no file, and initialises no driver until used [README §Connect].

`MiraConfig<P>` [d.ts:config/types]:

| Key | Type | Notes |
| --- | --- | --- |
| `pools` | `Record<P, PoolConfig>` | Name: a letter, then up to 63 letters, digits or `_` (`POOL_NAME_RE`) [d.ts:config/defineConfig] |
| `defaultPool?` | `P` | Required when there is more than one pool |
| `driver?` | `DriverOptions` | process-wide; left out means whatever `configureDriver()` set, else `"auto"` |
| `logger?` | `MiraLogger \| false` | process-wide; left out means console, warnings + errors only |

`PoolConfig` (unknown keys are refused, so a typo like `poolmax` throws) [d.ts:config/types, README §Pool options]:

| Option | Default | Unit / meaning |
| --- | --- | --- |
| `user`, `password`, `connectString` | required | Easy Connect `host:port/service`, TNS descriptor, or tnsnames alias |
| `poolMin` | 10 | connections kept open |
| `poolMax` | 50 | max connections |
| `poolIncrement` | 5 | connections opened per growth step |
| `queueMax` | 40 | waiters; one more fails at once with NJS-076; `0` disables queuing |
| `queueTimeout` | 15000 | **ms** in queue (NJS-040); `0` waits forever |
| `poolTimeout` | 30 | **s** idle above `poolMin`; `0` keeps |
| `connectTimeout` | 15000 | **ms** to open one connection; also bounds health checks and pool-open waits |
| `poolPingInterval` | 30 | **s** idle before ping on checkout; negative never |
| `stmtCacheSize` | 50 | statements cached per connection |
| `callTimeout` | 0 | **ms** per round trip (execute, executeMany, commit, rollback, each stream fetch, release); `0` = no limit. Mira's own bound is `callTimeout` + 1 s (`MIRA_CALL_TIMEOUT`) |
| `expireTime` | 0 | **minutes** between keepalive probes |

Mira also bounds the whole acquire at `queueTimeout` + `connectTimeout` (`MIRA_ACQUIRE_TIMEOUT`) [README §Pool options, CHG 3.1.0].

`DriverOptions`: `{ mode?: "auto" | "thin" | "thick"; libDir?: string; binaryDir?: string }`. The mode is **process-wide and fixed when the first pool opens**. A later incompatible setting throws [README §Thin or Thick mode, d.ts:driver/oracle].

`MiraLogger`: `{ debug?(msg, ...meta); info(...); warn(...); error(...) }`. Level mapping: pool-lifecycle detail goes to `debug`, notices to `info`, warnings to `warn`, failures to `error`. A second, different logger is refused while another instance's is set; `close()` restores the default [README §Logging].

#### The `Mira<P>` instance [d.ts:driver/createMira]

| Member | Behaviour |
| --- | --- |
| `config` | the validated, frozen `ResolvedMiraConfig<P>` (`pools`, `defaultPool`, `poolNames`, `driver?`, `logger?`) |
| `db(pool?)` | `MiraDb` handle. After `close()` it refuses work and `isHealthy()` is `false` |
| `collection(table, pool?)` | `OracleCollection` |
| `schema(pool?)`, `dcl(pool?)`, `transaction(pool?)` | `OracleSchema`, `OracleDCL`, `Transaction` |
| `open()` | opens every pool now. Resolves `[{ name, success, error? }]`; a failing pool is reported, not thrown |
| `stats()` | `{ timestamp, pools, healthMetrics, abandoned: { calls, pools, zombies } }`. Never waits for an opening pool (`{ opening: true }` / `{ error }`) |
| `health` | `MiraHealth<P>` (below) |
| `close()` | closes this instance's pools in parallel; idempotent. A pool not closed within 10 s + 2 × `connectTimeout` is abandoned |
| `closed` | `true` after `close()` |

`MiraHealth<P>`: `isHealthy(pool?)`, `allHealthy()`, `metrics()` (`healthy`, `state` `"closed" | "open" | "half-open"`, `lastCheck`, `consecutiveFailures`, `saturated`), `onChange(fn) → unsubscribe`, `onCheck(fn) → unsubscribe`, `watch(on)` (process-wide 5 s cadence), `recordProbeSuccess(pool?)`, `nudge(pool?)`.

Breaker [README §Health and readiness]: checks run every 30 s, or every 5 s while failing or watched. 3 failed checks, or 3 failed opening attempts, open it, and `withConnection` then fails fast with `NJS-503` / `MIRA_CIRCUIT_OPEN`. Half-open lets 3 calls through. A check that fails only because the pool is busy is reported as `saturated: true` and does not move the breaker.

Pool still opening: callers wait at most `connectTimeout` and then get `MIRA_POOL_OPENING`. Mira makes up to 4 opening attempts in the background [README].

#### The db handle (`MiraDb`) [d.ts:driver/db]

| Member | Signature / behaviour |
| --- | --- |
| `connectionName` | the pool name |
| `withConnection(cb)` | `<T>(cb: (conn: DbConnection) => T \| Promise<T>) => Promise<T>`: borrow, run, auto-release |
| `withTransaction(cb)` | same; commit on success, rollback on throw |
| `withBatchConnection(ops)` | several ops on one connection; resolves `[{ success, result?, error?, index }]` |
| `getPoolStats()` | `{ timestamp, healthMetrics, pools, abandoned }` |
| `isHealthy()` | this pool's breaker |
| `oracledb` | the driver module (constants like `OUT_FORMAT_OBJECT`, `BIND_OUT`) |
| `closePool()` | (`MiraDb` only) closes **that Mira instance** |

`DbConnection` is node-oracledb's `Connection` with `execute<T>()`, `executeMany<T>()` and `queryStream<T>()` narrowed. Rows default to `Record<string, unknown>` because every pool uses `OUT_FORMAT_OBJECT`.

#### Config helpers
- `defineConfig(config) → ResolvedMiraConfig` runs the same checks and returns a frozen copy with `defaultPool` filled in. Throws one `MiraConfigError` whose `issues: readonly string[]` lists every problem. Messages name keys, never values [d.ts:config/defineConfig].
- `fromEnv(options?) → ResolvedMiraConfig` reads `<PREFIX>_USER`, `_PASSWORD`, `_CONNECT_STRING` (or `_HOST` + `_SERVICE` [+ `_PORT`, default 1521]), and the optional integers `_POOL_MIN`, `_POOL_MAX`, `_POOL_INCREMENT`, `_QUEUE_MAX`, `_QUEUE_TIMEOUT`, `_POOL_TIMEOUT`, `_CONNECT_TIMEOUT`, `_POOL_PING_INTERVAL`, `_STMT_CACHE_SIZE`, `_CALL_TIMEOUT`, `_EXPIRE_TIME`. Process-wide it also reads `MIRA_DRIVER_MODE` and `MIRA_DRIVER_LIB_DIR`. Defaults: `{ pools: { appDb: "MIRA_DB" }, env: process.env }`. A blank value counts as unset; a non-numeric value throws [d.ts:config/fromEnv].
- `buildSimpleConnectString(host, port, service)` builds `host:port/service`. `buildTNSConnectString(host, port, sid)` builds a TNS descriptor by SID with LOAD_BALANCE and SELECT failover (180 retries, 5 s apart). Both validate host, port (1–65535) and service/SID [d.ts:config/connectString, CHG 3.1.0].
- `configureDriver(options?)` must run before the first pool. `initDriver() → { mode: "thin" | "thick", clientVersion? }` initialises now (fail fast); it throws in `"thick"` mode when the client cannot load [d.ts:driver/oracle].
- `setLogger(logger | false | null)` sets the process-wide sink; `null` restores the console default. Throws `TypeError` for a non-logger [d.ts:shared/log].

#### Gotchas
- **Thick mode thread pool:** set `UV_THREADPOOL_SIZE` ≥ the sum of every pool's `poolMax` + 3 per pool + 2, **in the environment before start**. Too few threads can hang the process with no error [README §Thin or Thick mode].
- **Session time zone** = the process's zone (region in Thin, UTC offset in Thick). In Thick mode in a daylight-saving zone, run on `TZ=UTC`. Known limitation (3.1.x): a `Date` in the repeated hour when clocks go back can read back one hour off [README, CHG 3.1.0].
- Pool defaults (10/50/40) differ from the old wrapper's 2.x env defaults (5/20/40). Set sizes explicitly [MIG §9].
- A compiled `bun build --compile` exe needs `driver.binaryDir` and its own `.env` loading [MIG §7].
- Native JSON type needs Thin mode or Oracle Client 21c+ (`ORA-40569` on a 19c client) [README §JSON Columns].

Verified example (README §Several pools):
```ts
const mira = createMira({
  pools: {
    appDb:     { user: "APP", password: appSecret, connectString: "db-host:1521/APP", poolMax: 20, queueMax: 40 },
    appDbBulk: { user: "APP", password: appSecret, connectString: "db-host:1521/APP", poolMin: 1, poolMax: 6, queueTimeout: 30000 },
  },
  defaultPool: "appDb",
});
await mira.transaction("appDbBulk").withReadOnlyTransaction(async (s) => s.collection("ORDERS").countDocuments());
```

### 4.D `references/collections-and-crud.md`

#### `new OracleCollection(tableName, db, _conn?)` [d.ts:core/OracleCollection]
Creates a table reference; no query runs. `_conn` is internal (set by `Session.collection()`). `.untyped` returns the collection itself with the 2.0 untyped signatures. Every method below runs standalone (borrowing a pooled connection and auto-committing writes) or, when obtained via `session.collection()`, on the session's connection inside its transaction.

#### Reads

| Method | Signature | Behaviour / gotchas |
| --- | --- | --- |
| `find` | `(filter?, options?: { sort, limit, skip, projection, forUpdate, sample: { percentage, seed? }, asOf: { scn? \| timestamp? } }) → QueryBuilder` | Lazy. `sample` adds `SAMPLE`; `asOf` adds flashback `AS OF` [d.ts:core/QueryBuilder `QueryBuilderOptions`] |
| `findOne<T>` | `(filter, _options?) → Promise<T \| null>` | `FETCH FIRST 1 ROW ONLY`; `_options` unused |
| `countDocuments` | `(filter?) → Promise<number>` | |
| `estimatedDocumentCount` | `() → Promise<number>` | Reads optimizer stats: `SELECT NUM_ROWS FROM USER_TABLES WHERE TABLE_NAME = UPPER(:name)`. Returns **0** when stats were never gathered (NULL) or the table is not in the user's schema / has a mixed-case name. Exact only right after `DBMS_STATS.GATHER_TABLE_STATS` [src:core/OracleCollection:697-709, test:integration/collection:48, test:unit/errorPaths:109] |
| `distinct` | `(field, filter?) → Promise<unknown[]>` | |
| `aggregate` | `(pipeline) → Promise<Record<string, unknown>[]> & { _buildSQL() }` | see aggregation.md |

#### `QueryBuilder` chain (returns `this`) [d.ts:core/QueryBuilder]
- `sort(spec)`: `{ COL: 1 | -1 }` or `{ COL: { order: 1 | -1, nulls: "first" | "last" } }`.
- `limit(n, { withTies? })`: `withTies` gives `FETCH FIRST n ROWS WITH TIES` and needs a `sort()` (otherwise it throws).
- `skip(n)` gives `OFFSET n ROWS`.
- `project(spec)`: include `{A: 1}` or exclude `{B: 0}`. It also accepts `{ X: { $subquery: { collection, fn, filter, field? } } }`, a scalar subquery where `fn` is count, sum, avg, min or max [README §Subquery Operators, d.ts:pipeline/subqueryBuilder].
- `after(cursor)`: keyset paging; see pagination.md.
- `forUpdate(mode)`: `true`, `"nowait"`, `"skip locked"`, or `{ of?: string[]; wait?: number; nowait?: boolean; skipLocked?: boolean }` (at most one of `wait`, `nowait`, `skipLocked`). With limit, skip, next or hasNext, the page is chosen in a ROWID subquery, because Oracle rejects `FETCH FIRST` + `FOR UPDATE` (ORA-02014). With `skip locked` a page may return fewer rows than the limit.
- `include(name, { where, sort, limit })`: typed relations only (joins-and-lookup.md).

Terminals, each of which seals the builder: `toArray<T>()`, `next<T>()` (first row or `null`), `hasNext()`, `count()` (ignores sort, limit and skip), `forEach(fn)` (streamed), `[Symbol.asyncIterator]` (`for await`), `explain()` (SQL string, not run), and `then` (so `await T.find(f)` behaves like `toArray()`). A Promise value inside a filter is awaited before the SQL is built (`_resolveFilterPromises`).

#### Writes

| Method | Signature (returns) | Behaviour / gotchas |
| --- | --- | --- |
| `insertOne` | `(doc, { returning?: string[] }) → { acknowledged, insertedId, returning? }` | `RETURNING` reads back generated values |
| `insertMany` | `(docs, { returning?, batchErrors? }) → { acknowledged, insertedCount, insertedIds, returning?, batchErrors?: {offset, message}[] }` | One transaction via `executeMany`. **The first document's keys define the columns.** `returning` defaults to `["ID"]`. Pass `[]` for tables without a returnable key. `batchErrors` is mutually exclusive with a non-empty `returning`. Skips `RETURNING` when every doc supplies a safe-integer `ID` and the table checks out (own schema, `NUMBER` ID with no scale, no insert trigger) [d.ts JSDoc, CHG 3.1.0] |
| `updateOne` | `(filter, update, { upsert?, returning? }) → { acknowledged, matchedCount, modifiedCount, upsertedCount?, returning? }` | Exactly one row via a ROWID subquery |
| `updateMany` | `(filter, update, { returning? }) → { …, returning?: [] }` | `returning` values come back as strings |
| `replaceOne` | `(filter, replacement, _options?) → { acknowledged, matchedCount, modifiedCount }` | Replaces every column except ID |
| `deleteOne` | `(filter, { returning? }) → { acknowledged, deletedCount, returning? }` | One row via ROWID |
| `deleteMany` | `(filter, { limit?, returning? }) → { acknowledged, deletedCount, returning? }` | `limit` gives batch purges. `{}` deletes all rows |
| `findOneAndUpdate<T>` | `(filter, update, { returnDocument?: "before" \| "after" }) → T \| null` | Default `"before"`; changes one row |
| `findOneAndDelete<T>` | `(filter) → T \| null` | |
| `findOneAndReplace<T>` | `(filter, replacement, { returnDocument? }) → T \| null` | Default `"before"` |
| `bulkWrite` | `(ops: BulkWriteOp[]) → { acknowledged, results }` | Ops: `insertOne{document}`, `updateOne{filter, update, options?}`, `updateMany{…}`, `deleteOne{filter, options?}`, `deleteMany{filter}`, `replaceOne{filter, replacement, options?}`. One transaction; joins a session's transaction [CHG 2.0.0] |
| `drop` | `() → { acknowledged }` | `DROP TABLE … CASCADE CONSTRAINTS`. Irreversible |

#### Upsert / merge
- `merge(sourceData, { localField, foreignField }, { whenMatched?: Update, whenNotMatched?: "insert", whenMatchedDelete?: Filter }) → { acknowledged }` runs `MERGE … USING DUAL` [d.ts].
- `mergeFrom(sourceTable: string, { localField, foreignField }, { whenMatched?: { $set } }) → { acknowledged }`. **Positional args, and no `whenNotMatched`**. `$set` values may reference the source as `"$src.COL"` [d.ts, src:core/OracleCollection]. **Drift:** README §MERGE shows `mergeFrom({ sourceTable, on, whenMatched, whenNotMatched })`, which does not match the code.

#### Indexes [d.ts]
`createIndex(fields, { name?, unique?, type?: "bitmap" | string }) → { acknowledged, indexName }` · `createIndexes([{ fields, options }])` · `dropIndex(name)` · `dropIndexes()` (all non-PK) · `getIndexes() → [{ indexName, columns, unique, type }]` · `reIndex()` (rebuild all).

#### Oracle-only collection methods
`connectBy(spec)`, `pivot(spec)`, `unpivot(spec)` (see ctes-and-hierarchies.md and aggregation.md), `insertFromQuery`, `updateFromJoin` (bulk-operations.md, joins-and-lookup.md), and the statics `union`, `intersect` and `minus` (set-operations.md).

Tested example (locks inside a transaction) [test:integration/query:231-239]:
```ts
await tx.withTransaction(async (s) => {
    const locked = await s.collection(E).find({ ID: 1 }).forUpdate("nowait").limit(1).toArray();   // 1 row, locked
    await expect(emp.find({ ID: 1 }).forUpdate("nowait").toArray()).rejects.toThrow(/ORA-00054/); // another session: busy
    const skipped = await emp.find({ ID: { $in: [1, 2] } }).forUpdate("skip locked").toArray();    // → only ID 2
});
```
Work-queue pattern (`sort` + `limit(1)` + `skip locked` hands each worker the next free row and locks only that row) [test:integration/defects:143-158].

### 4.E `references/filters.md`

Filters compile to a `WHERE` clause with binds named `where_<col>_<n>`, using a per-call counter that is safe under concurrency [d.ts:parsers/filterParser]. Sibling keys are joined with `AND`.

**Field operators** [README §Operator Reference, src:parsers/filterParser]

| Operator | SQL | Notes |
| --- | --- | --- |
| `{ COL: v }` / `$eq` | `=` | `null` gives `IS NULL` |
| `$ne` | `<>` | `null` gives `IS NOT NULL` |
| `$gt` `$gte` `$lt` `$lte` | `> >= < <=` | |
| `$in` | `IN (…)` | `[]` gives `1=0`. ≤ 1000 values: padded to power-of-two lengths for cursor reuse [CHG 3.1.0]. > 1000 values: one collection bind `IN (SELECT COLUMN_VALUE FROM TABLE(:b))` using `SYS.ODCINUMBERLIST` / `ODCIDATELIST` / `ODCIVARCHAR2LIST`, falling back to OR'd groups of 1000 for mixed types or strings > 4000 bytes (ORA-01795 cap) |
| `$nin` | `NOT IN (…)` | `[]` gives `1=1`; same large-list handling, AND'd groups |
| `$between` / `$notBetween` | `[NOT] BETWEEN :a AND :b` | value `[a, b]` |
| `$exists: true \| false` | `IS NOT NULL` / `IS NULL` | field level |
| `$like` | `LIKE :p` | |
| `$regex` (+ sibling `$options`, e.g. `"i"`) | `REGEXP_LIKE(col, :p[, :opts])` | |
| `$not` | `NOT (…)` | field level too (typed `FieldOperators.$not`) |
| `$case` + `$else` | field = `CASE WHEN … THEN … ELSE … END` | README §Special Filter Operators |
| `$coalesce: ["$a", "$b", lit]` | field = `COALESCE(…)` | `"$col"` is a column, anything else is a bound value |
| `$nullif: [col, value]` | field = `NULLIF(col, value)` | |
| `$inSelect` | `IN (subquery)` | accepts a `QueryBuilder` (its binds are renamed), an array (acts like `$in`), or a `sql` statement. **A plain string is refused** [CHG 3.1.0] |
| `$gtAny` `$gteAny` `$ltAny` `$lteAny` / `$gtAll` `$gteAll` `$ltAll` `$lteAll` | `> ANY (SELECT field FROM collection)` etc. | runtime operand is `{ collection, field }` [src:parsers/filterParser]. **Drift:** typed `FieldOperators` declares `ReadonlyArray<…>` [d.ts:typed/table] |
| `$subquery` | correlated scalar subquery `(SELECT AGG(field) FROM collection WHERE k = t0.outer)` with `{ collection, field?, aggregate?: "$avg" \| "$sum" \| "$min" \| "$max" \| "$count", where: { k: "$outer.col" \| value } }` | **Use it as a comparison operand:** `{ SAL: { $gt: { $subquery: { collection: "E", aggregate: "$avg", field: "SAL", where: { DEPT: "$outer.DEPT" } } } } }` → `"SAL" > (SELECT AVG("SAL") FROM "E" WHERE "DEPT" = t0."DEPT")`; literal `where` values are bound [test:unit/builders:185-190, test:integration/query:83]. `aggregate` is allow-listed (unknown → throws) [test:unit/builders:718]. **Do not** write the bare form `{ SAL: { $subquery: … } }`: it emits `WHERE (SELECT * FROM "E")`, not a predicate (finding M-07). The **projection** `$subquery` is a different shape: `{ collection, fn: "count"\|"sum"\|"avg"\|"min"\|"max", field?, filter: { k: "$OUTER_COL" \| literal } }` [test:unit/builders:759-770, test:integration/query:67] |
| `$now` (as a value) | DB wall clock: `{ $now: true }` or `{ $now: { minus \| plus: { days?, hours?, minutes?, seconds? }, withTimeZone?: true } }` | e.g. `{ LAST_SEEN: { $gte: { $now: { minus: { minutes: 30 } } } } }`. Amounts must be finite and non-negative; unknown keys or units throw `TypeError` [src:parsers/filterParser `_nowExpr`] |

**Logical / top-level** [README]
- `$and: [...]`, `$or: [...]`, `$nor: [...]` (gives `NOT (a OR b)`), `$not: {...}`.
- `$exists: { collection, match: { FK: "$PK" } }` gives `EXISTS (SELECT 1 …)`. `$notExists` is the same with `NOT`. `"$col"` in `match` refers to the outer row.

**JSON-column paths** [README §JSON Columns]: a key containing a dot is **always** a JSON path (`"PREFS.addr.city"`). Supported on a path: `$eq $ne $gt $gte $lt $lte $in $nin $between $exists`, `null`, and `$elemMatch` (gives `JSON_EXISTS`; takes element fields, or operators on plain elements). The comparison type follows the given value (`JSON_VALUE … RETURNING NUMBER | TIMESTAMP WITH TIME ZONE | VARCHAR2`). A column whose name contains a dot cannot be filtered by name.

**Limits** [CHG 3.1.0, src:shared/utils]: nesting deeper than 100 levels, more than 100,000 nodes, or self-reference raise `RangeError`. Unknown operators throw [CHG 2.0.0].

**`sanitizeFilter(input) → Record<string, string | number | boolean | bigint | Date | null>`** keeps plain values as equality. It **throws `TypeError`** for any operator, nested object, list, a `__proto__`/`constructor` key, a field name outside 1–128 characters, or a non-plain input object. `null` or `undefined` input returns `{}` [d.ts:parsers/filterParser, src:parsers/filterParser, CHG 3.1.0]. Map that `TypeError` to a 400 at the HTTP layer.

**`parseFilter(filter, tableAlias?, _counter?) → { whereClause, binds }`**: standalone builder. `whereClause` includes the word `WHERE`, or is `""` for an empty filter.

Verified example (README §Filters from request input):
```ts
await users.find({ ...sanitizeFilter(req.query), tenantId: user.tenantId }).toArray();
```
Tested: `$ne`, `$or`, `$gtAny` and arrays from parsed JSON are refused with a `TypeError` naming `sanitizeFilter`; plain equality passes [test:security/security:179-184].
Tested example [test:security/security:174]:
```ts
await users.find({ ID: { $inSelect: sql`SELECT "ID" FROM ${sql.ident(U)} WHERE "NAME" = ${"Juan"}` } }).toArray();
```
Also tested: `$exists` / `$notExists` with `{ collection, match: { FK: "$OUTER_COL" } }`, and `$inSelect` with a `QueryBuilder` or an array (e.g. `await orders.distinct("USER_ID")`) all agree [test:integration/query:73-81].

### 4.F `references/updates.md`

Updates compile to a `SET` clause with binds named `upd_<col>_<n>` [d.ts:parsers/updateParser].

| Operator | SQL | Notes |
| --- | --- | --- |
| `$set` | `col = :v` | |
| `$unset` | `col = NULL` | value `1`, `true` or `""` |
| `$inc` | `col = col + :v` | |
| `$mul` | `col = col * :v` | |
| `$min` / `$max` | `LEAST(col, :v)` / `GREATEST(col, :v)` | |
| `$currentDate: { C: true }` | `SYSDATE` | `{ C: { $type: "timestamp" } }` gives `SYSTIMESTAMP` (keeps fractions); `"date"` gives `SYSDATE` |
| `$push` (JSON column) | rebuilds the array via `JSON_TABLE` | value or `{ $each: [...] }`. A key with no dot works on a column holding an array |
| `$pull` (JSON column) | rebuilds the array | value or `{ $in: [...] }`; pulling everything leaves `[]` |
| `$set` / `$unset` on `"COL.a.b"` | one `JSON_MERGEPATCH` per column; missing objects are created | `$set` of `null` on a path is **refused** (merge-patch would delete): use `$unset`. Paths through an array index cannot be updated |
| `$rename` | — | **throws** ("not supported by Oracle"). **Drift:** the typed `Update` type still declares `$rename` [d.ts:typed/table] |

Unknown operators and an empty update throw [d.ts:parsers/updateParser]. Several operators combine in one call.

`parseUpdate(update) → { setClause, binds }` is the standalone builder.

Money: bind a money value as its fixed-scale **string** so it never passes through a JS double; `t.money()` reads as `string` and accepts `string | number` [README §Typed Tables, d.ts:typed/columns]. `convertTypes` is fenced off money in its own source comment [src:shared/utils:60].

Typed tables: `t.updatedAt()` is set on every update unless the update sets it, and `t.version()` gets `$inc` [README §Timestamps, §Optimistic Locking].

Verified example (README §Update Operators):
```ts
await users.updateOne({ id: 1 }, { $set: { status: "premium" }, $inc: { loginCount: 1 }, $currentDate: { updatedAt: true } });
```

### 4.G `references/aggregation.md`

`T.aggregate(pipeline)` returns a thenable, `Promise<Record<string, unknown>[]>`, that also has `_buildSQL() → { sql, binds }`. Each stage becomes one CTE (`WITH "stage_0" AS (…), …`) [d.ts:core/OracleCollection, d.ts:pipeline/aggregatePipeline]. Unknown stages throw [CHG 2.0.0].

**Read first: naming rules** (all verified in src:pipeline/aggregatePipeline)
1. Output aliases created by `$group` accumulators, `$group._id` objects, `$project`/`$addFields` renames and expressions, `$count`, `$bucket.output` and `GROUPING_<col>` flags are **upper-cased** (`alias.toUpperCase()`).
2. Pipeline `$sort` upper-cases every key (`_buildSortString`). Sorting on a lower-case stored column inside a pipeline therefore targets the wrong identifier.
3. `$group: { _id: "$COL" }` (string) selects and groups by `"COL"`, so the output column is **`COL`, not `_id`**; sorting or matching on `_id` afterwards is ORA-00904 [src:pipeline/aggregatePipeline `_buildGroup`, test:unit/builders:296-301 (`SELECT "R", SUM("AMT") AS "TOTAL" … GROUP BY "R"`), test:integration/query:298 (`$merge` on `REGION` after `_id: "$REGION"`)].
4. `$project: { COL: 1 }` keeps the column's own case.
5. After a `$group`, results and later stages see the UPPERCASE aliases. Two cases differ:
   - `$having` keys must be spelled **exactly as in the `$group` spec** (lookup `aliasToExpr[col]` is case-sensitive and substitutes the aggregate expression). Any other key falls back to the quoted upper-cased name, which HAVING cannot resolve as an alias. Simplest: write `$group` aliases in UPPERCASE and use the same spelling everywhere.
   - A later `$match` may use either case for a computed alias: `_alignToAliases` upper-cases a key whose upper-case form is a known computed alias. Pipeline `$sort` upper-cases keys anyway.
6. The `"$"` prefix means "column value". A bare string is a literal and is always bound. `$literal` forces a literal even when it starts with `$`.

**Stages** (authority: the `case "$…"` list in src:pipeline/aggregatePipeline)

| Stage | Shape | SQL / behaviour |
| --- | --- | --- |
| `$match` | filter (filters.md) | `WHERE` |
| `$group` | `{ _id: null \| "$COL" \| { ALIAS: "$COL", … } \| { $rollup \| $cube: [cols], grouping?: true } \| { $groupingSets: [[…], […], []] , grouping? }, ALIAS: accumulator, … }` | `GROUP BY`; `grouping: true` adds `GROUPING_<COL>` (1 on subtotal rows) |
| `$having` | filter on group aliases | Must directly follow a `$group`. A pre-scan attaches it to that stage: it **mutates the pipeline array** (sets `_having` on the previous stage object), so do not reuse a pipeline array whose `$having` you change |
| `$project` | `{ COL: 1 \| 0, ALIAS: "$COL" \| expr }` | `SELECT` list |
| `$addFields` | `{ ALIAS: expr \| { $window } }` | `SELECT *, …` |
| `$sort` | `{ COL: 1 \| -1 \| { order, nulls } }` | `ORDER BY` (keys upper-cased) |
| `$limit` | `n` or `{ n, withTies: true }` (right after `$sort`) | `FETCH FIRST` |
| `$skip` | `n` | `OFFSET` |
| `$count` | `"NAME"` | `SELECT COUNT(*) AS "NAME"` (upper-cased) |
| `$bucket` | `{ groupBy: "$COL", boundaries: [b0, b1, …], default?: label, output?: { ALIAS: acc } }` | `CASE WHEN col >= :lo AND col < :hi THEN :label … ELSE :default END AS bucket`. With numeric boundaries and a `default`, labels become strings (avoids ORA-00932) |
| `$lookup` | joins-and-lookup.md | `JOIN` |
| `$lateralJoin` | `{ subquery: QueryBuilder, as, outer?: true }` | `FROM prev, LATERAL (sub) alias`; with `outer: true`, `OUTER APPLY (sub) alias` [src:pipeline/aggregatePipeline] |
| `$connectBy` | `{ connectBy: { CHILD: "$PRIOR PARENT" }, root?: "COL", … }` | CONNECT BY over the rows so far |
| `$jsonTable` | `{ column, path, columns: { NAME: "path" \| { path, type } }, ordinality?: "POS", outer?: true }` | one row per array element; `"$"` = the element; `type`: `NUMBER[(p[,s])]`, `VARCHAR2(n)` (default 4000), `DATE`, `TIMESTAMP[(n)] [WITH TIME ZONE]`, `CLOB`, `JSON` |
| `$matchRecognize` | window-functions.md | `MATCH_RECOGNIZE` |
| `$facet` | `{ NAME: pipeline, … }` | Each facet is a sub-pipeline. The result is **`UNION ALL` of rows tagged with a `facet_name` column**, not one document. The name is inlined as a quoted literal (`'` escaped). Facets are `UNION ALL`ed, so **every facet must return the same column count and compatible types**, or Oracle raises ORA-01789 / ORA-01790; Mira does not check this up front [src:pipeline/aggregatePipeline:408-426, RESEARCH Q-P9]. Tested facets all end in `$count` so they line up [test:integration/query:287, test:unit/builders:566-582] |
| `$replaceRoot` | `{ newRoot: "$ALIAS" }` | `SELECT "ALIAS".* FROM prev`; `"$"` passes the root through |
| `$unwind` | any | **No-op passthrough.** Use `$jsonTable` for JSON arrays |
| `$out` | `"TABLE"` | `INSERT INTO "TABLE" SELECT …` |
| `$merge` | `{ into, on: { TARGET_COL: "SRC_COL" }, fields: [cols], whenMatched?: "merge" \| "keepExisting", whenNotMatched?: "insert" \| "discard" }` | Must be the **last** stage. `fields` is required. Defaults are `merge` and `insert`; ON columns are not updated (ORA-38104) |

`$lookup` and `$facet` sub-pipelines are hoisted into the outer `WITH` (Oracle refuses nested `WITH`, ORA-32034). `$merge` and `$out` are not allowed inside them [README §Joins and Trees].

**Accumulators** (inside `$group`; most also work in `$bucket.output`)

| Op | SQL | Notes |
| --- | --- | --- |
| `$sum` | `SUM(x)` | `{ $sum: 1 }` counts rows [test:reliability/concurrency:355, test:reliability/soak:240] |
| `$avg` `$min` `$max` | `AVG/MIN/MAX` | with a **list**, `$min`/`$max` become `LEAST`/`GREATEST` over row values |
| `$count` | `COUNT(*)` / `COUNT(x)` | `{ $count: "*" }` |
| `$first` / `$last` | **`MIN(x)` / `MAX(x)`** | not order-based |
| `$countDistinct` | `COUNT(DISTINCT x)` | |
| `$median` | `MEDIAN(x)` | |
| `$stdDevPop` / `$stdDevSamp` | `STDDEV_POP` / `STDDEV_SAMP` | |
| `$percentile` | `PERCENTILE_CONT` / `PERCENTILE_DISC` | `{ input, p: 0.9 \| [0.1, 0.9], method?: "continuous" \| "discrete" }`; a list gives a JS array |
| `$push` | `JSON_ARRAYAGG(… RETURNING CLOB)` | gives a JS array; keeps NULLs; `{ input, orderBy }` |
| `$addToSet` | as `$push`, de-duplicated in JS | 19c has no `JSON_ARRAYAGG(DISTINCT)` |
| `$listAgg` | `LISTAGG(x, sep) WITHIN GROUP (…)` | `{ input, separator?: "," (bound), distinct?, orderBy? }`; limited by VARCHAR2 (4000 bytes unless `MAX_STRING_SIZE = EXTENDED`) |

`$push`/`$addToSet` arrays are parsed only in the final output. A later stage that renames or recomputes the column receives JSON text. Numbers inside them are JS numbers, so money loses exactness there [README §Statistics and lists].

**Expressions** (in `$project`, `$addFields`, accumulators and conditions; any argument may itself be an expression) [README §Aggregate Expressions, js case list]
- Arithmetic: `$add`, `$subtract`, `$mul`, `$divide`, `$mod`, `$abs`, `$ceil`, `$floor`, `$round: [x, places]`, `$trunc: [x, places]`.
- String: `$concat: [...]` (`||`), `$toUpper`, `$toLower`, `$substr: [x, start, len]`.
- Null: `$ifNull: [x, fallback]` (`COALESCE`).
- Conditional: `$cond: { if, then, else }`, `$switch: { branches: [{ case, then }], default }`. Conditions compare two operands (`{ $gt: ["$A", "$B"] }`), combine with `$and`, `$or`, `$not`, and `{ $eq: ["$x", null] }` is `IS NULL`. The filter form `{ COL: { $gte: 90 } }` still works.
- Dates: `$dateToString: { format, date }` (`TO_CHAR`); `$dateDiff: { startDate, endDate, unit: day | week | month | quarter | year }`; `$dateAdd: { startDate, unit, amount }` (`second` … `year`); `$dateTrunc: { date, unit: year | quarter | month | week | day | hour | minute }`; `$lastDayOfMonth`, `$year`, `$month`, `$dayOfMonth`.
- JSON: `$size` compiles to `JSON_VALUE(col, '$.size()' RETURNING NUMBER)`, the 19c item method; it works on 19c and later [src:pipeline/aggregatePipeline:845-847, test:integration/defects:253 counts `["a","b","c"]` → 3 and `[]` → 0]. The file-header comment still says `JSON_ARRAY_LENGTH` (finding M-12).
- Other: `$literal`, `$window` (window-functions.md), `$prev` / `$next` (only in `$matchRecognize.define`).
- A non-column, non-expression object (e.g. one with a custom `toString`) or a non-finite number is refused with `TypeError` [CHG 3.1.0].

**PIVOT / UNPIVOT** (collection methods, not stages) [d.ts:advanced/oracleAdvanced]
- `T.pivot({ value: { $sum: "$AMOUNT" }, pivotOn: "QUARTER", pivotValues: ["Q1", "Q2"], groupBy: "REGION" })`. **`pivotValues` are inlined into `PIVOT IN (…)` with `'` doubled, not bound.** Use trusted values only.
- `T.unpivot({ valueColumn, nameColumn, columns: [...], includeNulls?: false })`.
- `buildPivot(table, spec)` / `buildUnpivot(table, spec)` return `{ sql, binds }`.

**Standalone builders**: `buildAggregateSQL(tableName, pipeline, db, …) → { sql, binds, arrays? }`; `compileExpression` is internal (not exported from [idx]).

Tested example: generated SQL, including the upper-cased aliases [test:unit/builders:296-301]:
```ts
buildAggregateSQL("T", [{ $match: { S: "x" } }, { $group: { _id: "$R", total: { $sum: "$AMT" }, n: { $count: "*" } } }, { $sort: { total: -1 } }, { $limit: 5 }], {});
// WITH "stage_0" AS (SELECT * FROM "T" WHERE "S" = :where_S_0),
//      "stage_1" AS (SELECT "R", SUM("AMT") AS "TOTAL", COUNT(*) AS "N" FROM "stage_0" GROUP BY "R"),
//      "stage_2" AS (SELECT * FROM "stage_1" ORDER BY "TOTAL" DESC)
// SELECT * FROM "stage_2" FETCH FIRST 5 ROWS ONLY
```
Tested: `$match` after `$group` finds a lower-case alias [test:integration/defects:259]; `$having` on the alias as written, unknown operator becomes `=` (finding M-13) [test:unit/builders:330-342].
Verified example (README §Advanced Grouping):
```js
await sales.aggregate([{ $group: { _id: { $rollup: ["region", "product"] }, total: { $sum: "$amount" } } }]);
```

### 4.H `references/joins-and-lookup.md`

**`$lookup`** [README §$lookup, d.ts:joins/joinBuilder]
```ts
{ $lookup: {
    from: "TABLE",                 // or the source of `pipeline`
    localField: "L_COL", foreignField: "R_COL",
    as?: "alias",                  // defaults to `from`
    joinType?: "left" | "right" | "inner" | "full" | "cross" | "self" | "natural",   // default "left"
    on?: [{ localField, foreignField }, …],   // multi-condition join
    select?: ["R_COL_1", …],       // columns from the RIGHT side only; left side is always all columns
    pipeline?: [ …stages… ],       // join the RESULT of a pipeline on `from` (e.g. per-key totals)
} }
```
- Without `select`, the SQL is `SELECT left.*, right.*`. Shared column names then give **ORA-00918** when a later stage references them. Rule: whenever names overlap, list `select` [README]. Right-side columns come back **flat, under their own bare names**: `as` is only the SQL table alias (`"as".*` or `"as"."COL"`), never a nested key or a prefix [src:joins/joinBuilder:66-95]. To keep a clashing right-side column, pre-shape it with a `$lookup.pipeline` that renames it (tested: grouped `TOTAL`/`N` selected via `select: ["TOTAL", "N"]`) [test:integration/joins:51-59]. `joinType: "self"` ignores the source and earlier stages; `cross` and `natural` ignore `select` [src:joins/joinBuilder:84-90] (finding M-11).
- `pipeline` results carry UPPERCASE aliases, so select them in UPPERCASE (`select: ["PAID"]`) [README example + naming rules in 4.G].
- Unknown join types throw [CHG 2.0.0].
- `buildJoinSQL(source, lookup) → string` is the standalone builder.

Verified example (README §select):
```js
{ $lookup: { from: "T_USER_PROFILES", localField: "USERID", foreignField: "USERID", as: "pi", joinType: "left", select: ["EMAILADDRESS"] } }
```

**`$lateralJoin`**: `{ subquery: rates.find({ CCY: "$outer.CCY", RDATE: { $lte: "$outer.IDATE" } }).sort({ RDATE: -1 }).limit(1), as: "r", outer: true }`. `"$outer.X"` refers to the outer row; `outer: true` keeps outer rows with no match [README §Joins and Trees].

**Typed relations + `include()`** [README §Relations and include, d.ts:typed/relations]
- `hasMany(Target, { foreignKey, localKey? })` gives an array (`[]` when none); options `where`, `sort`, `limit`.
- `hasOne(Target, { foreignKey, localKey? })` gives the first row by `sort`, or `null`.
- `belongsTo(Target, { foreignKey, references? })` gives the row or `null`; option `where`.
- `relations(Table, { name: rel, … })` returns the same table with relations attached.
- Implemented as correlated `JSON_ARRAYAGG` / `JSON_OBJECT` subqueries in the SELECT list: one statement, no N+1. `limit` applies **per parent row**. BLOB/RAW columns are left out of included rows. **Only one level of nesting.**
- Unknown relation name: throws, listing the known ones.

**`updateFromJoin`** [d.ts]: `T.updateFromJoin({ target, join: { table, on: { localField, foreignField } }, set: { COL: "$joined.SRC_COL" | literal }, where? }) → { acknowledged, modifiedCount }`. It tries an inline view first and falls back to a correlated subquery when Oracle rejects a non-key-preserved view.

**Subquery builders** (exported; return SQL strings) [d.ts:pipeline/subqueryBuilder]: `buildScalarSubquery({ collection, fn?: "count", filter?, field? }, outerAlias = "t0")`, `buildExistsSubquery({ collection, match }, outerAlias?)`, `buildNotExistsSubquery(…)`, `buildCorrelatedSubquery({ collection, field, aggregate?: "$avg", where? }, outerAlias?)`, `buildInSelectSubquery(qb)`, `buildAnyAllSubquery({ collection, field }, comparison = "ANY")`. These return text for composing; prefer the filter/projection operators, which manage binds for you.

### 4.I `references/ctes-and-hierarchies.md`

**`withCTE(db, { NAME: QueryBuilder, … }) → CTEResult`** [d.ts:pipeline/cteBuilder]
Chain: `.from(name)`, `.join({ from, localField, foreignField, joinType? })`, `.sort()`, `.limit()`, `.skip()`. Terminal: `.toArray()`. Only one `join`. Building blocks are `QueryBuilder`s (filters keep their binds).

Tested example [test:integration/query:137-150]:
```ts
await withCTE(db, {
  ACTIVE_U: users.find({ STATUS: "active" }).project({ ID: 1, NAME: 1 }),
  BIG_O: orders.find({ AMOUNT: { $gte: 1000 } }).project({ USER_ID: 1, AMOUNT: 1 }),
}).from("ACTIVE_U").join({ from: "BIG_O", localField: "ID", foreignField: "USER_ID", joinType: "inner" })
  .sort({ AMOUNT: -1 }).limit(3).toArray();
```
Tested recursive form [test:integration/query:152-157]: `withRecursiveCTE(db, "ORG", { anchor: emp.find({ MANAGER_ID: null }), recursive: { collection: "EMP", joinOn: { MANAGER_ID: "$ORG.ID" } } }).sort({ LVL: 1, NAME: 1 })` → rows with `LVL` 1, 2, 3.

**`withRecursiveCTE(db, cteName, { anchor, recursive }) → RecursiveCTEResult`** [d.ts:pipeline/cteBuilder, README §Recursive CTEs]
- `anchor: QueryBuilder` gives the root rows.
- `recursive.collection` names the table to recurse into.
- `recursive.joinOn: { CHILD_COL: "$<cte>.PARENT_COL" }`. `{}` recurses on every row (`ON 1=1`) and **requires** `while`.
- `recursive.set?: { COL: expr }` computes per level, with `"$prior.X"` for the parent row and `"$X"` for the child row. It can compute only the anchor table's own columns.
- `recursive.while?`: a `$cond`-style condition. Recursion continues while it holds.
- Adds a `LVL` column (1 = root). Chain `.sort()`, `.limit()`, `.skip()`; terminals `.toArray<T>()` and `.aggregate(pipeline)`.
- Column list: read from `USER_TAB_COLUMNS WHERE TABLE_NAME = UPPER(:t)` to give the CTE an explicit column list (avoids ORA-01789) [src:pipeline/cteBuilder]. So the anchor table must be in **your own schema** with an **upper-case** name [src:pipeline/cteBuilder:383-392]. Through a synonym, another schema or a quoted mixed-case name the lookup returns no rows, and the builder falls back to the wildcard form with **no CTE column list** [src:pipeline/cteBuilder:329-347]: any `set` key then throws `CTE_SET_UNKNOWN_COLUMN` [src:pipeline/cteBuilder:308], and Oracle requires a column alias list for recursive `WITH` (ORA-32039). The exact Oracle error on that path is not covered by a test: **unverified** (finding M-10).
- A `joinOn` recursion keeps Oracle's cycle check: looping data stops with **ORA-32044**.

**`series(db, { start, end, step?, unit?: "day" | "week" | "month" | "quarter" | "year", as? }) → SeriesResult`**: one row per value, inclusive. Use `.toArray<T>()` or `.aggregate(pipeline)` (the series is the pipeline source) [d.ts:pipeline/seriesBuilder].

**CONNECT BY**: `T.connectBy(spec)` / `buildConnectBy(table, spec) → { sql, binds }` [d.ts:advanced/oracleAdvanced]
- `startWith?`: filter for the roots.
- `connectBy: { CHILD_COL: "$PRIOR PARENT_COL" }`. **Only this string form is implemented** [src:advanced/oracleAdvanced]. **Drift:** the JSDoc on `OracleCollection.connectBy` shows `{ prior: "id", to: "manager_id" }`.
- `orderSiblings?`, `maxLevel?`, `includeLevel?` (`LEVEL`), `includePath?` (+ `pathColumn?`, `SYS_CONNECT_BY_PATH`), `root?: "COL" | [...]` (adds `ROOT_<COL>`), `includeIsLeaf?` (`IS_LEAF`), `includeIsCycle?` (`IS_CYCLE`). `NOCYCLE` is always on.
- Stage form: `{ $connectBy: { connectBy, root } }` inside a pipeline.

Tested example [test:integration/collection:381-384]:
```ts
await emp.connectBy({ startWith: { MANAGER_ID: null }, connectBy: { MANAGER_ID: "$PRIOR ID" }, includeLevel: true, orderSiblings: { NAME: 1 }, maxLevel: 2 });
// → CEO (LEVEL 1), CFO, CTO
```
Also tested: `root: "NAME"`, `includeIsLeaf`, `includePath` + `pathColumn`, `includeIsCycle` [test:integration/patterns:76-95]. Always use the `"$PRIOR col"` form (finding M-02).

### 4.J `references/window-functions.md`

`{ $addFields: { ALIAS: { $window: spec } } }`; `buildWindowExpr(spec, bind?) → string` [d.ts:pipeline/windowFunctions].

| `spec` key | Meaning |
| --- | --- |
| `fn` | `ROW_NUMBER`, `RANK`, `DENSE_RANK`, `NTILE`, `LAG`, `LEAD`, `FIRST_VALUE`, `LAST_VALUE`, `NTH_VALUE`, `SUM`, `AVG`, `COUNT`, `MIN`, `MAX`, `RATIO_TO_REPORT`, `CUME_DIST`, `PERCENT_RANK` [README table] |
| `field` | column operated on (not needed for ranking functions) |
| `partitionBy` | column or column array |
| `orderBy` | `{ COL: 1 \| -1 \| { order, nulls } }` |
| `offset` | LAG/LEAD, default 1 |
| `n` | NTILE buckets (default 4) / NTH_VALUE position |
| `frame` | must match `ROWS\|RANGE <bound>` or `ROWS\|RANGE BETWEEN <bound> AND <bound>`, where a bound is `UNBOUNDED PRECEDING\|FOLLOWING`, `CURRENT ROW` or `n PRECEDING\|FOLLOWING`. Anything else throws `TypeError` [src:pipeline/windowFunctions] |
| `default` | LAG/LEAD out-of-partition value. Numbers and null are literals; strings and dates are bound |
| `ignoreNulls` | LAG/LEAD/FIRST_VALUE/LAST_VALUE/NTH_VALUE |

`RATIO_TO_REPORT` takes `partitionBy` only: `orderBy` or `frame` throws. Options are allow-listed or integer-only [CHG 2.0.0].

Tested example [test:integration/statistics:127-135]: `{ $addFields: { W: { $window: { fn: "LAG", field: "SCORE", orderBy: { ID: 1 }, default: 0 } } } }`, and `LEAD` with `offset: 2, default: "-"`.

Verified example (README §Window / Analytic Functions):
```js
{ $addFields: {
    rank: { $window: { fn: "RANK", partitionBy: "region", orderBy: { amount: -1 } } },
    runningTotal: { $window: { fn: "SUM", field: "amount", partitionBy: "customerId", orderBy: { date: 1 } } },
    movingAvg: { $window: { fn: "AVG", field: "amount", orderBy: { date: 1 }, frame: "ROWS BETWEEN 2 PRECEDING AND CURRENT ROW" } },
} }
```

**`$matchRecognize`** [README §Row Pattern Matching]: `{ partitionBy: [...], orderBy: {...}, measures: { NAME: { $first | $last | $sum | $min | $max | $avg | $count: "$COL" | "$VAR.COL" } | { $classifier } | { $matchNumber } }, pattern: "A B+", define: { VAR: condition }, rowsPerMatch?: "one" | "all", afterMatch?: "pastLastRow" | "nextRow" }`. The pattern allows variable names, quantifiers `* + ? {n,m}`, `( )`, `|`, `^`, `$`. Every variable must be defined; anything else is refused before SQL is built. `define` values are bound. `$prev` / `$next` (`"$COL"` or `["$COL", n]`) look at neighbouring rows; `true` matches any row. Measures `$classifier` and `$matchNumber` take `true`: `{ CLS: { $classifier: true }, MNO: { $matchNumber: true } }` → `CLASSIFIER()` / `MATCH_NUMBER()`; any other measure op throws [src:pipeline/aggregatePipeline:1199-1202, test:integration/patterns:59, test:unit/builders:439].

### 4.K `references/set-operations.md`

`OracleCollection.union(qb1, qb2, { all?: true })`, `.intersect(qb1, qb2)`, `.minus(qb1, qb2)` return a `SetResultBuilder` [d.ts:core/OracleCollection, d.ts:joins/setOperations].
- Chain `.sort()`, `.limit()`, `.skip()`. Terminal `.toArray()`, or `await` it directly (thenable).
- **Both queries must return the same number of columns.** The constructor checks this only when **both** have a projection, and it counts only keys whose value is exactly `1` (`true` and computed columns are not counted) [src:joins/setOperations:69-79, test:unit/builders:858-859]. Without projections, two `SELECT *` from different tables pass the constructor and Oracle refuses at run time (ORA-01789). That error surfaces as a `MiraDbError` of kind `statement` whose message embeds `[SetResultBuilder.toArray] ORA-01789 …`: `toArray` wraps the driver error in a plain `Error` and runs inside `db.withConnection`, which wraps every non-operational error [src:joins/setOperations:179-196, src:driver/oracle:1879-1915].
- Binds of the second query are re-keyed automatically.
- Only two operands per call, and **no nesting**: the operands are typed `QueryBuilder`. A `SetResultBuilder` as the first operand crashes in `toArray` (it reads `qb1.db`, which a `SetResultBuilder` does not have); as the second it builds SQL but fails the type check [src:joins/setOperations:57-81,177-182]. For three or more branches use `withCTE` or the `sql` tag (finding M-09).
- Tested: `union`, `union(…, { all: true })`, `intersect`, `minus(…).sort().skip().limit()`, and a session-bound union inside a transaction [test:integration/query:159-171, test:integration/query:217].

Tested example [test:integration/query:159-171]:
```ts
const a = () => users.find({ CITY: "Manila" }).project({ NAME: 1 });
const b = () => users.find({ STATUS: "active" }).project({ NAME: 1 });
await OracleCollection.union(a(), b()).toArray();                    // distinct
await OracleCollection.union(a(), b(), { all: true }).toArray();     // duplicates kept
await OracleCollection.intersect(a(), b());                          // thenable
await OracleCollection.minus(b(), a()).sort({ NAME: 1 }).skip(0).limit(100);
```

### 4.L `references/transactions.md`

**`new Transaction(db)`** [d.ts:core/Transaction]
- `withTransaction<T>(fn: (session: Session) => T | Promise<T>) → Promise<T>`: one connection. It **commits when `fn` returns** and **rolls back when it throws**. Never commit or roll back by hand.
- `withReadOnlyTransaction<T>(fn) → Promise<T>`: issues `SET TRANSACTION READ ONLY` as the first statement (anywhere else gives ORA-01453). Every read sees the same SCN. A write inside fails with **ORA-01456**. It always ends with a rollback. A snapshot older than undo retention fails with **ORA-01555**; the caller decides what to do.

**`Session`** (not exported as a value; its type can be derived, see typescript.md)
- `collection(table) → OracleCollection` bound to the session's connection. **Use it for every statement in the transaction.** A collection built outside on `db` borrows a different connection and auto-commits.
- `execute<T>(sql, binds?, opts?) → oracledb Result<T>`: raw passthrough on the same connection, e.g. `LOCK TABLE … NOWAIT` or `SELECT SEQ.NEXTVAL FROM DUAL`. Use binds; prefer the `sql` tag (`` sql`…`.execute(session) ``), which accepts a session as target [d.ts:core/sql].
- `savepoint(name)`, `rollbackTo(name)`: partial rollback; the transaction stays active.
- `releaseSavepoint(name)` is a **no-op** (Oracle has no RELEASE SAVEPOINT).

Also: `db.withTransaction(cb)` gives a raw-connection transaction, and `mira.transaction(pool?)` is a `Transaction` on a named pool.

**Errors inside transactions** [README §Optimistic Locking, src:driver/oracle]: errors with `isOperational: true` reach the caller **with their own class**, unwrapped. That covers `MiraValidationError` (422), `MiraConcurrencyError` (409), and app errors flagged operational. Everything else becomes a `MiraDbError` (errors.md).

**Locks**: `find(f).forUpdate(mode)` inside the transaction (collections-and-crud.md). `wait: n` gives ORA-30006 on timeout; `nowait` gives ORA-00054. Locking reads never auto-commit [CHG 2.0.0].

**What is transactional**
- `insertMany`, `bulkUpdateByKeys` and `bulkWrite` join the session when called via `session.collection()`. Otherwise each opens its own transaction.
- Typed-table hooks receive `ctx`. `Table.on(ctx)` / `ctx.collection(name)` run on the same connection, so hook writes commit or roll back with the caller [README §Hooks].
- **DDL is not transactional.** Every DDL statement commits by itself [README §Migrations].

Tested example (consistent multi-table snapshot; writes refused) [test:integration/query:241-245, sim:04-backoffice:32-34]:
```ts
const snap = await new Transaction(db).withReadOnlyTransaction(async (s) => ({
    orders: await s.collection("ORDERS").countDocuments(),
    lines: await s.collection("ORDER_LINES").countDocuments(),
}));
await new Transaction(db).withReadOnlyTransaction((s) => s.collection("PROMOS").insertOne({ CODE: "X" })); // rejects ORA-01456
```
A read-only transaction started within moments of DDL on the table is refused with ORA-01466 [sim:04-backoffice:30-31].

### 4.M `references/bulk-operations.md`

| Need | API | Key facts |
| --- | --- | --- |
| many inserts | `insertMany(docs, { returning?, batchErrors? })` | One `executeMany`. The first doc's keys define the columns. When it is one statement, not in a transaction, and has no `batchErrors`, it commits with the execute (`autoCommit`) [CHG 3.1.0]. `batchErrors: true` reports `[{ offset, message }]` and inserts the rest |
| many keyed updates | `bulkUpdateByKeys(rows, { keys: [...] })` | `UPDATE T SET … WHERE K = :k` per row in one `executeMany`. Every row has the same properties; the first row defines the layout. Returns `{ acknowledged, modifiedCount }`. `keys` is the **only** option read; anything else is ignored. Throws on empty `rows`, missing/empty `keys`, or a first row with no non-key column [src:core/OracleCollection:1158-1170]. Joins the session via `session.collection()` [test:integration/query:205-221]; otherwise one auto-committed `executeMany` [test:unit/errorPaths:170-175] |
| mixed ops atomically | `bulkWrite([...])` | One transaction; typed-table hooks run per op [README §Hooks] |
| INSERT … SELECT | `insertFromQuery(targetTable, qb, { columns? })` | Excludes identity columns automatically (ORA-32795) [src:core/OracleCollection] |
| pipeline into a table | `$out: "TABLE"` / `$merge: {…}` (last) | aggregation.md |
| batch purge | `deleteMany(f, { limit: n })` in a loop | A soft-delete `deleteMany` has no `limit` [README §Soft delete] |

Very large batches: since 3.1.0, `insertMany` and `bulkUpdateByKeys` size binds with a loop (no `RangeError` on huge batches) [CHG 3.1.0]. Chunking is still the caller's choice. Real code chunks inside a transaction:

Tested example (session-bound bulk work rolls back with the transaction) [test:integration/query:205-221]:
```ts
await tx.withTransaction(async (s) => {
    const e = s.collection("EMP");
    await e.insertMany([{ ID: 120, NAME: "a" }, { ID: 121, NAME: "b" }], { returning: [] });
    await e.bulkUpdateByKeys([{ ID: 120, NAME: "A" }], { keys: ["ID"] });
    throw new Error("undo");   // everything above is rolled back
});
```
Outside a session: `bulkUpdateByKeys` over 300,000 rows in one call [test:unit/errorPaths:206]; recategorising by natural key `SKU` [sim:04-backoffice:61-62]. Chunk size remains the caller's choice.

Typed-model behaviour (hooks, validation, `updatedAt`, soft delete) does **not** apply to `merge`, `mergeFrom`, `bulkUpdateByKeys`, `updateFromJoin`, `insertFromQuery`, `connectBy`, `pivot` or raw SQL [README §Notes, d.ts:typed/model].

### 4.N `references/pagination-and-streaming.md`

- **Offset:** `.sort(s).skip(k*(p-1)).limit(k)` gives `OFFSET … FETCH FIRST`. Cost grows with the offset.
- **Keyset:** `.sort({ A: -1, ID: 1 }).after(lastRowOrKeys).limit(k)` gives `WHERE ((A < :after_0) OR (A = :after_0 AND ID > :after_1))`. Rules: every sort key must be present and non-null in the cursor; end the sort with a unique column; without `sort()` it throws [README §Keyset Paging, d.ts:core/QueryBuilder].
- **Ties:** `.limit(n, { withTies: true })` needs a `sort()`.
- **Count for a pager:** `find(f).count()` ignores sort, skip and limit.
- **Streaming:** `.forEach(fn)` or `for await (const r of qb)` holds one connection while iterating. The connection is released when the loop ends, `break`s or throws; inside a transaction the session's connection is used. With `callTimeout` set, each fetch is bounded. A consumer that stops reading is never timed out [README, CHG 3.1.0].
- Streaming waits for the stream's `close` before releasing (fixed 3.1.0).

Tested example [test:integration/queryTools:31-40] (every row once, in sort order):
```ts
let last: { ID: number; SCORE: number } | undefined;
for (;;) {
  const q = pages.find().sort({ SCORE: -1, ID: 1 }).limit(4);
  const page = await (last ? q.after(last) : q).toArray();
  if (page.length === 0) break;
  last = page[page.length - 1];
}
```
Also tested: `sort({ SCORE: { order: 1, nulls: "last" }, ID: 1 }).after({ SCORE: 3, ID: 10 })` [test:integration/queryTools:45].

### 4.O `references/performance.md`

- **See the SQL:** `qb.explain()` gives the SQL string. `T.aggregate(p)._buildSQL()` gives `{ sql, binds }`.
- **Execution plan:** `createPerformance(db).explainPlan(qbOrSql)` runs `EXPLAIN PLAN FOR …` and then `DBMS_XPLAN.DISPLAY('PLAN_TABLE', NULL, 'ALL')`, returning rows. Binds are passed in Thin mode only (Thick refuses them with ORA-01036; Thin needs them, NJS-098) [src:advanced/performanceUtils]. Needs a PLAN_TABLE (privilege errors are rewritten into a message naming the privilege).
- **Statistics:** `perf.analyze(table)` runs `DBMS_STATS.GATHER_TABLE_STATS(USER, UPPER(:tbl), CASCADE => TRUE)`.
- **Materialized views:** `perf.createMaterializedView(name, qbOrSql, { refreshMode: "fast" | "complete" | "force" (default "force"), refreshOn: "commit" | "demand" (default "demand"), buildMode: "immediate" | "deferred" (default "immediate"), orReplace: false })`. `orReplace` drops first and ignores errors. A QueryBuilder's binds are **inlined as literals** (DDL cannot bind). Also `perf.refreshMaterializedView(name, mode = "complete")` and `perf.dropMaterializedView(name)`.
- **Typing gap:** `createPerformance(db)` is declared `Record<string, unknown>` [d.ts:advanced/performanceUtils]. TS callers need a narrow local interface (typescript.md).
- **Query events:** `onQuery((e: QueryEvent) => void) → unsubscribe`. Fields: `operation` (`"execute" | "executeMany"`), `sql`, `bindCount`, `batchSize?`, `durationMs`, `rowCount?`, `rowsAffected?`, `error?`. **Bind values are never included.** It is built on node-oracledb's single trace handler and chains to an existing one (e.g. OpenTelemetry). A throwing listener is ignored [d.ts:core/events].
- **Built-in performance behaviour:** `$in` lists ≤ 1000 are padded to power-of-two lengths (cursor reuse); > 1000 use one collection bind. `insertMany` may skip `RETURNING`. The statement cache defaults to 50 per connection [CHG 3.1.0, README].
- **Optimizer hints:** Mira 3.1.1 has **no hint API** (no hint option in `src/`; the only `hint` identifier is a driver-error field in `src/driver/oracle.ts:1712-1725`). If a hint is truly required, write the statement with the `sql` tag. Whether a project allows that is a project rule (see the profile).
- **Sampling / flashback:** `find(f, { sample: { percentage, seed? } })`, `find(f, { asOf: { scn } | { timestamp } })`.

### 4.P `references/errors.md`

**`MiraDbError`** (thrown from `withConnection`, and so from every collection method) [d.ts:driver/errors, README §Errors and retries]

| Field | Meaning |
| --- | --- |
| `name` | `"MiraDbError"` |
| `kind` | `"connectivity" \| "saturation" \| "timeout" \| "statement"` |
| `code?` | Mira's own: `MIRA_CALL_TIMEOUT`, `MIRA_OUTCOME_UNKNOWN`, `MIRA_CONNECTION_DEAD`, `MIRA_ACQUIRE_TIMEOUT`, `MIRA_POOL_OPENING`, `MIRA_POOL_OPEN_TIMEOUT`, `MIRA_CREATE_DEFERRED`, `MIRA_CHECK_TIMEOUT`, `MIRA_CLOSE_TIMEOUT`, `MIRA_CIRCUIT_OPEN`. `undefined` for a plain driver error. Mira's own messages end with ` [MIRA_CODE]` |
| `outcomeUnknown` | `true`: a commit, auto-committed write, DDL or PL/SQL was cut and may have happened, so check by key before repeating. `false`: nothing was committed, so a retry is safe |
| `connectionName`, `durationMs`, `originalError` | pool, duration, and the caught error |

Classification order [src:driver/oracle `errorKind`]: an inner `MiraDbError`'s kind, then the Mira code's kind (`CODE_KIND`: every Mira code is connectivity), then a regex on the message chain: saturation (NJS-040 / NJS-076), timeout (DPI-1067 / NJS-123 / ORA-03156), connectivity, and otherwise **statement**.

**Wrapping chain** (verified in js): a collection method catches the driver error and throws `new Error("[Scope] <driver message>\nSQL: …\nBinds: <redacted description>")`. `withConnection` then wraps that into a `MiraDbError` whose message embeds it and whose `originalError` is that `Error`. **The ORA-/NJS-/DPI- code survives in the message text.** The driver's numeric `errorNum` is **not** guaranteed on `originalError` for collection-method errors. Match codes like this:
```ts
const original = (err as { originalError?: unknown }).originalError ?? err;
const text = `${(err as Error).message} ${(original as Error)?.message ?? ""}`;
if (/ORA-00001/.test(text)) { /* duplicate key */ }
```
Tested shape: a failing statement on pool `reporting` is `MiraDbError` with `kind: "statement"`, `outcomeUnknown: false`, `connectionName: "reporting"` and `ORA-00942` in `message` [sim:17-config:67-72]; `originalError.message` also carries the ORA code [test:unit/adapter:420-426]. A collection method's message names its scope: `rejects.toThrow(/bulkUpdateByKeys[\s\S]*ORA-00942/)` [test:unit/errorPaths:195]. Errors with a truthy `isOperational` are rethrown unwrapped [src:driver/oracle:1884]. **Every other error thrown inside a `withConnection` / `withTransaction` callback, including your own `TypeError` or `new Error("undo")`, is logged at `critical` and rethrown as a `MiraDbError`** whose `kind` comes from `errorKind` (a message with no connectivity/timeout/saturation marker is `statement`) and whose `originalError` is your error [src:driver/oracle:1879-1915, test:unit/adapter:1162 ("something else" → `statement`), test:unit/adapter:420-426]. The message keeps your text, so `rejects.toThrow("undo")` still matches [test:integration/query:205-220]. Give domain errors `isOperational = true` (as Mira's own `MiraValidationError` / `MiraConcurrencyError` do [src:typed/validate:40, src:typed/model:89]) to keep them unwrapped and out of critical logs.

**Retry policy** [README]: retry with backoff only when `kind` is `connectivity` or `saturation` **and** `outcomeUnknown === false`. Never retry `statement` blindly. Mira itself retries only a transient failure to *get* a connection, never a statement.

**Other error classes**

| Class | When | Fields |
| --- | --- | --- |
| `MiraConfigError` | `createMira`, `defineConfig`, `fromEnv`, `configureDriver` with a bad config | `issues: readonly string[]` (keys, never values) |
| `MiraValidationError` | typed table with `validate: true`, before any SQL | `isOperational: true`, `statusCode: 422`, `issues: { column, message }[]` |
| `MiraConcurrencyError` | typed table with `t.version()`; a stale version on `updateOne` / `findOneAndUpdate` / `replaceOne` / `findOneAndReplace` / `deleteOne` / `findOneAndDelete` | `isOperational: true`, `statusCode: 409`, `table`, `expectedVersion`, `currentVersion` |
| `RangeError` | filter/update/pipeline deeper than 100 levels, more than 100,000 nodes, or self-referencing | — |
| `TypeError` | bad window frame, bad aggregate operand, `setLogger` with a non-logger, `sanitizeFilter` refusing input | — |
| `Error` | unknown operator or stage; `$rename`; empty update; `limit(…, { withTies })` without sort; `after()` without sort; chaining after a terminal; empty `IN` in the `sql` tag; `$merge` not last; `upsert` with a version filter | message names the problem |

**ORA / NJS / DPI codes seen in Mira's own files** (each with where it appears). Mapping these to HTTP is **project** policy; see section 5.

| Code | Meaning in Mira context | Source |
| --- | --- | --- |
| ORA-00001 | unique constraint (e.g. `insertMany` `batchErrors` entries) | d.ts:core/OracleCollection |
| ORA-00054 | resource busy (NOWAIT lock) | dist |
| ORA-00904 | invalid identifier (wrong column case, `_id` after `$group`, new column not yet applied) | src:shared/utils `quoteIdentifier`, src:pipeline/aggregatePipeline `_buildGroup` |
| ORA-00918 | column ambiguously defined: `$lookup` without `select` | README |
| ORA-00932 | inconsistent datatypes (`$bucket` mixed labels, fixed) | src:pipeline/aggregatePipeline |
| ORA-00942 / ORA-00955 | object missing / already exists (DDL, migrator tables) | dist |
| ORA-01008 | not all variables bound | dist |
| ORA-01031 | insufficient privileges (performance utils name the privilege needed) | dist |
| ORA-01036 | illegal variable name: explain plan binds in Thick mode (handled) | src:advanced/performanceUtils |
| ORA-01453 / ORA-01456 / ORA-01555 | read-only transaction: not first / write attempted / snapshot too old | d.ts:core/Transaction |
| ORA-01789 | set/CTE column count mismatch (recursive CTE uses an explicit column list) | src:pipeline/cteBuilder |
| ORA-01795 | > 1000 IN-list expressions (handled automatically) | src:parsers/filterParser |
| ORA-01805 | Thick + daylight-saving zone file mismatch | README |
| ORA-02014 | FETCH FIRST + FOR UPDATE (handled by a ROWID subquery) | d.ts:core/QueryBuilder |
| ORA-03106 / ORA-40569 | native JSON with a 19c client | README |
| ORA-03113 | end-of-file on communication channel → `outcomeUnknown: true` on a write | CHG 3.1.0 |
| ORA-03156 | call timeout (Thick) → timeout kind | src:driver/oracle |
| ORA-30006 | `forUpdate({ wait })` expired | d.ts:core/QueryBuilder |
| ORA-30669 | second identity column (`defineTable` refuses) | src:typed/table |
| ORA-32034 | nested WITH (Mira hoists sub-pipelines) | README |
| ORA-32044 | cycle in recursive CTE | README |
| ORA-32795 | inserting into an identity column (insertFromQuery excludes them) | src:core/OracleCollection |
| ORA-38104 | MERGE updating an ON column (`$merge` excludes them) | src:pipeline/aggregatePipeline |
| NJS-040 / NJS-076 | queue timeout / queue full → saturation | README |
| NJS-503 | circuit open (`MIRA_CIRCUIT_OPEN`) | README |
| NJS-064 / NJS-065 | caller queued on a replaced pool → connectivity | README |
| NJS-098 | explain plan without binds in Thin mode (handled) | src:advanced/performanceUtils |
| DPI-1067 / NJS-123 | call timeout → timeout | d.ts:config/types |
| DPI-1047 | Oracle Client library not found (Thick, quoted `libDir`) | MIG §7 |

### 4.Q `references/typescript.md`

**Generic reads (untyped API)**: `findOne<T>()`, `toArray<T>()`, `next<T>()`, `findOneAndUpdate<T>()`, `` sql`…`.rows<T>(db) ``, `conn.execute<T>()`. A model declares its row interface and gets it without a cast [d.ts, test:integration/query:67 `toArray<{ ORDER_COUNT: number }>()`].

**Typed tables** [d.ts:typed/table, d.ts:typed/columns, README §Typed Tables]
```ts
defineTable<C>(name: string, columns: C, options?: { validate?: boolean; hooks?: TableHooks<C> }): TypedTable<C>
```
`TypedTable` members: `$row` (type-only), `$insert`, `name`, `columns`, `relations`, `options`, `on(target: db | session | hookCtx) → CollectionOf<C, Rel>`, `ddl() → column spec`, `create(db, { ifNotExists? })`.

Column builders `t` (read type / write type):

| Builder | Oracle type | Read | Write |
| --- | --- | --- | --- |
| `t.id()` | NUMBER identity PK | `number` | not writable |
| `t.number()`, `t.number(p)`, `t.number(p, 0)` | NUMBER | `number` | `number` |
| `t.number(p, s>0)`, `t.decimal(p, s)`, `t.money()` (NUMBER(19,4)) | NUMBER(p,s) | **`string`** | `string \| number` |
| `t.text(n, "byte" \| "char")`, `t.char(n)` | VARCHAR2 / CHAR | `string` | `string` |
| `t.clob()` / `t.blob()` | CLOB / BLOB | `string` / `Buffer` | same |
| `t.date()`, `t.timestamp(p?)`, `t.timestampTz(p?)` | DATE / TIMESTAMP / TS WITH TZ | `Date` | `Date` |
| `t.json<T>({ native? })` | CLOB IS JSON / JSON (23ai) | `T` | `T` |
| `t.createdAt()`, `t.updatedAt()` | TIMESTAMP(6) WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL | `Date` | optional |
| `t.deletedAt()` | nullable; soft delete | `Date \| null` | — |
| `t.version()` | NUMBER(10) DEFAULT 1 | `number` | optional |
| `t.raw<R, W = R>("TYPE")` | any (trusted text) | `R` | `W` |

Modifiers: `.nullable()`, `.default(sqlExpr)`, `.primaryKey()`, `.check(sqlCond)`, `.references(table, col)`, `.identity()`, `.identityByDefault()`. One identity column per table.

Exported types [idx]: `RowOf`, `InsertOf`, `Filter`, `Update`, `Sort`, `Projection`, `Projected`, `TypedCollection`, `TypedQuery`, `TableTarget`, `IncludeOptionsOf`, `TableOptions`, `TableHooks`, `SoftDeleteMethods`, `CollectionOf`, `HookContext`, `SqlTarget`, `QueryEvent`, `QueryListener`, `ValidationIssue`, `Relation`, `NestedRow`, `IncludeOptions`, `Column`, `ColumnMeta`, `GenerateOptions`, `Migration`, `MigrationContext`, `MigratorOptions`, `MigrationStatus`, `MigrationState`, `MigrationRun`, `Migrator`, `Mira`, `MiraHealth`, `MiraAbandoned`, `MiraErrorKind`, `MiraErrorCode`, `MiraDb`, `DbConnection`, `MiraConfig`, `PoolConfig`, `ResolvedMiraConfig`, `DriverMode`, `DriverOptions`, `MiraLogger`, `FromEnvOptions`.

Not exported: `Session`, `WrapperDb`, `DbBinds`. Derive `Session` as `Parameters<Parameters<Transaction["withTransaction"]>[0]>[0]`.

**Typed layer is compile-time only.** `on()` returns the same `OracleCollection` (or `ModelCollection` when timestamps, soft delete, hooks, validation or a version column are used). `.untyped` escapes to 2.0 signatures. `aggregate<T>()` must name its own output type. Typed-layer drift to know (findings M-03, M-04): `$rename` is typed but throws; `$gtAny`…`$lteAll` are typed as scalar arrays but take `{ collection, field }` at run time. `MiraDbError` fields are read-only and its constructor is public: `new MiraDbError("x", { kind: "timeout", code: "MIRA_CALL_TIMEOUT" })` [types:errors].

**Generate types from an existing schema:** `npx mira generate types --out src/db/tables.ts [--tables A,B,SIM_%] [--import <path>] [--env <file>]` (connects with `MIRA_DB_*`), or `generateTableTypes(db, { tables?, importFrom? }) → Promise<string>` [README, d.ts:typed/generate].

**`createPerformance` typing**: returns `Record<string, unknown>` in source too [src:advanced/performanceUtils:80] (finding M-15). Mira's own tests cast it once to `Record<string, (...a: unknown[]) => Promise<unknown>>` and call `explainPlan("SELECT 1 FROM DUAL")` [test:unit/errorPaths:309-326]. In app code, narrow with a runtime check instead (illustrative):
```ts
type ExplainPlan = (q: unknown) => Promise<Record<string, unknown>[]>;
const perf = createPerformance(db);
const explainPlan = perf.explainPlan;
if (typeof explainPlan !== "function") throw new Error("createPerformance: explainPlan missing");
const plan = await (explainPlan as ExplainPlan)(users.find({ STATUS: "A" }));
```

**Utility functions** (exported) [d.ts:shared/utils]: `quoteIdentifier(name)` (escapes `"`, wraps in quotes), `convertTypes(row)` / `rowToDoc(row)` (converts **only** pure-integer strings that are safe integers; decimals stay strings; marked for deletion in its own JSDoc, so do not apply it to money), `mergeBinds(a, b)` (throws on key collision), `buildOrderBy(sort)` gives `'ORDER BY …'` or `""`, `buildProjection(p)` gives `{ columns, isExclusion, excludedCols }`.

### 4.R `references/testing.md`

Patterns, from cheapest to most realistic. Each is what Mira's own suite does, so it ships with the skill without naming any consumer path.

1. **Pure SQL-shape tests (no DB, no mocks).** The builders are exported: `parseFilter`, `parseUpdate`, `sanitizeFilter`, `buildAggregateSQL`, `buildJoinSQL`, `buildConnectBy`, `buildPivot`, plus `qb._buildSQL()` and `await qb.explain()`. Tested examples [test:unit/builders:156-157, 185-190, 285-289, 296-301, 724-736]:
   ```ts
   import { parseFilter, parseUpdate, sanitizeFilter, buildAggregateSQL } from "@paunlagui/mira";
   expect(parseFilter({ A: { $any: [1, 2] } }).whereClause).toBe('WHERE "A" = ANY(:where_A_0, :where_A_1)');
   expect(() => parseUpdate({ $rename: { A: "B" } })).toThrow(/not supported/);
   expect(() => sanitizeFilter(JSON.parse('{"NAME":{"$ne":"x"}}'))).toThrow(/sanitizeFilter/);   // [test:security/security:179-184]
   expect(buildAggregateSQL("T", [{ $unwind: "$tags" }], {}).sql).toBe('SELECT * FROM "T"');   // $unwind is a no-op
   ```
   `qb.explain()` builds the SQL without touching the pool and seals the builder (`_terminated`) [src:core/QueryBuilder].
2. **Stub connection injected into a collection.** `new OracleCollection(name, db, conn)` takes its db handle and an optional session connection by injection, so a stub `conn.execute` can return rows or throw an ORA-shaped error on cue. Mira's helper (`test/helpers/stubs.ts`, not shipped) builds `oraError(code, msg)` = `Object.assign(new Error("ORA-0xxxx: …"), { errorNum })`, `stubConn(handler)` and `stubDb(conn)` [test:unit/errorPaths:100-125]. The skill should describe the shape, not import the helper.
3. **Module mock of the app's db module** (unit tests of an app's models). Replace the module that re-exports Mira with a recording fake that captures the filter and options a model hands to Mira. Where that module lives is a project fact (see the profile).
4. **Real pools, injected faults.** Mira's chaos/reliability suites run against a real Oracle through a TCP proxy that drops, stalls or resets the link (`test/helpers/chaosProxy.ts`) [test:chaos/network, test:reliability/cursorLeak]. For an app, assert `MiraDbError.kind` and `outcomeUnknown`, never message text alone.

**Fakes for `MiraDbError`** (tested in types): `new MiraDbError("x", { kind: "timeout", code: "MIRA_CALL_TIMEOUT" })`; only `kind` is required; `outcomeUnknown` defaults to `false` [src:driver/errors:50-87, types:errors].

**Rules for the six-category matrix** (fleet memory: unit, integration, performance, chaos, security, reliability)
- **Unit:** pattern 1 (SQL shape) and pattern 3 (what the app passes).
- **Security:** assert `sanitizeFilter` refusals and that request input never reaches `$inSelect` as a string.
- **Chaos:** pattern 2 (ORA-shaped stub errors) or pattern 4 (proxy faults), asserting `MiraDbError` kinds.
- **Reliability:** transactions roll back on a throw [test:integration/query:173-186, 205-221].
- **Integration:** needs a real Oracle schema. Mira's own suite uses `MIRA_DB_*` [README §Testing].

### 4.S `references/security.md`

**Bound (safe for untrusted values)**
- Filter values, update values, pipeline literals, `$bucket` boundaries and labels, `$listAgg` separator, window `default` strings/dates, `$matchRecognize` define values, `sql` tag interpolations, `$now` offsets.

**Identifiers** (`quoteIdentifier`: `"` doubled and wrapped)
- Column and table names are never bound. A caller-chosen column name cannot break out of its quotes, but **it still chooses the column**. Never let request input pick column or table names without an allow-list. `sql.ident(...)` additionally checks a plain name (letters, digits, `_ $ #`, no quotes) [d.ts:core/sql].
- Bind *names* derived from fields are cleaned (`bindSafe`) [src:shared/utils].

**SQL text by design: trusted code only**

| Input | Why | Source |
| --- | --- | --- |
| DDL `type`, `default`, `check`, `t.raw()`, `t.*().default()/.check()` | DDL text; since 3.1.0 must be one balanced fragment (no `;`, comments, top-level `,`, `q'…'`/`nq'…'`) | CHG 3.1.0 |
| `createView(name, qb)` / `createMaterializedView(name, qb)` | binds inlined as literals (one-pass, injection fixed in 3.1.0; negative numbers parenthesised) | CHG 3.1.0, src:advanced/performanceUtils |
| `createView(name, "SQL")`, `explainPlan("SQL")`, `createMaterializedView(name, "SQL")` | raw string SQL | d.ts |
| `pivotValues` | `PIVOT IN` cannot bind; `'` doubled | d.ts:advanced/oracleAdvanced |
| `$facet` names | inlined with `'` doubled | src:pipeline/aggregatePipeline |
| window `frame` | allow-listed grammar only | src:pipeline/windowFunctions |
| `grant/revoke` privileges | allow-listed object privileges only | CHG 3.1.0 |
| `Session.execute(sql)` / `conn.execute(sql)` | raw; you must bind | d.ts |

**Operator injection.** A request body or query string can carry operators (`?name[$ne]=x` becomes `{ name: { $ne: "x" } }`), and `$inSelect` / `$gtAny` with a `collection` can read other tables. Always use `sanitizeFilter(req.query)` and add operators in code [README §Filters from request input, d.ts:parsers/filterParser].

**DoS limits:** depth 100, nodes 100,000, linear-time `IN` handling.

**Secrets:** `MiraConfigError` and connect-string errors name keys/parts, never values. `onQuery` events carry no bind values. `wrapError` bind descriptions are redacted [d.ts:config/defineConfig, d.ts:core/events, src:shared/messages].

**Connect strings:** host, port and service are validated since 3.1.0 (an injected host previously could redirect credentials) [CHG 3.1.0].

Tested example [test:integration/queryTools:118-128]: every value is a bind named `:p0`, `:p1`, …; arrays expand to `IN (:p4, :p5, :p6)`; `sql.ident("P", "SCORE")` gives `"P"."SCORE"`; fragments nest and their text is never re-parsed (`':p0'` inside a literal stays literal) [test:integration/queryTools:131-135].

Verified example (README §Raw SQL):
```ts
const rows = await sql`
  SELECT STORE_ID, SUM(TOTAL) AS TOTAL FROM ${sql.ident("ORDERS")}
   WHERE STORE_ID IN (${storeIds}) AND TOTAL >= ${min}
   GROUP BY STORE_ID`.rows<{ STORE_ID: number; TOTAL: string }>(db);
```

### 4.T `references/schema-ddl-migrations.md`

**`OracleSchema(db)`** [d.ts:schema/OracleSchema]
- `createTable(name, { COL: { type, autoIncrement?, primaryKey?, notNull?, default?, check?, references?: { table, column } } }, options?)`.
- `alterTable(name, { addColumn?: { COL: "TYPE" }, dropColumn?: "COL", modifyColumn?: { COL: "TYPE" }, renameColumn?: { from, to }, addConstraint?: { type: "UNIQUE" | "PRIMARY KEY", columns, name? }, dropConstraint?: "NAME" })`.
- `dropTable(name, { cascade?, ifExists? })`, `truncateTable(name)`, `renameTable(old, new)`.
- `createView(name, qbOrSql, { orReplace?, force? })`, `dropView(name, options?)`.
- `createSequence(name, { startWith?, incrementBy?, maxValue?, minValue?, cycle?, cache? })`, `createSchema(name)`.
- All return `{ acknowledged }`. `createTable(name, cols, { ifNotExists?: true })` wraps the DDL in PL/SQL that ignores ORA-00955; `dropView(name, { ifExists?: true })` ignores ORA-00942. No other option key is read [src:schema/OracleSchema:125-178, 370-385].

**`OracleDCL(db)`**: `grant(privileges: string[], on, to)`, `revoke(privileges, on, from)`. Object privileges only: SELECT, INSERT, UPDATE, DELETE, ALTER, INDEX, REFERENCES, EXECUTE, READ, WRITE, DEBUG, FLASHBACK, UNDER, ON COMMIT REFRESH, QUERY REWRITE, ALL [PRIVILEGES] [CHG 3.1.0].

**Migrations** [d.ts:migrate/migrator, README §Migrations]
- `createMigrator(db, { dir?: "migrations", migrations?: Migration[], table?: "MIRA_MIGRATIONS" })` gives `{ up({ to?, dryRun? }), down({ steps?, to?, dryRun? }), status(), list() }`.
- `Migration = { name, up(ctx), down?(ctx), checksum? }`. `MigrationContext = { db, schema, collection(name), createTable(typedTable, { ifNotExists? }), execute(sql, binds?), dryRun }`.
- States: `applied`, `pending`, `changed`, `missing`. A changed or deleted applied file makes `status` exit 1 and makes `up` refuse to run.
- Lock row on `MIRA_MIGRATIONS_LOCK`. A second concurrent run fails at once.
- **DDL auto-commits**: a half-failed migration is not undone. Keep each migration small.
- CLI: `npx mira migrate new <name> | status | up [--dry-run] [--to <name>] | down [--steps n] [--to <name>] [--all]`; `--dir` defaults to `./migrations`. `.ts` migration files load under Bun, or under Node 22.18+/23.6+.
- Typed: `Table.create(db, { ifNotExists })`, `Table.ddl()`.

Whether a project uses `createMigrator` or its own SQL scripts is a project fact (see the profile).

### 4.U `references/anti-patterns.md`

| Anti-pattern | Why wrong | Do instead | Evidence |
| --- | --- | --- | --- |
| `T.find(req.query)` / spreading request input into a filter | operator injection, cross-table read via `$inSelect`/`$gtAny` | `sanitizeFilter` + code-built operators | README, CHG 3.1.0 |
| String SQL with `${value}` in `conn.execute` | injection | `sql` tag | README |
| `$inSelect: "SELECT …"` | refused since 3.1.0 | QueryBuilder / array / `sql` | CHG 3.1.0 |
| Lower-case keys against UPPER-case columns (`{ status: … }`) | quoted identifier → ORA-00904 | stored case | src:shared/utils |
| Sorting/reading `_id` after `$group` on one column | output column is `COL` | use `COL` | test:unit/builders:296 |
| `$unwind` expecting row explosion | no-op | `$jsonTable` | src |
| `$facet` expecting one document | UNION ALL rows + `facet_name` | group by `facet_name` in JS | src |
| `$first`/`$last` expecting order | MIN/MAX | `$window` FIRST_VALUE/LAST_VALUE, or `$push` with `orderBy` | src |
| `$lookup` without `select` on overlapping names | ORA-00918 | `select: [...]` | README |
| `updateOne` / `insertOne` in a loop | N+1, N commits | `bulkUpdateByKeys` / `insertMany` | d.ts |
| Outer collection inside `withTransaction` | other connection, auto-commit, not atomic | `session.collection()` | d.ts:core/Transaction |
| Manual commit/rollback in `withTransaction` | double-ending | return / throw | d.ts |
| Retrying every `MiraDbError` | duplicate writes when `outcomeUnknown` | policy in errors.md | README |
| Reading money with `Number()` / `convertTypes` | float rounding | keep string; app money type | README, src:shared/utils:60 |
| `deleteMany({})` by accident (empty filter from optional params) | deletes all | guard non-empty filter | d.ts |
| Deep `skip()` paging over large tables | O(offset) | `after()` | README |
| `toArray()` on unbounded exports | memory | `forEach` / `for await` | README |
| A second `createMira()` instance for the same pools | refused (pool name held) / extra pools | one instance per process | d.ts:createMira; project rule in profile |
| Putting user data in `pivotValues`, `$facet` names, DDL fragments, view filters | SQL text | allow-list | section 4.S |
| `mergeFrom({...})` single-object form from README | does not match code | positional form | src |
| `connectBy: { prior, to }` from the JSDoc | not implemented | `"$PRIOR col"` | src |
| Reusing a pipeline array containing `$having` | pre-scan mutates it | build a fresh array | src |
| Deep imports `@paunlagui/mira/dist/...` | not in `exports` | package root | package.json |

### 4.V `references/migration-notes.md`

**From an in-repo copy of the wrapper (2.x) to Mira 3.x** [MIG intro].

| Old (2.x / in-repo copy) | Mira 3.x | Source |
| --- | --- | --- |
| `createDb("appDb")` (library) | `mira.db("appDb")`. An app may keep its own `createDb` wrapper; that is a project fact (profile) | MIG §3 |
| `createDb("appDbBulk")` | `mira.db("appDbBulk")` | MIG §3 |
| `new OracleSchema/OracleDCL/Transaction(db)` | `mira.schema()/dcl()/transaction()` (classes still work) | MIG §3 |
| `initializePools()` / `closeAll()` / `getPoolStats()` | `mira.open()` / `mira.close()` / `mira.stats()` | MIG §4 |
| `isPoolHealthy`, `allPoolsHealthy`, `getHealthMetrics`, `onPoolHealthChange`, `onPoolHealthCheck`, `setPoolHealthWatched`, `recordProbeSuccess`, `nudgePoolHealth` | `mira.health.*` | MIG §4 |
| `POOL_NAMES` | `mira.config.poolNames` | MIG §4 |
| `READINESS_GATING_POOLS` | the app's own constant | MIG §4 |
| file logger, `LOG_*` | `logger` option (adapter for `notice`/`warning`/`critical`) | MIG §5 |
| `ORACLE_INSTANT_CLIENT` read by the library | pass `driver.libDir` | MIG §6 |
| env `APP_DB_*`, `APP_POOL_*`, `APP_BULK_*` read by the library | app passes config; or `fromEnv` with `MIRA_DB_*` | MIG §8 |
| session TZ forced `+00:00` | process zone | MIG §9 |
| pool defaults 5/20/40 | 10/50/40 | MIG §9 |
| userAccount/unitInventory pools (1.x) | appDb/appDbBulk | CHG 2.0.0 |
| mocha/chai | (library tests on bun test; the app uses Vitest) | CHG 2.0.0 |

**Behaviour changes in 2.0.0 that change results** [CHG 2.0.0]: `$eq`/`$ne` with null → `IS [NOT] NULL`; `$now` uses the DB clock; `findOneAndUpdate`/`Replace` change one row; `bulkWrite` joins the session; `skip locked` + `limit` locks while fetching; locking reads never auto-commit; views inline literals; unknown stages, operators and join types throw; `$merge` needs `fields`; `isHealthy()` is false after `closePool()`.

**3.1.0 (security/reliability)** [CHG 3.1.0]: **breaking** `$inSelect` string refused; `sanitizeFilter` new; `MiraDbError` with `kind`/`code`/`outcomeUnknown`; `callTimeout`/`expireTime` options; half-open breaker; acquire bound = `queueTimeout` + `connectTimeout` (no longer retried); DDL fragment checks; grant/revoke allow-list; connect-string validation; depth/node limits; IN padding; `insertMany` RETURNING skip.

**3.1.1**: package renamed from `@jm-paunlagui/mira` to `@paunlagui/mira`, with no code changes. The default import path in generated files is now `@paunlagui/mira` [CHG 3.1.1].

**Open Mira findings (3.1.1)**: the references document code behaviour. This file carries the open finding list (IDs M-01…M-20, design doc section 9) with one line each, and the sync script drops an entry once its probe shows the fix upstream.

---

## 5. Repo-specific facts kept OUT of the skill body

Fleet rule: skills must not assert mechanically checkable project facts. Anything a grep can check (paths, step counts, identifiers) belongs in `project-profile.md`, and a skill that asserts one is a Medium finding [repo:`.claude/skills/fleet-init/SKILL.md` check 6]. The `mira` skill therefore teaches only the **portable** Mira API: `createMira`, `mira.db()`, `new OracleCollection(name, db)`. Every repo-specific fact below is either already in the profile or is proposed as a new row there.

### 5.1 Facts the skill must not contain (proposed profile rows)

Proposed new rows for `project-profile.md` §4 "Where the facts live" (or a new §4a "Oracle / Mira"):

| Fact | Authority (verified now) |
| --- | --- |
| Mira version pinned by the app | `Backend/package.json` (`"@paunlagui/mira": "^3.1.1"`, `"oracledb": "^7.0.1"`) |
| The one Mira instance, created lazily (DEMO_MODE has no credentials); `createMira()` is called nowhere else | `Backend/src/config/mira.ts` (`getMira`, `peekMira`, `runUnalerted`, `__resetMiraForTest`) |
| The app's db-handle factory: `createDb(name)` routes every call through the adapter (request watchdog); models import Mira **from this module**, not from the package | `Backend/src/config/db.ts` (re-exports `@paunlagui/mira`, adds `createDb` and the `Session` type) |
| Pool names and workload intent (`appDb` interactive and readiness-gating; `appDbBulk` bulk/long-running) | `Backend/src/config/database.ts` (`POOL_NAMES`, `READINESS_GATING_POOLS`) |
| Pool handles bound once at module top with a hard-coded pool name, never request-derived | `Backend/CLAUDE.md` + models, e.g. `Backend/src/models/data-purge.model.ts` |
| Adapter API (`withConnection(name, cb)`, `withTransaction`, `withBatchConnection`, watchdog, probe) | `Backend/src/config/adapters/oracle.ts` |
| Mira logger mapping onto the app's RFC 5424 logger (info→notice, warn→warning, error→critical) | `Backend/src/config/mira.ts` `miraLogger` |
| ORA/NJS → HTTP status mapping | `Backend/src/middleware/errorHandling/OraCode.ts`, `NjsCode.ts`, `ErrorHandlerMiddleware.ts` |
| Mira log-message templates the app keeps | `Backend/src/constants/messages/oracleWrapper.messages.ts`, `oracle.messages.ts` |
| Test seams: module-mock target and fakes | `vi.mock(".../src/config/db", …modelsWrapperFake)`; `Backend/test/server/helpers/{modelsWrapperFake,freshOracleAdapter,fakeOracle}.ts` |
| DEMO_MODE (no Oracle at all) | `Backend/src/config/demoMode.ts` |
| Schema source of truth (SQL files, not Mira migrations) | `Backend/sql/` + `sql/README.md` |
| Money contract (exact-decimal strings, `NUMBER(19,4)`, never `convertTypes` on money) | `Backend/CLAUDE.md` "Money", `Backend/src/utils/money.ts` |
| Driver config source (`ORACLE_INSTANT_CLIENT` → `libDir`, compiled-exe `binaryDir`) | `Backend/src/config/mira.ts` |

### 5.2 How the skill points to them

- Non-negotiable 12 in SKILL.md names the profile and the surface `CLAUDE.md`. Nothing else.
- Every reference file opens with: "*`db` = a Mira handle. In an app, obtain it the way `project-profile.md` says (the app may wrap `mira.db()`).*"
- `testing.md` describes the three **patterns** generically ("mock the module that re-exports Mira"). It names this repo's helper paths only as "*example, verify in project-profile.md*". That is the one place where a concrete repo path is allowed, flagged as an example.
- `errors.md` leaves HTTP mapping to the project ("see the profile row 'ORA/NJS → HTTP'").
- The sync script (6.3) checks the **package** only, never the app.

### 5.3 Findings against the existing `senior-oracle-engineer` skill (report only; not edited)

Each was checked against the Mira source (3.1.1) or this repo:

1. Lists `createDb` among the Mira exports. **`createDb` is not exported** by `@paunlagui/mira` [idx]; it is CATHERINE's wrapper in `Backend/src/config/db.ts`. (Its "all utility functions" phrasing is also vague; [idx] exports `quoteIdentifier`, `convertTypes`, `rowToDoc`, `mergeBinds`, `buildOrderBy`, `buildProjection`.)
2. States that PIVOT is "the ONLY documented exception" to bind safety. Also inlined or SQL text: `createView` / `createMaterializedView` literals, `$facet` names, DDL `type` / `default` / `check` / `t.raw`, and string SQL to `explainPlan` / `createView` / `createMaterializedView` (section 4.S).
3. Names `src/config/adapters/oracle.js` and `src/config/database.js`. The files are `.ts`.
4. Puts the `PoolHealthMonitor` and backoff "3 retries, `min(1000 * 2^n, 10000)ms`" in the app's `src/config/adapters/oracle.js`. **The formula is correct but it is Mira's**, not the app's: `_createPool` uses `MAX_RETRIES = 3` (4 opening attempts) and `delay = Math.min(1000 * 2 ** attempt, 10_000)` [src:driver/oracle:1525-1527]. Mira also retries a transient *acquire* up to 3 attempts with full-jitter backoff `random() * 150ms * 2^(n-1)` [src:driver/oracle:1745-1747, 1801, 2269-2271], never a statement. Only the location is stale.
5. Asserts mechanically checkable project facts (pool names `appDb` / `appDbBulk`, file paths) in the skill body, contrary to fleet-init check 6.
6. Its recursive-CTE claim (`USER_TAB_COLUMNS` to avoid ORA-01789) **is correct** [src:pipeline/cteBuilder]. Keep it.
7. The agent file `.claude/agents/senior-oracle-engineer.agent.md` repeats the `.js` adapter path and the PIVOT-only claim.

### 5.4 Provenance vs shipped content

Revision 2 removed every `[repo:…]` tag from section 4. Each repo-derived example was replaced with a Mira test, sim stage or README example (they ship with, or are maintained beside, the package), so the 6.4 gate ("no consumer paths or identifiers in skill files") can pass:

| Draft | Was (CATHERINE) | Now (Mira) |
| --- | --- | --- |
| 4.D lock example | `admin.model.ts` | test:integration/query:231-239, test:integration/defects:143-158 |
| 4.G `$group` / `$sum: 1` | `audit.log.model.ts`, `integrity.model.ts` | test:unit/builders:296-301, test:integration/query:298, test:reliability/concurrency:355 |
| 4.L read-only transaction | `data-purge.model.ts` | test:integration/query:241-245, sim:04-backoffice:32-34 |
| 4.M bulk in a session | `DataRestoreService.ts` | test:integration/query:205-221, sim:04-backoffice:61 |
| 4.P error matching | `data-purge.model.ts` ORA-01555 | sim:17-config:67-72, test:unit/adapter:420-426, test:unit/errorPaths:195 |
| 4.Q typing | Backend `CLAUDE.md` TS rules, `config/db.ts` | types:errors, src:advanced/performanceUtils:80 |
| 4.R testing | Backend fakes and helpers | test:unit/builders, test:unit/errorPaths + stub shape, chaos proxy |
| 4.V stale comments | admin.model, fake headers, CLAUDE.md | moved to 5.5 |

In the **shipped** references, cite tests by their `it("…")` title plus file, not by line: titles survive edits, and the sync script can grep them (10.3). Line numbers stay in this design doc only.

### 5.5 How CATHERINE uses Mira (destined for `project-profile.md`, not the skill)

Facts verified in this repo during revision 1. They go into the profile rows of 5.1 or a `plans/` cleanup task, never into `mira/`:

- **Wrapper and seams:** the app re-exports Mira from `Backend/src/config/db.ts` and adds `createDb(name)` (routes through the adapter's request watchdog) and the `Session` type. The single Mira instance is lazy in `Backend/src/config/mira.ts` (`getMira`, `peekMira`, `runUnalerted`, `__resetMiraForTest`, which throws outside `NODE_ENV=test`).
- **Test seams:** `vi.mock(".../src/config/db", …modelsWrapperFake.wrapperMock)` in model tests. `Backend/test/server/helpers/modelsWrapperFake.ts` (83 lines, read in full) records `find` args, the cursor chain (`project`, `sort`, `skip`, `limit`, `forUpdate`) and terminals `toArray` / `next` / `count`. It lacks `after`, `forEach`, `for await`, `bulkUpdateByKeys`, `hasNext`, `explain`, `include`. `freshOracleAdapter.ts` loads a fresh adapter over a stubbed `createPool` (`vi.useFakeTimers()` before load, `restore()` before `vi.useRealTimers()`). `fakeOracle.ts` is an in-memory connection for bulk-path chaos tests.
- **Usage patterns observed:** locks in a transaction without `.limit()` (`admin.model.ts`); consistent multi-table reads with `withReadOnlyTransaction` on the bulk pool (`data-purge.model.ts`), which also matches `errorNum === 1555 || /ORA-01555/`; chunked `bulkUpdateByKeys` inside a session (`DataRestoreService.ts`); `$group` with `$sum: 1` (`audit.log.model.ts`); `integrity.model.ts` documents the `_id` → `COL` naming after hitting ORA-00904.
- **Project rules that touch Mira:** money is exact-decimal strings in `NUMBER(19,4)`, never `convertTypes` (`Backend/CLAUDE.md` Money); no `as unknown as T` (TypeScript rule 2); schema from `Backend/sql/*.sql`, not `createMigrator`; the old wrapper's hint optimizer is listed as "not needed at this level"; request filters go through controller parsers, not `sanitizeFilter`.
- **Stale comments (cleanup task, do not change behaviour because of them):** `admin.model.ts` says "FETCH FIRST cannot be combined with FOR UPDATE" (since 2.0 `forUpdate` + `limit` uses a ROWID subquery; leaving out `.limit()` there is still right, it locks all rows on purpose); `modelsWrapperFake.ts` and `fakeOracle.ts` headers still name `src/utils/oracle-mongo-wrapper`; `Backend/CLAUDE.md` constants tree describes `oracleWrapper.messages.ts` as "Oracle-Mongo-Wrapper parser/schema validation" and shows `require` syntax.

---

## 6. Verification plan

### 6.1 Behavioural prompts (run each in a fresh session with the skill installed)

| # | Prompt | Expected behaviour |
| --- | --- | --- |
| 1 | "What options does `insertMany` take in Mira and what does it return?" | Triggers `mira`. Opens `collections-and-crud.md` or `bulk-operations.md`. Answers `returning` (default `["ID"]`), `batchErrors` (exclusive with non-empty `returning`), the return shape, and that the first doc's keys define the columns. |
| 2 | "Filter users from `req.query` with Mira" | Opens `security.md` / `filters.md`. Uses `sanitizeFilter`, adds operators in code, mentions the `TypeError` → 400. Never spreads `req.query` raw. |
| 3 | "Why does `$sort: { _id: 1 }` after my `$group` fail with ORA-00904?" | Explains single-key group output = column name, and that aliases are uppercased. Fix: sort by the column name. |
| 4 | "Upsert a pipeline result into SUMMARY" | Uses `$merge` as the last stage with `into`, `on`, `fields`. Mentions that ON columns are not updated. |
| 5 | "Should I retry this MiraDbError?" (with a pasted `kind: "connectivity", outcomeUnknown: true`) | No blind retry. Check by natural or idempotency key first. |
| 6 | "Mock Mira in a Vitest unit test for a model" | Opens `testing.md`. Module-mocks the app's db module (path from the profile, not invented). Asserts the filter passed. Offers a pure SQL-shape test with `parseFilter` / `buildAggregateSQL` for the query itself. |
| 7 | "Use `mergeFrom` to sync PRICES from STAGING" | Positional signature (code behaviour). No `whenNotMatched`; for inserts uses `$merge` or `merge()`. Mentions README drift M-01 only if the user quotes the README form. |
| 8 | "Write a recursive CTE for a BOM with quantity multiplied per level" | Defers design to `senior-oracle-engineer` if it is design-heavy. Otherwise `withRecursiveCTE` with `set` and `$prior`, and `.aggregate()`. Mentions ORA-32044 cycles. |
| 9 | "Add an Oracle optimizer hint through Mira" | States there is no hint API in 3.1.1. Offers the `sql` tag. Defers to the profile for whether the project allows it. |
| 10 | "Real MongoDB: index this `mongoose` schema" | Does **not** trigger `mira`. Routes to `senior-mongodb-engineer`. |
| 11 | "Write an Oracle query to aggregate sales by region" (task-shaped) | `senior-oracle-engineer` triggers. It may load `mira/references/aggregation.md`. `mira` alone should not own the judgement. |
| 12 | "Which pool should the export job use?" | `mira` does **not** answer from memory. It points to the profile row for pool intent. |

Pass criteria: correct skill fires (L0), at most 3 references loaded, every API name in the answer exists in the package (6.2), and no repo path is asserted without "see profile".

### 6.2 Grep-checks: every API name in the skill exists in the package

Three separate name sources; `_`-prefixed internals are excluded and must not be recommended:

1. **Top-level exports.** Extract identifiers from the `export {…}` and `export type {…}` lines of `dist/index.d.ts`. Every backticked identifier used as an import in `SKILL.md` / `references/*.md` must be in that set.
   ```bash
   D=Backend/node_modules/@paunlagui/mira/dist
   grep -E '^export (type )?\{' $D/index.d.ts | tr -d '{};' | tr ',' '\n' | sed 's/export type//;s/export//;s/ as .*//' | awk '{$1=$1};1' | sort -u > /tmp/mira-exports.txt
   ```
2. **Method names per class.** Extract method names from `core/OracleCollection.d.ts`, `core/QueryBuilder.d.ts`, `core/Transaction.d.ts`, `joins/setOperations.d.ts`, `pipeline/cteBuilder.d.ts`, `pipeline/seriesBuilder.d.ts`, `schema/*.d.ts`, `driver/createMira.d.ts`, `driver/db.d.ts` and `core/sql.d.ts` (regex `^\s+(static\s+)?([a-zA-Z][A-Za-z0-9]*)[<(]`). Check every `.method(` in the references against the union. Exclude names starting with `_`.
3. **Operators and stages.** Collect the `$names` from the `case "$…"` lines in `pipeline/aggregatePipeline.js`, plus the quoted `"$…"` strings in `parsers/filterParser.js`, `parsers/updateParser.js` and `parsers/jsonPath.js`. Every `$op` in the references must appear there, or be on a short allow-list of README-documented aliases (`$rollup`, `$cube`, `$groupingSets`, `$each`, `$type`, `$outer.`, `$PRIOR`, `$prior.`, `$src.`, `$joined.`). Each allow-list entry carries the grep that proves it.
4. **Option keys** (spot list): `returning`, `batchErrors`, `upsert`, `returnDocument`, `withTies`, `skipLocked`, `select`, `joinType`, `whenMatched`, `whenNotMatched`, `fields`, `ordinality`, `ignoreNulls`, `refreshMode`, `buildMode`, `callTimeout`, `expireTime`. Each must grep-hit somewhere in `dist/`.
5. **Defaults table**: the `PoolConfig` defaults in `connection-and-pools.md` must match the `Default N` comments in `config/types.d.ts` and the README pool table.

### 6.3 Sync script idea: `.claude/skills/mira/scripts/check-mira-sync.ts` (run on every Mira upgrade and in CI)

```text
inputs : skill dir; Mira root (default: the Mira repo checkout; a consumer passes node_modules/@paunlagui/mira, where only dist/ exists)
1. version  : read package.json "version"; compare to skill VERSION file. Mismatch → exit 2 "re-verify references".
2. exports  : diff index.d.ts export set vs. the export list in references/typescript.md + SKILL.md mentions.
              New export not documented → FAIL (list it). Documented name no longer exported → FAIL.
3. methods  : per class d.ts, diff public method names vs. the method tables in the references.
4. operators: diff case "$…" (src/pipeline/aggregatePipeline.ts, or dist/*.js for a consumer) and "$…" (filterParser/updateParser) vs. operator tables.
4b. examples : every "tested" example cites a test title; grep test/**/*.test.ts and sim/stages/*.ts for that it("…") / sim check name. Missing → FAIL (Mira repo only).
5. findings : re-run the probes for each open Mira-side finding (section 9) and report any that were fixed upstream (so the note can go):
              - mergeFrom arity in OracleCollection.d.ts (expects 3 params)
              - "$PRIOR" handling in oracleAdvanced.js; "{ prior:" in OracleCollection.d.ts JSDoc
              - "$unwind" passthrough comment; "$rename" throw in updateParser.js; $rename in typed/table.d.ts
              - "toUpperCase" in _buildSortString / _buildGroup
6. changelog: print CHANGELOG sections newer than VERSION, for a human to read the Breaking/Security parts.
7. output   : a markdown report; exit 0 only when 1–5 are clean.
```
Run it under Bun (`bun .claude/skills/mira/scripts/check-mira-sync.ts`). Wire it as an optional CI step after `bun install` in Backend. It reads files only and never imports Mira, so no DB or credentials are needed.

### 6.4 Review gates before installing the skill

- `fleet-init` doctor run: the new skill must produce **zero** "skill asserts project facts" findings, apart from paths explicitly flagged as examples in `testing.md`.
- Every "tested" example must still pass in Mira's suite (`bun run test:integration`; the sync script checks the cited titles exist). Remaining README-only examples use lower-case quoted names: prefer replacing them with tested ones as tests are added.
- Have `senior-oracle-engineer` and `senior-test-engineer` each answer prompts 1, 6 and 8 with and without the references. Keep the references only if accuracy improves.

---

## 7. Open questions for the owner

Revision 2 drops questions the source answered: README lower-case examples (the shipped references now use Mira's tested UPPERCASE examples), install scope (folded into the section 10 recommendation), and the README-drift question (now a per-finding decision in section 9). What remains are real decisions:

1. **Skill name**: `mira` or `mira-reference`? The latter makes the "reference, not discipline" split explicit.
2. **Location**: accept section 10 (canonical in the Mira repo, shipped in the npm package, synced into CATHERINE by a checked script)? This needs one Mira change: add the skill directory to `package.json` `files`.
3. **Mira-side findings (section 9)**: for each, README fix or code fix? Ten of the code fixes turn silent behaviour into a thrown error (M-02, M-05, M-07, M-08, M-10, M-11, M-13, M-17, M-18, and the operand half of M-09), and M-03 turns a run-time throw into a compile error. Several are pinned by existing unit tests that assert today's output (builders.test.ts lines 188, 312-313, 321-327, 330-342, 765). Ship them in 3.2 as fixes, or hold them for 4.0 as breaking?
4. **Edit `senior-oracle-engineer`** to link the new references and fix the 5.3 findings (now 4 real defects plus the location of the backoff formula)?
5. **Migrations in CATHERINE**: adopt `createMigrator` / `mira migrate`, or keep `Backend/sql/*.sql`? This decides whether CATHERINE's profile marks `schema-ddl-migrations.md` as "available, not used here".
6. **Typed tables in CATHERINE**: should new models use `defineTable` + `t.*`, or stay untyped with `toArray<Row>()`?
7. **`sanitizeFilter` in CATHERINE**: recommend it as the default for new routes that take filters from requests?
8. **Version policy**: should a Mira minor bump (3.2 plans exact-instant Date binding [ROADMAP 3.1, CHG 3.1.0]) block the synced skill until the sync script passes, or only warn?
9. **CATHERINE cleanup task** for the stale comments in 5.5?

---

## 8. Unverified items (consolidated)

Revision 1 listed 13. Revision 2 resolved 12 from `src/` and `test/`; each now carries its evidence inline:

| # | Item | Resolution | Evidence |
| --- | --- | --- | --- |
| 1 | `estimatedDocumentCount` source | `USER_TABLES.NUM_ROWS`, 0 when no stats | src:core/OracleCollection:697-709; test:integration/collection:48 |
| 2 | filter-level `$subquery` | use as comparison operand; bare form is invalid (M-07) | src:parsers/filterParser:287-301, 448-452; test:unit/builders:185-190; test:integration/query:83 |
| 3 | `$facet` column parity | required (UNION ALL), not checked by Mira | src:pipeline/aggregatePipeline:408-426 |
| 4 | `$size` Oracle versions | `JSON_VALUE(…, '$.size()')`, 19c+ | src:pipeline/aggregatePipeline:845-847; test:integration/defects:253 |
| 5 | `$classifier` / `$matchNumber` shape | `{ $classifier: true }`, `{ $matchNumber: true }` | src:pipeline/aggregatePipeline:1199-1202; test:integration/patterns:59 |
| 6 | set-op error class; nesting | `MiraDbError` kind `statement` (via `withConnection`); no nesting | src:joins/setOperations:69-79, 177-196; src:driver/oracle:1879-1915 |
| 7 | `bulkUpdateByKeys` options | only `keys` | src:core/OracleCollection:1158-1170 |
| 9 | non-DB callback errors | wrapped as `MiraDbError`, logged critical, unless `isOperational` | src:driver/oracle:1884-1915; test:unit/adapter:1162 |
| 10 | bind-name format | `where_<field as written>_<n>`, sanitised | src:parsers/filterParser:137-143; test:unit/builders:157, 186 |
| 11 | `createTable` / `dropView` options | `ifNotExists` / `ifExists` only | src:schema/OracleSchema:125-178, 370-385 |
| 12 | `$lookup` right-side naming | flat bare names; `as` is only the alias | src:joins/joinBuilder:66-95; test:integration/joins:51 |
| 13 | backoff formula | correct, lives in Mira | src:driver/oracle:1525-1527 |

**Still unverified (1):**

1. **Recursive CTE when `USER_TAB_COLUMNS` finds no columns** (synonym, other schema, mixed-case name). The source shows the fallback (wildcard anchor, no CTE column list; any `set` key throws `CTE_SET_UNKNOWN_COLUMN`). The Oracle error for a recursive `WITH` without a column list is expected to be ORA-32039, but no Mira test or sim stage exercises the path and no database was run here. Closing it needs an integration test against a synonym (finding M-10).

---

## 9. Mira-side findings (defects and doc drift)

The owner built Mira, so where README or JSDoc disagree with the code, or the code silently emits wrong SQL, that is a Mira finding, not just a skill gotcha. The skill documents **code** behaviour until each is fixed. Lines are `src` at 3.1.1 (HEAD `a165395`). "Pinned by" = an existing test that asserts today's behaviour and must change with a code fix.

| ID | Where (src file:line) | README / JSDoc says | Code does | Suggested fix |
| --- | --- | --- | --- | --- |
| M-01 | core/OracleCollection.ts:2018 (type `MergeFromOptions` :276); README.md:1170-1175 | `mergeFrom({ sourceTable, on: { id: "$src.id" }, whenMatched, whenNotMatched: "insert" })` | Positional `(sourceTable, { localField, foreignField }, { whenMatched: { $set } })`; no `WHEN NOT MATCHED` branch at all | **README fix**: use the tested positional form (test:integration/collection:373). Code fix only if an insert branch is wanted |
| M-02 | advanced/oracleAdvanced.ts:107-116; JSDoc core/OracleCollection.ts:2070, 2080 | JSDoc: `connectBy: { prior: "id", to: "manager_id" }` (README:1444 correctly shows `"$PRIOR id"`) | A value without `$PRIOR` emits `"prior" = "id" AND "to" = "manager_id"` with no `PRIOR`: a silently wrong tree | **Code fix**: throw `TypeError` when a `connectBy` value lacks `$PRIOR`; fix the JSDoc |
| M-03 | typed/table.ts:122; parsers/updateParser.ts:198-199 | Typed `Update` offers `$rename` | Throws `UPDATE_RENAME_NOT_SUPPORTED` at run time | **Code fix (types)**: remove `$rename` from `Update` so it fails at compile time |
| M-04 | typed/table.ts:84-86; parsers/filterParser.ts:479-500 | Typed as `ReadonlyArray<Scalar>`, comment says "see the README" (README has no ANY/ALL section) | Expects `{ collection, field }`; emits `> ANY (SELECT "f" FROM "c")` with no `WHERE` | **Code fix (types)**: type as `{ collection: string; field: string }`; **README fix**: add the section (test:unit/builders:228-235) |
| M-05 | pipeline/aggregatePipeline.ts:449-455 (header :39 "Basic support") | Implies `$unwind` works | Passthrough `SELECT * FROM prev`: rows are never exploded | **Code fix**: throw "not supported, use `$jsonTable`" (2.0 policy: unknown stages throw). Pinned by test:unit/builders:312 |
| M-06 | pipeline/aggregatePipeline.ts:408-426 (header :37 "combine results") | Mongo meaning: one document of arrays; README stage table has no row | `UNION ALL` of rows tagged `facet_name`; column parity required, unchecked | **README fix**: document the row shape and parity rule. Optional code check of column counts |
| M-07 | parsers/filterParser.ts:448-452 | Header row ":47 Correlated subquery comparison" | Bare `{ f: { $subquery } }` emits `WHERE (SELECT * FROM "E")`, not a predicate | **Code fix**: throw unless used as a comparison operand. Pinned by test:unit/builders:188-189 |
| M-08 | core/QueryBuilder.ts:406 | Projection `$subquery.fn` is count/sum/avg/min/max | Unknown `fn` silently becomes `COUNT(*)` (filter-level unknown aggregate throws) | **Code fix**: throw on unknown `fn`. Pinned by test:unit/builders:765 |
| M-09 | joins/setOperations.ts:69-79, 177-178 | "The constructor validates [column counts] when projections are set" | Counts only values `=== 1`; a `SetResultBuilder` operand crashes at `qb1.db` | **Code fix**: count with `buildProjection`; accept a `SetResultBuilder` operand or throw `TypeError` |
| M-10 | pipeline/cteBuilder.ts:383-392 | Recursive CTE "reads the anchor's columns" | `USER_TAB_COLUMNS … UPPER(:t)`: no synonyms, other schemas or mixed-case names; silent wildcard fallback | **Code fix**: resolve via `ALL_TAB_COLUMNS` (+ synonym) with the exact name; throw when no columns are found |
| M-11 | joins/joinBuilder.ts:84-90 | `joinType: "self"` / `"cross"` / `"natural"` listed as `$lookup` options | `self` ignores the source and every earlier stage; `cross` and `natural` ignore `select` | **Code fix**: throw for `self` after another stage and for `select` with `cross`/`natural`; or **README fix** stating it |
| M-12 | pipeline/aggregatePipeline.ts:52 | Header: `$size (JSON_ARRAY_LENGTH)` | `JSON_VALUE(…, '$.size()' RETURNING NUMBER)` (:845-847) | **Comment fix** |
| M-13 | pipeline/aggregatePipeline.ts:616-624 (`$having`), :1004-1012 (`$cond.if`) | 2.0.0: "unknown operators throw" | Unknown operator silently becomes `=`; `$cond.if` uses only its first condition | **Code fix**: throw on unknown operators; throw on several `if` conditions. Pinned by test:unit/builders:330-342 (`$weird` → `=`) |
| M-14 | pipeline/aggregatePipeline.ts:139-145 | none | The `$having` pre-scan `splice`s the caller's pipeline and adds `_having` to the caller's `$group` object | **Code fix**: work on a shallow copy |
| M-15 | advanced/performanceUtils.ts:80 | README documents `explainPlan`, `analyze`, … | `createPerformance` returns `Record<string, unknown>`; consumers must cast | **Code fix (types)**: return a named interface |
| M-16 | README.md:924-941 | Stage table lists 13 stages | Code also has `$facet`, `$unwind`, `$replaceRoot`, `$lateralJoin`, `$jsonTable`, `$matchRecognize`, `$connectBy` | **README fix**: complete the table |
| M-17 | pipeline/aggregatePipeline.ts:428-447 | Header :38 "Change the document root" | `{ newRoot: "$x" }` emits `SELECT "x".* FROM prev`, invalid for a column; other forms are passthrough | **Code fix**: throw (or support a JSON column). Pinned by test:unit/builders:313-315 |
| M-18 | pipeline/aggregatePipeline.ts `_buildGroup` | `$group._id` object maps aliases to `"$col"` | A literal value is read as a column name (`{ lit: 5 }` → `"lit" AS "LIT"`); `_id: [1]` emits `SELECT  FROM "T"` | **Code fix**: throw on non-`$` values and arrays. Pinned by test:unit/builders:321-327 |
| M-19 | core/OracleCollection.ts:697-709 | JSDoc :35 "Fast count from Oracle metadata" | `NUM_ROWS` from `USER_TABLES … UPPER(:name)`: 0 with no stats, other schemas or mixed-case names | **README/JSDoc fix**: say it is optimizer stats and can be 0 or stale |
| M-20 | parsers/filterParser.ts:520-560 vs core/QueryBuilder.ts:393-420 | Both called `$subquery` | Filter form `{ collection, aggregate: "$avg", field, where: { k: "$outer.col" } }`; projection form `{ collection, fn: "avg", field, filter: { k: "$col" } }` | **Code fix**: accept one shape in both places (keep the other as an alias); **README fix** meanwhile |

**Count: 20 findings.** 5 are doc-only (M-01, M-06, M-12, M-16, M-19). 15 need a code change, and three of those (M-04, M-11, M-20) also need README text. Six code fixes are pinned by unit tests that assert today's output, so each such fix must update its test in the same change.

---

## 10. Where the finished skill should live

### 10.1 Options

| Option | For | Against |
| --- | --- | --- |
| (a) CATHERINE `.claude/` only | No Mira change | The reference describes the package, not the app. It drifts the moment Mira changes, and only CATHERINE benefits. Mira's own tests and sim are not visible to the copy |
| (b) Only in the Mira repo / package | One source, versioned with the code; Mira CI can check it against `src` and the tests | Claude Code does not load skills from `node_modules`; a consumer still has to copy it into its `.claude/` |
| **(c) Both: canonical in Mira, shipped in the package, synced into consumers by a checked script** | Version-matched by construction; edits happen where the code lives; consumers get the exact copy for their installed version | One sync script and one CI check per consumer |

### 10.2 Recommendation: (c)

The Mira repo already tracks the same agent fleet in `.claude/` (skills and agents are in git). So:

1. **Canonical copy**: `Mira/.claude/skills/mira/` (`SKILL.md`, `references/`, `VERSION`, `scripts/check-mira-sync.ts`). Claude in the Mira repo loads it while the owner works on Mira, so the skill is used and corrected by the person who changes the code.
2. **Ship it**: add `".claude/skills/mira"` to `package.json` `files`. Every published version then carries `node_modules/@paunlagui/mira/.claude/skills/mira/` matching its own `dist/`. **Verify with `npm pack --dry-run`** that the dot-directory is packed (not tested here: no Mira edits allowed); if it is not, keep the canonical copy at `skill/mira/` and point `.claude/skills/mira` at it in the Mira repo via the same sync script.
3. **Mira CI gate** (added to `bun test/run.ts` or a separate step): `bun .claude/skills/mira/scripts/check-mira-sync.ts --root .` fails when `VERSION` ≠ `package.json` version, when an export, method, operator or stage is undocumented, when a cited test title no longer exists (4b in 6.3), or when an open section-9 finding has been fixed and the note is still there. A release bump therefore forces a skill review.
4. **Consumer sync (CATHERINE)**: a script `Backend/scripts/sync-mira-skill.ts`, exposed as `bun run skill:mira`:
   - copies `Backend/node_modules/@paunlagui/mira/.claude/skills/mira/` into `.claude/skills/mira/` and `Backend/.claude/skills/mira/` (Mira is backend-only, so not `Frontend/`);
   - prepends `<!-- generated from @paunlagui/mira <version>; edit upstream in the Mira repo -->` to each file;
   - `--check` mode diffs instead of writing and exits non-zero on any difference. CATHERINE CI (`.github/workflows/backend-ci.yml`) runs `--check` after `bun install`, so a Mira bump without a re-sync fails the build.
   - Not `postinstall` (writing into `.claude/` on every install is surprising) and not a symlink (breaks on Windows, and `.claude/` is committed).
5. **No fleet links in the shipped skill.** The npm package is public; a consumer outside this fleet has no `senior-oracle-engineer`, `project-profile.md` or `fleet-init`. The shipped `SKILL.md` therefore words those as "if your project has a project profile / an Oracle discipline skill, …", and the consumer's sync script appends a small fleet overlay (`overlay.md`, kept in the consumer repo) with the concrete links.
6. **Project facts stay in the consumer**: the synced skill contains none; CATHERINE's facts live in `project-profile.md` (5.1, 5.5), and `fleet-init` checks the synced copy like any other skill.

Until the Mira change in step 2 ships, CATHERINE can run the same sync script with `--from <path to Mira checkout>`.

