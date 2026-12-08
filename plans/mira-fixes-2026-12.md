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
- 2026-12-08 Mira PR #41 opened for 3.1.2 (not merged, not published to npm — owner away, explicitly skip npm). Branch `fix/mira-3.2.0` cut from `656e790` for the 3.2.0 minor. Owner away: agents pick the CONSERVATIVE option (clear throw over new semantics), log every owner-level decision here instead of asking. M-07 stays deferred (no 23ai available). Planner dispatched for 3.2.0.
- 2026-12-08 Mira main history was rewritten on the remote (Aumovio wording scrubbed from `.claude`; v3.1.1 tag = 48c488c). Local main was stale → 3.1.2 commits rebased onto origin/main (79872c0, 0b9fadf), pushed as `fix/mira-3.1.2`; PR #41 closed as superseded by **PR #42**. A force-push of the old branch was (rightly) denied; not retried. Mira CI runs real Oracle 23ai (thin+thick) — a route to prove/disprove M-07 on 23ai later.
- 2026-12-08 3.2.0 plan received (Opus). Orchestrator OVERRIDES of planner owner-level decisions (they would break queries that are correct today, contradicting the 3.2.0 contract): M-18b throws only for array `_id` containing a `"$COL"` member (silent-ignored grouping); `[1]`/literal-only arrays unchanged. M-18c stays DEFERRED (guard cannot tell `{R:1}` real column from a bad literal without schema). M-20: `aggregate:"$count"` in a projection keeps working. Executor dispatched on branch `fix/mira-3.2.0`.
- 2026-12-08 **3.1.2 shipped**: PR #42 merged (all 9 CI jobs green; thick-failover first run was a 30-min runner cancel, green on re-run), GitHub release v3.1.2 at 46f863e, notes flag "not published to npm". PR #41 closed as superseded.
- 2026-12-08 **3.2.0 implemented** on `fix/mira-3.2.0` (executor hit the 5h limit mid-run, resumed from its saved state). Independently verified: typecheck clean; suite 813 pass / 0 fail, coverage 100/100; old repros 18/25 (as planned); new `v320-*` repros 17/0 after fix (failing before: m13 0/3, m17c 0/1, m18 0/1, m08 1/3, m09 0/3, m11 1/4); repro tsc 4 expected; DB clean (only pre-existing MIRA_REPRO_TX); build OK. CHANGELOG date corrected 12-07 → 12-08. Commit f41fb7a (rebased on origin/main), **PR #43**.
- Deviations to review (owner): (a) M-05 `$unwind` now always throws; the sim's old pass-through row-count check was replaced by a `rejects` check — revert that one step if you prefer pass-through for non-array values. (b) M-13: `{A:{}, B:{$gt:1}}` (empty first condition) now throws. (c) M-18c, M-07, M-22, M-23 not fixed (listed under "Not changed" in MIGRATION-3.2.md). (d) Remaining proof gap: M-07 needs a 23ai run — Mira CI has real 23ai containers, a repro can be run there.
- 2026-12-08 **3.2.0 shipped**: PR #43 merged (all 9 CI jobs green; `Oracle 23ai (thick mode, easy)` hung to the 30-min runner timeout once, green on re-run — second thick-mode hang-then-pass seen after PR #42, pre-existing flake, not investigated further). GitHub release **v3.2.0** at 10d19d0, notes flag "not published to npm" and point at docs/MIGRATION-3.2.md. No npm publish (owner instruction).
- Open: 4.0.0 (M-03, M-04, M-15) not started; M-07 needs 23ai proof; M-18c/M-22/M-23 deferred; `MIRA_REPRO_TX` pre-existing table (drop?); CATHERINE Backend still on `@paunlagui/mira ^3.1.1` — it cannot take 3.1.2/3.2.0 until they are published to npm; then re-run the Backend suite against it (3.2.0 has behaviour changes) before bumping.
- 2026-12-08 **Published to npm** by owner (2FA): @paunlagui/mira 3.1.2 and 3.2.0, `latest` = 3.2.0 (registry took a few minutes after the 202). GitHub release notes updated with install lines. `MIRA_REPRO_TX` dropped (was empty, unreferenced; in recycle bin). `$unwind` throw kept (owner).
- 2026-12-08 CATHERINE Backend trial on 3.2.0 (branch `chore/mira-3.2.0`): only `$group` with string `_id` is used of the changed areas; typecheck + lint clean; 327 files / 5494 tests pass; coverage 98.10/95.11/97.87/98.46. Tests fake Mira, so no live-DB run of the Backend queries.

## 4.0.0 (branch `feat/mira-4.0.0`, base `10d19d0` = v3.2.0), 2026-12-08

### Proof (before any fix)
- Type repro `test/repro/m03-m04-m15.types.ts`: 4 errors (TS2578 x2, TS2353, TS18046). `tsc -p .` exit 0.
- Runtime repro `m03-m04-runtime.repro.ts`: 3 pass / 1 fail. A scalar list on `$gtAny` builds `SELECT "undefined" FROM "undefined"` (ORA-00942). `where` in the operand is silently dropped.

### Scope
- M-03: remove `$rename` from the typed `Update`.
- M-04: type ANY/ALL operands as `{ collection, field }`; runtime `TypeError` for other shapes.
- M-04 extra key: throw only for `where` with a value other than `undefined`. Other extra keys keep working (only `where` is proven wrong).
- M-15: `createPerformance` returns the `MiraPerformance` type alias (an interface would cause TS2352 on 3.x casts).

### Added to scope: `buildAnyAllSubquery` injection (owner: "proceed")
- Proof: new test failed on the 4.0.0 code; returned `ANY) OR 1=1 -- (SELECT "AMT" FROM "O")`.
- Fix: only `ANY`, `ALL`, `SOME` (any case) are accepted, else `TypeError`. Present in tags v3.0.0 to v3.2.0.
- Commit `c5ae13f`, **local only, not pushed**: the Mira repo is public and no fixed version is on npm. Owner decides disclosure timing.

### Result
- `f592be8` (4.0.0 types and guard) pushed, PR https://github.com/Jm-Paunlagui/Mira/pull/44 (open). No release, no npm.
- Removed `(ORA-00942)` from the new `TypeError` message: CATHERINE `ErrorHandlerMiddleware` and Mira `_oraCode` match `ORA-\d+` and would read it as a database error.
- On `c5ae13f` (includes `f592be8`): 817 pass / 0 fail, coverage 100% lines and functions, smoke and package check OK, runtime repro 2 pass / 2 fail (both fails are the fixed defects), typechecks clean.
- Not verified locally: Thick mode, Oracle 23ai, sim stage 07 at runtime.

### Not in 4.0.0, owner decides
- M-07 (needs a 23ai probe), M-18c (recommend no), M-22 (recommend 4.1.0), M-23 (recommend 4.0.x), `createView` typed-query parity (4.1.0).

## 3.2.1 security patch (owner chose "publish together"), 2026-12-08
- All local, **nothing pushed** until the owner says go.
- Branches: `release/3.2.x` (= v3.2.0), `fix/mira-3.2.1` (`e506e14`). On `feat/mira-4.0.0`: `c5ae13f`, `2f999be`.
- Proof on 3.2.0: test returned `ANY) OR 1=1 -- (SELECT "AMT" FROM "O")`. After fix: 814 pass / 0 fail, 100% coverage, smoke and package check OK.
- On go: push, PR into `release/3.2.x`, update PR #44, CI, merge, GitHub releases; owner publishes 3.2.1 **before** 4.0.0.

## Released, 2026-12-08
- v3.2.1: PR #45 into `release/3.2.x`, merge `4183d50`, GitHub release. All CI green.
- v4.0.0: PR #44, merge `0cedb6b`, GitHub release. All CI green after one re-run of thick/failover (soak p95 9.67 ms vs 6.82 ms limit; soak uses none of the changed APIs).
- npm publish: owner, 3.2.1 first.
- Follow-ups: thick-mode CI stall (seen on #42, #43, #44); soak latency assertion is timing-sensitive.
- Verified on npm 2026-12-08: 3.2.1 and 4.0.0 published, `latest` = 4.0.0, both tarballs contain the guard.
