# B1 route weight — baseline (before B1 conversions)

Measured at HEAD `f9c707d` (C1+C2 and V1 committed), locale `en-US`, after `bun run build` and before any B1-0 edit.
Tool: `bun run report:route-weight -- --json ../plans/b1-route-weight.before.json` (`Frontend/build/route-weight.ts`).
Columns: unique `<script src>` chunks; raw and gzip bytes of those chunks (first-load JS); inline script count and bytes (RSC flight + bootstrap); `index.html` bytes; route-dir `*.txt` RSC bytes.

| route | scripts | jsRaw | jsGzip | inline# | inlineB | htmlB | rscTxtB |
|---|--:|--:|--:|--:|--:|--:|--:|
| home | 19 | 1266059 | 405099 | 11 | 14783 | 191268 | 36420 |
| about/getting-started | 18 | 1216321 | 386013 | 11 | 15223 | 113887 | 37435 |
| about/database-connection | 18 | 1209340 | 385729 | 11 | 15255 | 87671 | 37531 |
| about/mira-orm | 18 | 1211215 | 386831 | 11 | 15167 | 119713 | 37267 |
| about/money | 18 | 1202506 | 384817 | 11 | 15156 | 95520 | 37234 |
| about/cors-setup | 18 | 1197781 | 382343 | 11 | 15183 | 75708 | 37315 |
| about/help | 18 | 1188031 | 379911 | 11 | 15142 | 32536 | 37192 |
| about/changelog | 20 | 1260623 | 403766 | 11 | 15537 | 33590 | 38209 |
| auth | 18 | 1202820 | 384952 | 11 | 14608 | 26201 | 35979 |
| user/logout | 18 | 1175643 | 375782 | 11 | 15229 | 20627 | 37411 |
| bad-request | 19 | 1335739 | 411862 | 11 | 14922 | 41642 | 36795 |
| unauthorized | 19 | 1335739 | 411862 | 11 | 14932 | 46528 | 36825 |
| page-not-found | 19 | 1335739 | 411862 | 11 | 14948 | 47855 | 36873 |
| login-timeout | 19 | 1335739 | 411862 | 11 | 14944 | 47409 | 36861 |
| invalid-token | 19 | 1335739 | 411862 | 11 | 14940 | 51480 | 36849 |
| too-many-requests | 19 | 1335739 | 411862 | 11 | 14975 | 29076 | 36954 |
| service-is-currently-unavailable | 19 | 1335739 | 411862 | 11 | 15097 | 45252 | 37311 |
| signature-mismatch | 19 | 1335739 | 411862 | 11 | 14997 | 40928 | 37011 |
| dashboard (protected control) | 19 | 1189711 | 381416 | 11 | 15496 | 33529 | 38100 |

## Baseline numbers

- `"use client"` files in `src` (`grep -rlE '^"use client"' src | wc -l`): **38**
- `verify-export` largest CSP header: **1451 B** (`✓ verify-export: 88 pages hashed, 84 per-page CSP locations, largest header 1451 B, exceljs eval-free (144 chunks)`; warn threshold 8 KB)
- Error routes share one JS set (1,335,739 raw / 411,862 gzip); byte gate for B1-ERR-ART is +15% on `jsGzip + htmlBytes` per error route vs this table.

## After B1-0 (foundations only)

- `"use client"` count: **43** (+5: DocShell, CodeBlock, Tabs, Accordion, Banner; no server file imports them yet).
- `verify-export` largest header: 1451 B (unchanged).
- Route weights moved by under 0.1% (inline/html/rscTxt grew ~84 B for the new `docs` dictionary keys per page; first-load JS +0.01% on docs/home routes). Final before/after table and deltas land in B1-Z.
