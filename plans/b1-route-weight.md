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

## After B1-Z

Measured from the current `out/` with `bun build/route-weight.ts` (`en-US`). Compared with the baseline table above, before B1 conversions.

| route | scripts | jsRaw | jsGzip | inline# | inlineB | htmlB | rscTxtB |
|---|--:|--:|--:|--:|--:|--:|--:|
| home | 18 | 1192424 | 380116 | 78 | 179090 | 356992 | 334362 |
| about/getting-started | 18 | 1169017 | 372529 | 33 | 90716 | 190102 | 172089 |
| about/database-connection | 18 | 1169017 | 372529 | 31 | 69916 | 143020 | 134543 |
| about/mira-orm | 18 | 1169017 | 372529 | 41 | 99560 | 204964 | 188968 |
| about/money | 18 | 1165846 | 371593 | 32 | 73078 | 154147 | 141373 |
| about/cors-setup | 18 | 1165846 | 371593 | 22 | 53958 | 115018 | 105644 |
| about/help | 18 | 1176572 | 375221 | 12 | 21356 | 39115 | 45634 |
| about/changelog | 20 | 1246640 | 398075 | 12 | 22445 | 40863 | 47633 |
| auth | 18 | 1190641 | 379878 | 12 | 18797 | 30368 | 41534 |
| user/logout | 18 | 1165188 | 371351 | 11 | 16355 | 21753 | 36957 |
| bad-request | 19 | 1213184 | 386139 | 18 | 43463 | 70302 | 82689 |
| unauthorized | 19 | 1213184 | 386139 | 20 | 49632 | 81381 | 92174 |
| page-not-found | 19 | 1213184 | 386139 | 21 | 51381 | 84458 | 95632 |
| login-timeout | 19 | 1213184 | 386139 | 21 | 50290 | 82925 | 93793 |
| invalid-token | 19 | 1213184 | 386139 | 23 | 57231 | 93975 | 104363 |
| too-many-requests | 19 | 1213184 | 386139 | 12 | 21114 | 35232 | 45247 |
| service-is-currently-unavailable | 19 | 1213184 | 386139 | 15 | 30079 | 60302 | 59106 |
| signature-mismatch | 19 | 1213184 | 386139 | 16 | 40046 | 66062 | 77196 |
| dashboard (protected control) | 19 | 1179191 | 376919 | 11 | 16551 | 34932 | 37301 |

### Before / after deltas

`combined delta` = change in `jsGzip + htmlB`; positive values are larger than baseline.

| route | jsGzip delta | htmlB delta | combined delta | change |
|---|---:|---:|---:|---:|
| home | -24983 | +165724 | +140741 | +23.60% |
| about/getting-started | -13484 | +76215 | +62731 | +12.55% |
| about/database-connection | -13200 | +55349 | +42149 | +8.90% |
| about/mira-orm | -14302 | +85251 | +70949 | +14.01% |
| about/money | -13224 | +58627 | +45403 | +9.45% |
| about/cors-setup | -10750 | +39310 | +28560 | +6.24% |
| about/help | -4690 | +6579 | +1889 | +0.46% |
| about/changelog | -5691 | +7273 | +1582 | +0.36% |
| auth | -5074 | +4167 | -907 | -0.22% |
| user/logout | -4431 | +1126 | -3305 | -0.83% |
| bad-request | -25723 | +28660 | +2937 | +0.65% |
| unauthorized | -25723 | +34853 | +9130 | +1.99% |
| page-not-found | -25723 | +36603 | +10880 | +2.37% |
| login-timeout | -25723 | +35516 | +9793 | +2.13% |
| invalid-token | -25723 | +42495 | +16772 | +3.62% |
| too-many-requests | -25723 | +6156 | -19567 | -4.44% |
| service-is-currently-unavailable | -25723 | +15050 | -10673 | -2.33% |
| signature-mismatch | -25723 | +25134 | -589 | -0.13% |
| dashboard (protected control) | -4497 | +1403 | -3094 | -0.75% |

`"use client"` directives in `.tsx`: **38** at baseline, **43** after B1-0, **37** after B1 core (exact first-line directive count). First-load JS gzip decreased on every measured route; route HTML grew as Server Component content moved to static markup. The largest combined increase is home at +23.60%; the five converted docs routes range from +6.24% to +14.01%. This is the intended payload trade-off to review in P1.
