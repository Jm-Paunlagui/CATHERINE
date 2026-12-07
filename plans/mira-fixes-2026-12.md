# Mira fixes — tracker (2026-12)

Repo: `/Users/carolnicole/WebAndCloudDevelopment/Mira`, branch `fix/mira-findings-m01-m21` (not published to npm).
Evidence: [`mira-findings-proof.md`](mira-findings-proof.md). Design: [`mira-skill-design.md`](mira-skill-design.md).
Versioning plan (owner-locked 2026-12-08): 3.1.2 patch → 3.2.0 minor → 4.0.0 major (memory: `mira-versioning-plan`).

## Rules (owner)
1. **Prove before fix.** A fix starts from a failing repro or command output that shows the defect. No proof, no change.
2. Classify every finding by what **today's behaviour** does:
   - Oracle/Mira already **errors** → fix may ship in a patch (make it work if the semantics are unambiguous, otherwise a clear Mira error). Error → error or error → works never breaks a working caller.
   - Today **returns rows** (silent wrong) → behaviour change → **defer to 3.2.0**, record here, do not fix in the patch.
3. Never touch a table that is not `MIRA_*` temp; clean up; DB must be clean at the end.
4. No `any`, no `as unknown as`. Tests: `TZ=UTC bun test/run.ts` (env mapped from Mira `.env`, pool uncapped).
5. Agents never commit. The orchestrator verifies independently, then commits and pushes.

## Baseline (before 3.1.2 batch 2)
Commit `337b2a5`. typecheck clean; suite 788 pass / 0 fail (TZ=UTC); repros 15 pass / 28 fail; tsc on repro = 4 expected errors; DB clean.

## 3.1.2 candidates

| ID | Finding | Today | Class | Status |
| --- | --- | --- | --- | --- |
| M-14 | `$having` pre-scan mutates caller | wrong rows on reuse | bug fix, SQL unchanged | ✅ done `337b2a5` |
| M-01/02/06/12/16/19 | docs / JSDoc | n/a | docs | ✅ done `337b2a5` |
| M-18a | `$group` that emits no SELECT columns (array/null/{}/missing `_id` without accumulators, empty `$rollup`/`$groupingSets`) | ORA-00936 (`SELECT  FROM`) | error → clear `TypeError` (guard on `selectParts.length === 0`) | ✅ done |
| M-17a | `$replaceRoot {newRoot:"$x"}` where `x` is not the current source | ORA-00964 | error → clear `TypeError` (equality exemption keeps `$T`/`$stage_N`/`"$"` working) | ✅ done |
| M-07 | bare filter `$subquery` | ORA-00936 on 19c; **23ai unproven** (README claims 23ai, CI runs 23ai Free) | **DEFERRED to 3.2.0** (cannot prove it errors on every supported version) | ⏸ deferred |
| M-11 | `$lookup` `self` after another stage / `cross` / `natural` | returns rows (self: 3 rows, expected 1; DB-proved) | silent ⇒ **DEFERRED to 3.2.0** (cross/natural also need a DB-run repro) | ⏸ deferred |
| M-18b/c, M-17c | array `_id` with accumulators; literal `_id` member; non-`$` `newRoot` | returns rows (silent) | **DEFERRED to 3.2.0** | ⏸ deferred |

## Deferred (not in this batch)
3.2.0: M-13, M-02 behaviour, M-05, M-08, M-20, M-09 + M-21 (together), M-10, M-07 (needs a 23ai proof), M-11 (self/cross/natural), M-18b, M-18c, M-17c. Unproven side notes for 3.2.0: `cross`/`natural` + `on` shapes and `self` + `on` (not DB-run). 4.0.0: M-03, M-04, M-15.

## Log
- 2026-12-08 tracker opened; baseline above. Planner dispatched.
- 2026-12-08 planner (Opus) classified: M-18a and M-17a patch-OK (error→clear error); M-07, M-11, M-18b/c, M-17c deferred. Orchestrator decision: M-07 deferred (no 23ai proof). Executor dispatched for steps 1–2.
- 2026-12-08 executor done, verified independently: typecheck clean; suite 793 pass / 0 fail (TZ=UTC) with coverage 100/100; repros 15 pass / 28 fail (unchanged; M-17/M-18 repro failures now carry the new Mira messages); repro tsc 4 expected errors; cleanup 2 pass (only pre-existing MIRA_REPRO_TX). Committed + pushed on fix/mira-findings-m01-m21 (3.1.2 batch 2).
- Open (owner): `MIRA_REPRO_TX` table pre-existed in the test schema, unreferenced by Mira — delete? Not publishing/tagging 3.1.2 until asked.
