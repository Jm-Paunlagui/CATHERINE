# Backend dependency audit — accepted advisories

Every entry here is an advisory that `bun audit` reports and that we have
consciously triaged. The order of preference is **upgrade > patch > vendor
mitigation > suppress**. An entry reaches "suppress" only after the first three
are ruled out, and must record the reachability analysis that justified it.

This file is deliberately not empty-and-missing. A register that is *known* to be
current is a different artifact from no register at all: it records that the
audit was run, on what date, and what was decided.

Last reviewed: **2026-12-06**

---

## Current status: 1 moderate + 1 low, both suppressed (no critical/high)

```
bun audit --prod  -> 1 moderate (glob)
bun audit         -> 1 moderate (glob), 1 low (minimatch, dev only)
```

### Fixed by override

- `cross-spawn` 7.0.6 (GHSA-ghv9-86vm-4v8m critical, GHSA-m6qr-m48x-3xhh high,
  GHSA-w3gc-668g-rf8f high) — all Windows command/argument injection. Reached via
  `eslint` and `argon2 > cross-env`. Fixed by `"overrides": { "cross-spawn": "^7.1.2" }`
  in `package.json` (installed 7.1.2). Both consumers use the stable 7.x API.

### Suppressed (reachability analysis recorded)

| Package | Advisory | Severity | Installed | Why suppressed | Re-evaluate |
|---|---|---|---|---|---|
| `glob` | GHSA-c6wh-w8c3-cv3g (absolute `ignore` pattern bypassed when `root`/`cwd` contains braces, `<=14.0.5`) | moderate | 8.1.0 (via `archiver > archiver-utils`), 7.2.3 (via `exceljs > unzipper > fstream > rimraf`) | **No override possible**: archiver-utils and rimraf call glob 7/8's callback API; the only fixed line is `>=14.0.6` (ESM, promise API) and would break them. **Not reachable**: `src/` never calls `glob` or `archiver.glob` (grep: no hits), so no caller-controlled `ignore` pattern exists; `rimraf` inside `unzipper/fstream` never passes absolute `ignore` patterns. | 2027-03-06, or when archiver / exceljs ship glob `>=14.0.6` |
| `minimatch` | GHSA-3924-r96c-gp9w (proto key bypasses cache-key weighting in the shared matcher cache, `>=11.0.6 <=11.0.9`) | low | 11.0.9 (dev only, via `typescript-eslint > @typescript-eslint/utils > typescript-estree`) | **Dev-only** (lint toolchain, never in the production image or exe). `bun update typescript-eslint` (8.73.0 -> 8.74.0) still resolves 11.0.9, so no upgrade path yet. Matcher patterns are the repo's own tsconfig globs, not request input. | next `typescript-eslint` release (re-run `bun update typescript-eslint`) |

The `minimatch` rows at 3.1.5 / 5.1.9 are outside the advisory's vulnerable range.

Frontend note (not edited here): `Frontend/package.json` carries the same `glob`
7.2.3 via `exceljs > archiver > glob`; same reasoning, suppress in the frontend register.

---

## Verifying this file is still accurate

```bash
cd Backend
bun audit                 # every reported advisory should appear above
bun audit --prod          # production-only view — this is the one that gates a release
```

If `bun audit` reports a package **not** listed here, it is unreviewed — triage
it, do not assume it is covered. Record: package, installed version, advisory,
severity, vulnerable range, fix availability, **reachability analysis**,
decision, and a re-evaluation date.
