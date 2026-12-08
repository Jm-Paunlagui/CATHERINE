# Mira / CATHERINE handover, 2026-12-08

Work to continue on the Windows laptop. Written on the Mac; everything referred to here is pushed unless it says otherwise.

## Get the files

```powershell
# CATHERINE
git fetch origin
git switch docs/mira-skill-design      # this file and the other plans

# Mira (sibling folder)
git clone https://github.com/Jm-Paunlagui/Mira.git
```

If the laptop already has an old Mira clone, clone again instead of pulling: the remote `main` history was rewritten once.

## Where things stand

| Item | State |
| --- | --- |
| Mira 3.2.1 and 4.0.0 | Released on GitHub and npm; `latest` is 4.0.0; 3.1.1, 3.1.2 and 3.2.0 deprecated |
| CATHERINE on Mira 4.0.0 | Merged (PR #29), changelog `1.0.0-dev.64` |
| Mira soak latency check | Merged (Mira #46) |
| `mira` skill, master | **Open:** https://github.com/Jm-Paunlagui/Mira/pull/47 |
| `mira` skill, CATHERINE copy and oracle skill fixes | **Open:** https://github.com/Jm-Paunlagui/CATHERINE/pull/30 |
| Thick-mode hang | Cause located, not fixed (below) |

## Related files and branches

| Where | What |
| --- | --- |
| `plans/mira-fixes-2026-12.md` (this branch) | Tracker of every Mira fix and release |
| `plans/mira-findings-proof.md` (this branch) | Proof and verdict for each finding M-01 to M-21 |
| `plans/mira-skill-design.md` (this branch) | The skill design |
| CATHERINE `docs/mira-skill-design` | Holds these plans; no PR, so they are not on `main` |
| Mira `release/3.2.x` | The 3.x patch line (3.2.1) |
| Mira `feature/diag-thick-stall` | Throwaway diagnosis branch |

## The `mira` skill

- Master copy: `Mira/.claude/skills/mira/` (Mira #47). CATHERINE's copies are on PR #30; never edit them by hand.
- Re-sync after changing the master: `cd Backend; bun run skill:mira -- --from <path to Mira>\.claude\skills\mira`, check drift with `bun run skill:mira -- --check`. The script has not been run on Windows.
- Its TypeScript and SQL examples were checked offline, not against a database.
- Rule it adds for CATHERINE (in the project profile on PR #30): a filter whose shape comes from a request goes through `sanitizeFilter`, with an allow-list for keys.

## 1. Bug: `createMira` with several pools does not type-check

```ts
import { createMira } from "@paunlagui/mira";
const p = { user: "u", password: "p", connectString: "h:1/s" };
createMira({ defaultPool: "appDb", pools: { appDb: p, reportDb: p } });
```

```
error TS2353: Object literal may only specify known properties, and 'reportDb' does not exist in type
'Record<"appDb", PoolConfig> | Readonly<Record<"appDb", Readonly<PoolConfig>>>'.
```

- The README section "Several pools" documents this shape.
- Types only; the runtime works. Workarounds: `defineConfig`, an explicit type argument, or no `defaultPool`.
- CATHERINE is not affected (`Backend/src/config/mira.ts` passes a `Record<string, PoolConfig>`).
- Cause not proven. Likely: the pool name type is inferred from `defaultPool` alone.
- Fix: add a failing case under `test/types/`, then fix the generic in `createMira`'s signature.

## 2. Bug: field-level `$not` type-checks but throws

```ts
parseFilter({ A: { $not: { $gt: 1 } } });
// Error: [filterParser] Unsupported operator: $not
```

- The typed API offers it: `src/typed/table.ts`, `$not?: FieldOperators<V, IsString>`.
- `test/types/operators.types.ts` uses `$not: { $lteAll: … }` as a valid example, so that line only proves the types.
- Choose: implement it in `src/parsers/filterParser.ts` (recommended, nothing that works today changes), or remove it from the types.
- Fix: failing unit test first.

Both fit a 4.0.1.

## 3. Thick mode: the process can freeze

**Seen:** the CI Thick jobs sometimes sat until the 30-minute limit with no failing test (Mira #42, #43, #44).

**Proven:** the hunt run (2026-12-08, finished) looped the network chaos file 8 times in each of 8 jobs. Four jobs hung (in loop 2, 2, 4 and 5), and all four had the same main-thread stack; the other four passed all 8 loops:

```
pthread_mutex_lock
kpugattr / dpiOci__attrGet        (libclntsh)
dpiPool_getOpenCount
njsPool_getConnectionsOpen        <- reading pool.connectionsOpen, synchronous
```

The JavaScript thread waits for the OCI session pool mutex, so no timer fires and nothing else runs. Full stacks: `plans/mira-thick-hang-stacks.txt`.

- The stall is in `test/chaos/network.test.ts`, "soak over a stalled link" (the last test printed before each hang is the one just ahead of it).
- Mira already guards against this (`src/driver/oracle.ts`, comment "Pool counts that never wait on the driver", `_poolCounts`): it reads the driver only while no tracked pool operation is in flight. The guard has a gap.
- **Not known yet:** which native operation holds the mutex while the tally says nothing is in flight. The tracked calls are `getConnection`, `reconfigure`, `close` and connection `close`. Candidates to check, none proven: `conn.release()` (alias of `close`), `ping`, work the OCI pool does by itself.
- **CATHERINE:** it runs Thick on Windows and `Backend/src/config/adapters/oracle.ts` (`_recordPoolStats`) calls `mira.stats()` after health checks, so a stalled database link could freeze it. Not reproduced in CATHERINE. In the test the stalled network is served by the same process, which makes the freeze permanent; with a real network it would likely last until the native call gives up (not measured).

**Tracing, added 2026-12-08** (branch `feature/diag-thick-stall`, throwaway, never merge)

| Commit | What |
| --- | --- |
| `c3f4c08` | Workflow loops the network chaos file and dumps native stacks on a hang |
| `242ebe8` | With `MIRA_TRACE_THICK_POOL_OPS=1`, `src/driver/oracle.ts` writes a `[MIRA_POOL_TRACE]` line for each pool and connection operation (start, settled, rejected, throw) and around the `connectionsOpen` read |
| `060ac7d` | Prints the whole trace on a hang, not only the last 100 lines |

**Result with tracing on:** https://github.com/Jm-Paunlagui/Mira/actions/runs/47980380482 finished with **no hang in any of the 8 jobs** (64 loops), so there is no trace to read. Without tracing, 4 of 8 jobs hung. The run for `242ebe8` was cancelled by the next push and gave no result.

So the hang depends on timing, and the tracing changes it (not proven how). One candidate: `_traceNative` adds a `.then` step, so `pending` drops one turn later than before. The trace is only printed on a hang, so this run does not show how many lines were written.

To name the operation, trace more lightly: keep the outstanding counts in memory inside `_tracked` (no extra `.then`) and write one line only just before the `connectionsOpen` read.

**How to read a hung job**
1. Find the last `before-read` with no `after-read`: it names the pool whose read is blocked.
2. For that pool, list every `start` with no later `settled`, `rejected` or `throw` for the same operation. Count them per operation: lines carry no call id.
3. If nothing is outstanding, the mutex holder is something the trace does not cover: `conn.release()`, pool creation, or work the OCI pool does by itself.

**Then** fix with a failing test, prove it with the same loop (no hangs), and delete the branch: `git push origin --delete feature/diag-thick-stall`.

Earlier run without tracing, with the four stacks: `gh run view 47973880968 -R Jm-Paunlagui/Mira` (GitHub deletes old logs eventually).

A simpler fix to weigh: never read `connectionsOpen` in Thick mode and report the JavaScript tally only.

## 4. Other open Mira items

| Item | Note |
| --- | --- |
| M-07 bare filter `$subquery` | Needs a probe on Oracle 23ai first |
| M-18c non-`$` `$group._id` member | Recommend leaving as is |
| M-22 conditions silently read as `1=1` | Needs repros; 4.1.0 |
| M-23 projected recursive-CTE anchor, ORA-01789 | Patch release |
| `createView` accepting a typed query | 4.1.0 |
| Mira's own `.claude/skills/senior-oracle-engineer` | Not checked for the errors fixed in CATHERINE |

## 5. Other open CATHERINE items

- Merge PR #30 (and Mira #47) when ready. The skill reaches npm at the next Mira publish.
- Dependabot PR open on Mira: #40 (`actions/setup-node` 7.1.0 to 7.2.0).
- `Backend/scripts/seed-changelog.ts` is stale (stops at dev.27). Do not run it.
- Check the motion/spacing work in a browser.
- Hardening step 4 owner questions: per-worker login budget, S6 pin threshold, XLSX lying header, audit-row classification.
- 13 backend files still have inline logger messages.
- `Backend/src/constants/messages/oracleWrapper.messages.ts` looks like a leftover of the old wrapper (not investigated).

## What does not travel from the Mac

- Claude's saved memory (the rules below carry it over).
- Logins: the laptop needs its own `gh auth login` and `npm login`.
- `.env` files: the laptop needs its own.
- `Mira/test/repro/` (untracked proof files; the fixes have permanent tests).

## Working rules to repeat to a new Claude session

- Prove every finding with a failing test before fixing it.
- Never truncate logs. Never let strangers lock a real user out.
- Do not change colors; motion stays smooth, without bounce. The one existing intentional `animate-bounce` stays.
- Commit or push only when asked. Do not spawn agents unless asked.
- Every subagent prompt starts by invoking the `caveman` skill (`Frontend:caveman` for frontend work); prose only, code and docs stay normal.
- TypeScript: precise types or `unknown` with a guard; `any` only where the shape cannot be known. Never `as unknown as` or `@ts-nocheck` in CATHERINE.
- Backend tests cover the six categories that apply (unit, integration, performance, chaos, security, reliability) and meet the coverage thresholds in `vitest.config.mts`.
- Do not remove code (for example `captureResponseBody`) unless it is proven useless.
- Never print or copy database credentials.
- CATHERINE tests: `bun --bun vitest run` or `bun run test:coverage`, never `bun test`. Mira: `bun test/run.ts --coverage`.
- Mira tests need `MIRA_DB_USER`, `MIRA_DB_PASSWORD`, `MIRA_DB_CONNECT_STRING`; some time-zone tests fail unless `TZ` is `UTC` (`$env:TZ="UTC"`). See `Mira/docs/HANDOVER-WINDOWS.md`.
- Do not run Mira's `bun run sim` against a database with other tables.
- No force-push. No npm publish or release unless asked; publishing needs your 2FA.
