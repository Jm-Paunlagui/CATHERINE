# Mira findings: proof run (M-01 .. M-20, plus the §8 recursive-CTE open item)

Target: `@paunlagui/mira` 3.1.1, HEAD `a165395` (the same commit the plan cites). Database: Oracle 19c EE (`oracle19c` container), Mira test schema. Date: 2026-12-07.
Scope: proof only. No Mira `src/`, existing test, README or CATHERINE file was changed. The only new files are under `Mira/test/repro/` (untracked) and this report.

## How the repros run

- Mira uses **`bun test`**, not vitest. `test/run.ts` spawns `bun test`, and the bunfig preload is `test/helpers/setup.ts`.
- The repro files are named `*.repro.ts`, so `bun run test` does not discover them. Run one with:
  `bash test/repro/run.sh ./test/repro/<file>.repro.ts`
- `run.sh` maps Mira's local `.env` names (`DB_HOST`, `DB_PORT`, `DB_APP_SERVICE_NAME`, `APP_DB_USERNAME`, `APP_DB_PASSWORD`) onto the `MIRA_DB_*` names that `fromEnv()` reads.
  - Mira's `.env` has no `MIRA_DB_*` entries, and the preload calls `fromEnv()` at import.
  - No value is echoed. `MIRA_SKIP_PERSIST=1` stops writes to the run-history tables.
- Type-level repros: `node_modules/.bin/tsc -p test/repro/tsconfig.json`. That tsconfig extends the root one and includes only `test/repro/*.types.ts`, so `bun run typecheck` is untouched (it still exits 0).
- Test names starting `DEFECT:` assert the **correct** behaviour, so they fail on today's code.
  - Tests marked "behaviour-proof" / "doc-proof" assert today's behaviour and pass.
  - Every Oracle message below is quoted verbatim from the run. The schema owner is redacted wherever it would appear as `"OWNER".`.
- Full run of all 11 runtime files: **43 tests, 13 pass, 30 fail**. Every fail is a `DEFECT:` or `doc-only` assertion; there were no harness failures. tsc on the type repro gives the 4 expected errors.

## Summary table

| ID | Title | Proof type | Verdict | Repro file | One-line evidence |
| --- | --- | --- | --- | --- | --- |
| M-01 | `mergeFrom` README shape; no `WHEN NOT MATCHED` | doc-only + SQL-shape (stub conn) | **PROVEN** | m01-mergefrom.repro.ts | README call → `undefined is not an object (evaluating 'matchCondition.localField')`; positional form with `whenNotMatched:"insert"` emits no `WHEN NOT MATCHED` |
| M-02 | `connectBy` value without `$PRIOR` | SQL-shape + DB-run | **PARTIAL** | m02-connectby.repro.ts | `{MANAGER_ID:"ID"}` returns 1 row instead of 4 with no error. The JSDoc form itself fails loudly: `ORA-00904: "manager_id": invalid identifier` |
| M-03 | typed `Update` offers `$rename` | type-level + runtime | **PROVEN** | m03-m04-m15.types.ts, m03-m04-runtime.repro.ts | `TS2578: Unused '@ts-expect-error'` (it compiles); runtime `$rename is not supported` |
| M-04 | `$gtAny..$lteAll` typed as scalar list | type-level + SQL-shape + DB-run + doc | **PROVEN** | same two + m12-m16-docs.repro.ts | scalar list compiles, emits `SELECT "undefined" FROM "undefined"` → `ORA-00942`; the real shape is `TS2353`; README mentions none of the 8 operators |
| M-05 | `$unwind` passthrough | SQL-shape + DB-run | **PROVEN** | m05-m06-m17-m18-stages.repro.ts | `SELECT * FROM "MIRA_REPRO_M05_T"`; 2 rows with 4 array elements in total → 2 rows out |
| M-06 | `$facet` row shape and parity | behaviour-proof + DB-run | **PROVEN** | m05-m06-m17-m18-stages.repro.ts | rows tagged `facet_name`; mismatched branches build without error, then `ORA-01789` |
| M-07 | bare filter `$subquery` | SQL-shape + DB-run | **PROVEN** | m07-m08-m20-subquery.repro.ts | `WHERE (SELECT * FROM "MIRA_REPRO_M07_E")` → `ORA-00936: missing expression` |
| M-08 | projection `$subquery.fn` unknown → `COUNT(*)` | SQL-shape | **PROVEN** | m07-m08-m20-subquery.repro.ts | `fn:"median"` → `(SELECT COUNT(*) …)`; the filter side throws `Unsupported aggregate function: $median` |
| M-09 | set-op column check; `SetResultBuilder` operand | SQL-shape + DB-run | **PROVEN** (+1 new defect) | m09-setops.repro.ts | 2-vs-2 columns refused; 2-vs-1 accepted → `ORA-01789`; nested → `undefined is not an object (evaluating 'db.withConnection')`; nested binds collide |
| M-10 | recursive CTE column lookup via `USER_TAB_COLUMNS` | DB-run (control + 3 cases × 4 ways) | **PROVEN**, open item settled | m10-recursive-cte-lookup.repro.ts | synonym / lower-case / other-schema all fail: `ORA-32039` (joinOn), `ORA-32488` (free), `ORA-01789` (`.aggregate`) |
| M-11 | `$lookup` `self` / `cross` / `natural` | SQL-shape + DB-run | **PROVEN** | m11-lookup-jointypes.repro.ts | `self` after `$match NAME='CTO'` returns 3 rows (expected 1); `cross`/`natural` ignore `select` |
| M-12 | `$size` header says `JSON_ARRAY_LENGTH` | doc-only + DB-run | **PROVEN** | m12-m16-docs.repro.ts | code emits `JSON_VALUE("TAGS", '$.size()' RETURNING NUMBER)`; on 19c `ORA-00904: "JSON_ARRAY_LENGTH": invalid identifier` |
| M-13 | unknown `$having` / `$cond.if` op → `=`; `$cond.if` first condition only | SQL-shape | **PROVEN** | m13-m14-having-cond.repro.ts | `$weird` and the typo `$gtee` → `HAVING SUM("A") = :having_0`; second `if` condition dropped |
| M-14 | `$having` pre-scan mutates the caller's pipeline | SQL-shape | **PROVEN (wording corrected; impact larger)** | m13-m14-having-cond.repro.ts | caller array spliced and `_having` added to the stage object; a reused `$group` stage then carries HAVING into a pipeline that has no `$having` |
| M-15 | `createPerformance` returns `Record<string, unknown>` | type-level | **PROVEN** | m03-m04-m15.types.ts | README:1675-1678 as written → `TS18046: 'perf.explainPlan' is of type 'unknown'` |
| M-16 | README stage table incomplete | doc-only | **PROVEN** | m12-m16-docs.repro.ts | 7 stages missing from the table; `$replaceRoot` and `$unwind` appear nowhere in README |
| M-17 | `$replaceRoot {newRoot:"$x"}` | SQL-shape + DB-run | **PROVEN** | m05-m06-m17-m18-stages.repro.ts | `SELECT "TAGS".* FROM …` → `ORA-00964: table name not in FROM list` |
| M-18 | `$group._id` literal / array | SQL-shape + DB-run | **PROVEN** | m05-m06-m17-m18-stages.repro.ts | `"lit" AS "LIT"` → `ORA-00904: "lit": invalid identifier`; `SELECT  FROM` → `ORA-00936` |
| M-19 | `estimatedDocumentCount` reads optimizer stats | DB-run (doc-proof) | **PROVEN** | m19-estimated-count.repro.ts | 25 rows / no stats → 0; stale 25 vs exact 40; synonym → 0; mixed-case → 0 |
| M-20 | two incompatible `$subquery` shapes | SQL-shape + DB-run | **PROVEN** | m07-m08-m20-subquery.repro.ts | filter shape in a projection → `COUNT(*)`=4 (expected AVG 200/60); projection shape in a filter → `ORA-01427` |
| M-21 (new) | nested set op: bind re-key collision | SQL-shape + DB-run | **PROVEN** | m09-setops.repro.ts | inner and outer `qb2` both become `:set2_where_ID_0`; asked for IDs 1, 2, 3 and got `[1]` |

**Verdict counts (M-01..M-20):**
- PROVEN: 19. M-14 is among them; its wording is corrected and its impact is larger than the plan says.
- PARTIAL: 1 (M-02). The defect is proven, but the mechanism the finding states is disproven: the JSDoc value fails loudly with ORA-00904, it does not give a silent wrong tree.
- DISPROVEN: 0.
- CANNOT-PROVE: 0.
- One new defect found while proving M-09 (M-21).

## Per-finding detail

Commands are run from `/Users/carolnicole/WebAndCloudDevelopment/Mira`. The `[repro]` lines are the tests' own log output, quoted from the run.

### M-01 `mergeFrom`
`bash test/repro/run.sh ./test/repro/m01-mergefrom.repro.ts`
```
[repro] README form error: undefined is not an object (evaluating 'matchCondition.localField')
[repro] statements sent: []
[repro] emitted SQL: MERGE INTO "EMPLOYEES" tgt
USING "TEMP_EMPLOYEES" src
ON (tgt."ID" = src."ID")
WHEN MATCHED THEN UPDATE SET tgt."SALARY" = src."SALARY"
(fail) … DEFECT: positional form ignores whenNotMatched: 'insert' (no WHEN NOT MATCHED emitted)
```
- The README object form crashes before any SQL is sent.
- `whenNotMatched` is silently dropped; the type `MergeFromOptions` (OracleCollection.ts:276) does not have it.
- The README call was invoked through an `as any` cast, so the compile-time rejection was not separately captured. The signature `(sourceTable: string, …)` makes the object argument a type error.

### M-02 `connectBy` without `$PRIOR`
`bash test/repro/run.sh ./test/repro/m02-connectby.repro.ts`
```
[repro] JSDoc form SQL: SELECT "MIRA_REPRO_M02_EMP".* FROM "MIRA_REPRO_M02_EMP" START WITH "MANAGER_ID" IS NULL CONNECT BY NOCYCLE "prior" = "id" AND "to" = "manager_id"
[repro] JSDoc form DB error: DB op failed [appDb]: [OracleCollection.connectBy] ORA-00904: "manager_id": invalid identifier
[repro] { MANAGER_ID: 'ID' } SQL: SELECT LEVEL, "MIRA_REPRO_M02_EMP".* FROM "MIRA_REPRO_M02_EMP" START WITH "MANAGER_ID" IS NULL CONNECT BY NOCYCLE "MANAGER_ID" = "ID"
[repro] rows (no PRIOR): [["CEO",1]]
[repro] rows ($PRIOR form, control): [["CEO",1],["CTO",2],["Dev1",3],["CFO",2]]
```
Verdict PARTIAL. The JSDoc example `{ prior: "id", to: "manager_id" }` does **not** give a silent wrong tree. It fails loudly (ORA-00904), because `"prior"`/`"to"`/lower-case names are not columns. The silent wrong result comes from a real column without `$PRIOR` (1 row instead of 4, no error). The defect and the fix (throw `TypeError`, fix the JSDoc) both stand.

### M-03 `$rename` in typed `Update`
`node_modules/.bin/tsc -p test/repro/tsconfig.json`
```
test/repro/m03-m04-m15.types.ts(16,1): error TS2578: Unused '@ts-expect-error' directive.
```
`bash test/repro/run.sh ./test/repro/m03-m04-runtime.repro.ts`
```
[repro] parseUpdate($rename): [updateParser] $rename is not supported. Use ALTER TABLE to rename columns.
```
So `emp.updateOne({ID:1}, { $rename: { NAME: "FULL_NAME" } })` compiles, and it always throws at run time.

### M-04 `$gtAny … $lteAll`
tsc (same command):
```
test/repro/m03-m04-m15.types.ts(20,1): error TS2578: Unused '@ts-expect-error' directive.
test/repro/m03-m04-m15.types.ts(23,37): error TS2353: Object literal may only specify known properties, and 'collection' does not exist in type 'readonly number[]'.
```
Runtime (m03-m04-runtime):
```
[repro] scalar-list $gtAny SQL: WHERE "SALARY" > ANY (SELECT "undefined" FROM "undefined")
[repro] object $gtAll with where: {"whereClause":"WHERE \"SALARY\" > ALL (SELECT \"AMT\" FROM \"BONUS\")","binds":{}}
[repro] scalar-list $gtAny at Oracle: DB op failed [appDb]: [QueryBuilder._execute] ORA-00942: table or view does not exist
```
- Doc half (m12-m16-docs): `[repro] ANY/ALL operators mentioned in README: []`.
- Summary of the three halves:
  - The type accepts what fails at run time.
  - The type rejects what works.
  - The README section that `typed/table.ts:84` points to does not exist.
  - A `where` key is silently ignored (behaviour-proof).

### M-05 `$unwind`
`bash test/repro/run.sh ./test/repro/m05-m06-m17-m18-stages.repro.ts`
```
[repro] $unwind SQL: SELECT * FROM "MIRA_REPRO_M05_T"
[repro] $unwind rows (2 rows in, 4 array elements): 2
```
README:383/398 already documents `$jsonTable` as the array-exploding stage, so the proposed "use `$jsonTable`" message has a target.

### M-06 `$facet`
```
[repro] $facet rows (parity case): [{"facet_name":"a","R":"N"},{"facet_name":"a","R":"S"},{"facet_name":"b","R":"N"},{"facet_name":"b","R":"S"}]
[repro] Mira build of mismatched facets: NO ERROR
[repro] Oracle on mismatched facets: DB op failed [appDb]: [OracleCollection.aggregate] ORA-01789: query block has incorrect number of result columns
```
- README mentions `$facet` only at :1491, about nested `WITH` hoisting. It says nothing about the row shape or the parity rule.
- A second case also ran without error: a `$group` facet (2 columns) against a `$project {R,A}` facet (2 columns). Parity is counted by column count only; names and types are not checked.

### M-07 bare `$subquery`
`bash test/repro/run.sh ./test/repro/m07-m08-m20-subquery.repro.ts`
```
[repro] bare $subquery SQL: WHERE (SELECT * FROM "MIRA_REPRO_M07_E")
[repro] bare $subquery at Oracle: DB op failed [appDb]: [QueryBuilder._execute] ORA-00936: missing expression
```

### M-08 projection `$subquery.fn`
```
[repro] fn: 'median' SQL: SELECT t0."ID", (SELECT COUNT(*) FROM "MIRA_REPRO_M07_E") AS "X" FROM "MIRA_REPRO_M07_E" t0
[repro] filter-side unknown aggregate: [filterParser.$subquery] Unsupported aggregate function: $median. Use SUM, AVG, MIN, MAX or COUNT.
```

### M-09 set operations
`bash test/repro/run.sh ./test/repro/m09-setops.repro.ts`
```
[repro] 2 vs 2 columns: [SetResultBuilder] Column counts differ between queries
[repro] 2 vs 1 SQL: (SELECT t0."A", (SELECT COUNT(*) FROM "MIRA_REPRO_M09_T") AS "S" FROM "MIRA_REPRO_M09_T" t0)
UNION
(SELECT "A" FROM "MIRA_REPRO_M09_T" t0)
[repro] 2 vs 1 at Oracle: DB op failed [appDb]: [SetResultBuilder.toArray] ORA-01789: query block has incorrect number of result columns
[repro] nested toArray: undefined is not an object (evaluating 'db.withConnection')
```
- The check gives both a false positive and a false negative, against the JSDoc at `setOperations.ts:29` ("The constructor validates this when projections are set").
- A nested `SetResultBuilder` builds valid SQL but crashes in `toArray`, at `this._qb1.db`.

### M-21 (new) nested set op bind collision
Found while proving M-09; same file.
```
[repro] nested binds: {"where_ID_0":1,"set2_where_ID_0":3}
[repro] placeholder :set2_where_ID_0 used: 2
[repro] rows from built SQL (IDs 1,2 exist; asked for 1,2,3): [1]
```
`_buildSQL` re-keys `qb2`'s binds with a fixed `set2_` prefix (`setOperations.ts:~122-136`). With nesting, the inner `qb2` and the outer `qb2` both become `set2_where_ID_0`, so the second value overwrites the first and ID 2 is lost **silently**.
- Today this is masked because a nested operand crashes in `toArray` (M-09).
- If M-09 is fixed by accepting a `SetResultBuilder` operand, this becomes a silent wrong-rows bug. Fix both together, for example with a per-level or counter-based prefix.

### M-10 recursive CTE column lookup, and the §8 open item
`bash test/repro/run.sh ./test/repro/m10-recursive-cte-lookup.repro.ts`
- **Control** (upper-case table in our own schema), all 4 ways succeed:
  - `columnsFound: ["ID","NAME","MANAGER_ID"]`
  - `joinOn_rows: 3`
  - `aggregate_rows: 3`
  - `free_rows: 13`
  - `set_toArray: NO ERROR`
- Each case runs the same data through `columnsFound: []`, and every terminal fails.
- **Case 1: private synonym** `MIRA_REPRO_M10_SYN` → own table:
```
joinOn_toArray:   … [RecursiveCTEResult.toArray] ORA-32039: recursive WITH clause must have column alias list
joinOn_aggregate: … [RecursiveCTEResult.aggregate] ORA-01789: query block has incorrect number of result columns
free_toArray:     … [RecursiveCTEResult.toArray] ORA-32488: WITH clause element did not have a column alias list
set_toArray:      [withRecursiveCTE] set.NAME: MIRA_REPRO_M10_SYN has no such column (set can only compute the anchor table's columns).
```
- **Case 2: quoted lower-case table** `"mira_repro_m10_mc"`: identical codes (ORA-32039 / ORA-01789 / ORA-32488 / `set.NAME … has no such column`).
- **Case 3: another schema.** A table in the simulation schema, granted SELECT and reached through a synonym in the test schema: identical codes again.
  - `quoteIdentifier("S.T")` yields one identifier `"S.T"`, so a synonym is the only way to name another schema's table.
- Fallback SQL as emitted (synonym case):
  ```
  WITH "ORG" AS ( SELECT t0.*, 1 AS "LVL" FROM "MIRA_REPRO_M10_SYN" t0 WHERE "MANAGER_ID" IS NULL UNION ALL SELECT e.*, o."LVL" + 1 AS "LVL" FROM "MIRA_REPRO_M10_SYN" e JOIN "ORG" o ON e."MANAGER_ID" = o."ID" ) SELECT * FROM "ORG"
  ```
- **Open item settled:**
  - The agent's expectation of ORA-32039 is right for the `joinOn` + `.toArray()` path.
  - The free-recursion path (`joinOn: {}` + `while`, which adds `CYCLE`) gives **ORA-32488** instead.
  - `.aggregate()` gives **ORA-01789**. The source explains the different shape: `RecursiveCTEResult.aggregate` (`cteBuilder.ts:400-409`) builds `cols = [...colNames, "LVL"]`. With no columns found, that is a CTE column list of only `("LVL")` over a wildcard anchor (`t0.*, 1 AS "LVL"`), which gives a column-count mismatch rather than a missing alias list.
- Consequence: the wildcard fallback branch (`cteBuilder.ts:329-347`) never produces a statement Oracle 19c accepts, for any recursive form. It is dead code that converts "lookup missed" into three different Oracle errors.
- The fix stands: resolve columns via `ALL_TAB_COLUMNS` plus synonym resolution, using the exact name, and throw a Mira error when no columns are found.

### M-11 `$lookup` special join types
`bash test/repro/run.sh ./test/repro/m11-lookup-jointypes.repro.ts`
```
[repro] self SQL: WITH "stage_0" AS (SELECT * FROM "MIRA_REPRO_M11_EMP" WHERE "NAME" = :where_NAME_0)
SELECT t1.*, t2.* FROM "MIRA_REPRO_M11_EMP" t1 INNER JOIN "MIRA_REPRO_M11_EMP" t2 ON t1."MGR" = t2."ID"
[repro] self rows (expected: only CTO's reports = 1 row): 3
[repro] left+select (control): SELECT O.*, "C"."NAME" FROM O LEFT OUTER JOIN "C" "C" ON O."CID" = "C"."ID"
[repro] cross+select: SELECT O.*, "C".* FROM O CROSS JOIN "C" "C"
[repro] natural+select: SELECT * FROM O NATURAL JOIN "C"
```
The `$match` CTE is built and then ignored: it is dead in the WITH list.

### M-12 `$size` header
`bash test/repro/run.sh ./test/repro/m12-m16-docs.repro.ts`
```
[repro] header line: *   $size (JSON_ARRAY_LENGTH)
[repro] emitted: SELECT JSON_VALUE("TAGS", '$.size()' RETURNING NUMBER) AS "N" FROM "T"
[repro] JSON_ARRAY_LENGTH on this 19c: DB op failed [appDb]: ORA-00904: "JSON_ARRAY_LENGTH": invalid identifier
```

### M-13 unknown operators
`bash test/repro/run.sh ./test/repro/m13-m14-having-cond.repro.ts`
```
[repro] $having $weird SQL: SELECT "R", SUM("A") AS "TOTAL" FROM "T" GROUP BY "R" HAVING SUM("A") = :having_0
[repro] $having $gtee SQL: SELECT "R", SUM("A") AS "TOTAL" FROM "T" GROUP BY "R" HAVING SUM("A") = :having_0
[repro] $cond two conditions SQL: SELECT CASE WHEN "A" > :cond_0 THEN :agg_1 ELSE :agg_2 END AS "X" FROM "T"
[repro] $cond $weird SQL: SELECT CASE WHEN "A" = :cond_0 THEN :agg_1 ELSE :agg_2 END AS "X" FROM "T"
```
The typo case (`$gtee` meant as `$gte`) shows the practical harm: an equality filter, wrong rows, and no error.

### M-14 caller pipeline mutation
```
[repro] pipeline before: [{"$group":{"_id":"$R","total":{"$sum":"$A"}}},{"$having":{"total":{"$gt":1}}}]
[repro] pipeline after: [{"$group":{"_id":"$R","total":{"$sum":"$A"}},"_having":{"total":{"$gt":1}}}]
[repro] group object keys after: ["_id","total"]
[repro] second pipeline (no $having) SQL: SELECT "R", SUM("A") AS "TOTAL" FROM "T" GROUP BY "R" HAVING SUM("A") > :having_0
```
- Correction: `_having` is added to the caller's **stage object** (`{ $group: … }`), not to the inner `$group` object; the inner object's keys are unchanged.
- The impact is larger than the plan says. A `$group` stage object reused in a second pipeline that has no `$having` silently gets the HAVING, and returns wrong rows.

### M-15 `createPerformance` type
tsc:
```
test/repro/m03-m04-m15.types.ts(29,22): error TS18046: 'perf.explainPlan' is of type 'unknown'.
```
The line is README:1675-1678 verbatim (`const perf = createPerformance(db); … await perf.explainPlan(users.find(…))`). It works at run time; it is a types-only defect.

### M-16 README stage table
```
[repro] code stages: ["$match","$group","$sort","$limit","$skip","$count","$project","$addFields","$lookup","$connectBy","$jsonTable","$lateralJoin","$out","$merge","$matchRecognize","$bucket","$facet","$replaceRoot","$unwind","$having"]
[repro] README rows: ["$match","$group","$project","$addFields","$sort","$limit","$skip","$count","$lookup","$having","$out","$merge","$bucket"]
[repro] missing from README table: ["$connectBy","$jsonTable","$lateralJoin","$matchRecognize","$facet","$replaceRoot","$unwind"]
[repro] missing stage mentioned anywhere in README?: {"$connectBy":true,"$jsonTable":true,"$lateralJoin":true,"$matchRecognize":true,"$facet":true,"$replaceRoot":false,"$unwind":false}
```
Five of the seven are documented elsewhere in README but missing from the table. `$replaceRoot` and `$unwind` are undocumented anywhere.

### M-17 `$replaceRoot`
```
[repro] $replaceRoot SQL: SELECT "TAGS".* FROM "MIRA_REPRO_M05_T"
[repro] $replaceRoot at Oracle: DB op failed [appDb]: [OracleCollection.aggregate] ORA-00964: table name not in FROM list
```

### M-18 `$group._id`
```
[repro] _id literal SQL: SELECT "R" AS "REG", "lit" AS "LIT" FROM "MIRA_REPRO_M05_T" GROUP BY "R", "lit"
[repro] _id literal at Oracle: DB op failed [appDb]: [OracleCollection.aggregate] ORA-00904: "lit": invalid identifier
[repro] _id array SQL: SELECT  FROM "MIRA_REPRO_M05_T"
[repro] _id array at Oracle: DB op failed [appDb]: [OracleCollection.aggregate] ORA-00936: missing expression
```

### M-19 `estimatedDocumentCount`
`bash test/repro/run.sh ./test/repro/m19-estimated-count.repro.ts` (both tests pass; they assert today's behaviour)
```
[repro] no stats: estimated vs exact: {"estimated":0,"exact":25}
[repro] after stats / after 15 more rows (exact 40) / via synonym / mixed-case (exact 25): {"afterStats":25,"stale":25,"viaSyn":0,"mixed":0,"exact":40,"exactMixed":25}
```
- Rows were added with conventional single-row INSERTs, so 19c online statistics do not apply.
- For the mixed-case table, `DBMS_STATS.GATHER_TABLE_STATS` needed the name quoted. The first attempt with the bare name returned `ORA-20000: Unable to analyze TABLE "<OWNER>"."MIRA_REPRO_M19_MC", insufficient privileges or does not exist`. That was harness setup, not Mira.

### M-20 two `$subquery` shapes
```
[repro] filter-shape in projection SQL: SELECT t0."ID", (SELECT COUNT(*) FROM "MIRA_REPRO_M07_E") AS "AVG_SAL" FROM "MIRA_REPRO_M07_E" t0 ORDER BY "ID" ASC
[repro] rows: [{"ID":1,"AVG_SAL":4},{"ID":2,"AVG_SAL":4},{"ID":3,"AVG_SAL":4},{"ID":4,"AVG_SAL":4}]
[repro] projection-shape in filter SQL: WHERE "SAL" > (SELECT "SAL" FROM "MIRA_REPRO_M07_E")
[repro] projection-shape in filter at Oracle: DB op failed [appDb]: [QueryBuilder._execute] ORA-01427: single-row subquery returns more than one row
```
Using one shape where the other is expected gives a silent wrong value in a projection (`AVG_SAL` = 4 for every row; it should be 200/200/60/60), and an Oracle error in a filter.

## Which fixes are now justified

Code fixes, each backed by a failing `DEFECT:` repro:
- **M-02**: throw `TypeError` when a `connectBy` value lacks `$PRIOR`; fix the JSDoc.
- **M-03, M-04, M-15**: type changes.
  - M-03: remove `$rename` from `Update`.
  - M-04: type `$gtAny`… as `{ collection; field }`.
  - M-15: return a named interface.
  - M-04 also needs a runtime guard, because a non-object operand emits `"undefined"`.
- **M-05, M-17**: throw instead of passing through.
- **M-07, M-08, M-13, M-18**: throw on invalid input instead of emitting `=` / `COUNT(*)` / a bad identifier / empty SELECT.
- **M-09 + M-21**: count with `buildProjection`. Either support nested operands with collision-free bind prefixes, or throw `TypeError`. Fix the two together.
- **M-10**: column lookup via `ALL_TAB_COLUMNS` + synonyms with the exact name. Throw when nothing is found, because the fallback branch is unusable on 19c.
- **M-11**: throw for `self` after another stage, and for `select` with `cross`/`natural` (or document it).
- **M-14**: copy the pipeline and its stage objects before the pre-scan. This is more urgent than the plan rated it, because of the shared-stage wrong-result case.
- **M-20**: accept one shape in both places, or throw on the other shape's keys.
- **M-06**: an optional column-count check.
- **M-01**: an insert branch only if wanted.

Doc fixes, proven drift:
- **M-01**: README :1170-1175.
- **M-04**: README ANY/ALL section.
- **M-06**: `$facet` row shape and parity.
- **M-12**: header comment.
- **M-16**: complete the stage table.
- **M-19**: the `estimatedDocumentCount` JSDoc/README must say "optimizer stats; 0 with none, stale, own schema upper-case names only".

**Disproven:** none.

**Overstated parts (wrong assumptions in the plan):**
- M-02 (PARTIAL): the JSDoc example errors loudly. The silent case is a real column without `$PRIOR`.
- M-14: the mutation lands on the stage object, not on the `$group` object.

## Existing tests and sim stages that lock today's behaviour

These must change in the same commit as the corresponding fix. Line numbers are at `a165395`. Items marked **new** are pins the plan did not list.

| Finding | Pinned by |
| --- | --- |
| M-02 | **new**: `test/unit/builders.test.ts:677` (`connectBy: { A: "B" }` → `CONNECT BY NOCYCLE "A" = "B"`; the test title says "non-PRIOR condition"). **new**: `test/unit/errorPaths.test.ts:112` (`connectBy({ connectBy: { M: "P" } })` → `[]`). The plan says M-02 has no pin; that is wrong |
| M-05 | `test/unit/builders.test.ts:312`. **new**: `test/security/fuzz.test.ts:169` (base call `$lookup → $unwind → $replaceRoot "$o"` must build SQL: `expect(seen.length).toBeGreaterThan(0)`). **new**: `sim/stages/05-reports.ts:163-164` ("pass-through on relational rows"). **new**: `test/performance/buildBench.ts:56` uses `$unwind` |
| M-07 | `test/unit/builders.test.ts:188-189` |
| M-08 | `test/unit/builders.test.ts:765` (`DFL: { fn: "nope" }` → `COUNT(*)`) |
| M-11 | `test/unit/builders.test.ts:649-651` pin the exact `self`/`cross`/`natural` SQL. A fix scoped to "throw only with `select` / after another stage" leaves them passing; a fix that changes those shapes breaks them |
| M-13 | `test/unit/builders.test.ts:330-342` (`$weird` → `=`, `:having_6`). **new**: `test/unit/builders.test.ts:372` and `:383` (`$cond` `$weird` → `CASE WHEN "A" = :cond_7`) |
| M-17 | `test/unit/builders.test.ts:313-315`. **new**: `test/security/fuzz.test.ts:169`. **new**: `sim/stages/05-reports.ts:163` (`$replaceRoot { newRoot: "$" }`) |
| M-18 | `test/unit/builders.test.ts:321`, `:327` |
| M-01 | `sim/stages/04-backoffice.ts:49` asserts that `mergeFrom` does **not** insert an unknown SKU. An opt-in insert branch keeps it passing; a default insert would break it |
| M-15 | No assertion pins the type. Callers cast the result: `test/unit/errorPaths.test.ts:309-326`, `test/integration/schema.test.ts:13`, `test/integration/defects.test.ts:198`, `sim/stages/07-performance.ts:12`, `sim/lib/context.ts:94,102`. A cast from a named interface to an unrelated object type can become TS2352 and need `as unknown as`. **Not verified** |
| M-03, M-04 | Runtime pins stay valid: `builders.test.ts:289` (`$rename` throws), `:228-235` (object form), `validate.test.ts:118-119` (`$rename` left alone by `validateUpdate`). No type test pins them |
| M-19 | `test/integration/collection.test.ts:48-50`, `test/integration/schema.test.ts:141`, `test/unit/errorPaths.test.ts:109`, `sim/stages/07-performance.ts:26`. These are unaffected by a doc-only fix |
| M-10 | **new**: `test/unit/builders.test.ts:838`, `:840`, `:842` assert the wildcard fallback SQL (`_buildSQL()` with no columns → `SELECT t0.*, 1 AS "LVL" FROM`, and so on). **new**: `test/unit/errorPaths.test.ts:335-347`. Its stub answers `sql.includes("USER_TAB_COLUMNS")` with no rows and expects the fallback to run (`/RecursiveCTEResult/` on ORA-32044, then `[]`). A fix that throws on no columns, or that queries `ALL_TAB_COLUMNS`, breaks both |
| M-09 / M-21 | `test/unit/builders.test.ts:848-849` pin the `set2_` bind naming for a non-nested union. A collision fix scoped to nesting keeps them; a new prefix scheme for every union breaks them. `:857-859` (`{A:1}` vs `{A:1,B:1}` throws; `{A:1}` vs `{B:1}` does not) stays valid if the count comes from `buildProjection` |
| M-14 | `test/unit/builders.test.ts:330-342` runs the pre-scan, but asserts only the SQL and bind count, not the caller's array. Covered, but not pinned |
| M-06, M-12, M-16, M-20 | Covered by tests (coverage threshold is 100% lines), none of which assert the behaviour a fix would change. M-12 and M-16 are comment/README only |

## Repro files created (all untracked, under `/Users/carolnicole/WebAndCloudDevelopment/Mira/test/repro/`)

- `run.sh`: runner. It maps `.env` to `MIRA_DB_*` without echoing values.
- `tsconfig.json`: type-repro config. It extends the root config and includes `./*.types.ts` only.
- `_repro.ts`: helpers. It provides owner redaction, drop-by-exact-name and a leftovers check.
- `m01-mergefrom.repro.ts`
- `m02-connectby.repro.ts`
- `m03-m04-m15.types.ts`
- `m03-m04-runtime.repro.ts`
- `m05-m06-m17-m18-stages.repro.ts`
- `m07-m08-m20-subquery.repro.ts`
- `m09-setops.repro.ts` (also M-21)
- `m10-recursive-cte-lookup.repro.ts`
- `m11-lookup-jointypes.repro.ts`
- `m12-m16-docs.repro.ts`
- `m13-m14-having-cond.repro.ts`
- `m19-estimated-count.repro.ts`
- `zz-cleanup-check.repro.ts`: run last.

## Database cleanliness

`bash test/repro/run.sh ./test/repro/zz-cleanup-check.repro.ts` checks `USER_TABLES`, `USER_VIEWS`, `USER_SYNONYMS` and `USER_RECYCLEBIN` for `MIRA\_REPRO\_%`, case-insensitive, in both schemas:
```
[repro] test schema MIRA_REPRO_%: ["TABLE MIRA_REPRO_TX"]
[repro] sim schema MIRA_REPRO_%: []
 2 pass
```
- `MIRA_REPRO_TX` **existed before this run**. The first probe, before any repro had been written, already listed it. Nothing in Mira's `src/`, `test/` or `sim/` references it. It was not touched.
- Every object these repros created was dropped by exact name with `PURGE`. That includes:
  - `MIRA_REPRO_M10_OS` in the simulation schema, with its grant;
  - the lower-case `mira_repro_m10_mc` and `mira_repro_m19_mc`.
- Each file's `afterAll` also asserts that its own names are gone.
