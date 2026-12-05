# German (de-DE) UI glossary

Terminology and style decisions for the German copy in `src/i18n/dictionaries/de.ts`
and every `src/features/**/i18n/de.ts` / `src/views/**/i18n/de.ts` module.
English source of truth: the sibling `en-US.ts` files.

Status: AI localization review, 2026-12-04. A human native-speaker sign-off is still pending.

## Verification 2026-12-04

Each row has a tag in the Verification column. Citations were checked against the sources themselves; terms were not changed.

- **verified**: a source that was actually opened supports the decision (it may be a different authority from the one first cited; the cell says which).
- **contradicted**: an opened source recommends something else. The term is kept as it is until a reviewer decides.
- **unverified**: the source could not be opened, or does not cover the point. Treat the term as a judgement.
- **n/a**: the row cites no external source.

Evidence keys:

- **MTC**: Microsoft Terminology Collection (TBX export), downloaded from https://learn.microsoft.com/en-us/globalization/reference/microsoft-terminology (file: https://download.microsoft.com/download/b/2/d/b2db7a7c-8d33-47f3-b2c1-ee5e6445cf45/MicrosoftTermCollection.zip). The export is dated November 2024.
- **SG**: Microsoft localization style guide, https://aka.ms/german-styleguide
- **CLDR**: https://raw.githubusercontent.com/unicode-org/cldr/main/common/main/de.xml
- **IATE**: queried through the public IATE search service; the links point to the entry pages.

| Table | verified | contradicted | unverified | n/a |
| --- | --- | --- | --- | --- |
| Register and typography | 9 | 0 | 4 | 2 |
| Terms | 28 | 5 | 13 | 18 |
| Total | 37 | 5 | 17 | 20 |

- Duden pages for „k. A.“, umlauts and unit spacing were not checked.

## Sources

| Key | Source | Used for |
| --- | --- | --- |
| MS-SG | Microsoft German Localization Style Guide (learn.microsoft.com/globalization) | Register, button/imperative style, punctuation, quotes, dashes |
| MS-T | Microsoft Terminology / Language Portal search | Standard UI terms |
| IATE | IATE, EU termbase (iate.europa.eu) | Legal and security terms |
| Duden | duden.de | Spelling, compounds, hyphenation, gender of loanwords |
| CLDR | Unicode CLDR, `de` locale (cldr.unicode.org) | Number and date conventions, abbreviations |
| judgement | No authoritative source settles the term. The reviewer picked the most widely used German software term. | — |

## Register and typography

| Rule | Decision | Source | Verification |
| --- | --- | --- | --- |
| Form of address | Formal **Sie** throughout. Capitalize *Sie/Ihr/Ihnen* in every form. No *du* forms, including button text such as „Bring mich …“. | MS-SG | **verified**: SG: user addressed as "Sie" in samples; "du" only for under-18 audiences |
| Buttons and commands | Infinitive („Speichern“, „Abbrechen“, „Sicherung herunterladen“). Use a full Sie sentence only in prose. | MS-SG | **unverified**: SG: no explicit infinitive rule found |
| Status and progress | „Wird geladen…“, „Wird überprüft…“, „… läuft…“ | MS-SG | **unverified**: SG: no rule for these phrases found |
| Quotation marks | German „…“ in prose. Code, literal log or server output, and JSON keep straight ASCII quotes. Quoted English UI or log messages keep their original English text. | MS-SG, Duden | **verified**: SG, Quotation marks: „…“ recommended. Duden page opened covers quoted speech only |
| Dashes | En dash with spaces ( – ) for asides and sentence breaks. Never an em dash in German prose. | MS-SG, Duden | **verified**: SG: en dash as Gedankenstrich; em dash not used in German |
| Ranges | En dash without spaces between numbers (0–3). | Duden | **verified**: SG: en dash without spaces in ranges. Duden page not checked |
| Ellipsis | Single character … , never three dots. Code samples such as `select: [...]` and `{...}` stay as they are. | MS-SG | **verified**: SG: single character …; SG also says to avoid ellipses outside UI |
| Ampersand | Write „und“ in headings and labels instead of „&“. Exception: product or code names. | MS-SG | **verified**: SG, Accessibility: spell out "und" instead of "&" |
| Numbers | Decimal comma and dot as thousands separator in prose and display values (1.500,50; 4,88 Mio.). Code, config values and literal API output keep their source form. | CLDR (de) | **verified**: CLDR de: decimal ",", group "."; SG: same |
| Units | Space between number and unit in prose (5 s, 30 Min., 10 MB). Values inside code or config tables stay as written. | Duden, CLDR | **verified**: SG examples ("10,50 cm"); CLDR de has "{0} Min." but its short form for seconds is "Sek.", not "s". Duden not checked |
| N/A | „k. A.“ | Duden | **unverified**: no Duden page found for „k. A.“ |
| Umlauts / ß | Always ä ö ü ß, never ae/oe/ue/ss substitutes | Duden | **unverified**: no Duden page checked |
| Gender | Neutral wording where it reads naturally: „die Administration“, „die Person“, „Sicherheitsforschende“, or „Entwicklerinnen und Entwickler“. No gender star. | MS-SG | **verified**: SG 3.1: neutral wording preferred; gender star hurts readability (SG still allows gendered forms as a last resort) |
| Rich text | `**bold**`, backtick code and `{token}` placeholders stay intact and balanced inside each string. Moving a placeholder within the sentence is fine. | — | **n/a**: no external source cited |
| Not translated | Aumovio, CATHERINE, Project Catherine, Mira, Oracle, Next.js, CORS, CSRF, JWT, SSE, IIS, Excel, JSON, HMAC, RBAC, HTTP codes, env vars, file paths, URLs, CLI commands, code identifiers, table names, role codes (SUPER_ADMIN …) | — | **n/a**: no external source cited |

## Term list

| EN | DE | Source / note | Verification |
| --- | --- | --- | --- |
| sign in / sign out | anmelden / abmelden; Anmeldung / Abmeldung | MS-T | **verified**: MTC: anmelden, abmelden |
| sign-in lockout / password lockout | Anmeldesperre / Kontosperre | MS-T | **contradicted**: MTC "account lockout" = Kontosperrung (not Kontosperre); "Anmeldesperre" not listed |
| session | Sitzung | MS-T | **verified**: MTC: Sitzung |
| session timeout | Sitzungstimeout | MS-T | **unverified**: MTC has only "time-out" = Timeout; compound not listed |
| extend session | Sitzung verlängern | MS-T | **unverified**: not in MTC |
| request ID | Anfrage-ID | MS-T („Anforderung“ is also attested; the product uses „Anfrage“ consistently) | **unverified**: "request ID" not in MTC; MTC "request" = Anforderung |
| request | Anfrage | judgement (consistency with Anfrage-ID) | **n/a**: no external source cited |
| dashboard | Dashboard | MS-T | **verified**: MTC: Dashboard |
| metrics dashboard | Metrik-Dashboard | judgement | **n/a**: no external source cited |
| metrics | Metriken | MS-T | **verified**: MTC: Metriken |
| upload (noun / verb) | Upload / hochladen | MS-T | **verified**: MTC: Upload, hochladen |
| download (noun / verb) | Download / herunterladen | MS-T | **verified**: MTC: Download, herunterladen |
| verify | überprüfen; Überprüfung | MS-T | **contradicted**: MTC "verify" = bestätigen; the noun "verification" = Überprüfung is supported |
| retain / retained | beibehalten | MS-T | **unverified**: "retain" has no German entry in MTC |
| exclude / excluded | ausschließen / ausgeschlossen | MS-T | **unverified**: not in MTC |
| restore | wiederherstellen; Wiederherstellung | MS-T | **verified**: MTC: wiederherstellen, Wiederherstellung |
| conflict | Konflikt | MS-T | **verified**: MTC: Konflikt |
| pending | ausstehend | MS-T | **verified**: MTC: ausstehend |
| backup | Sicherung (compounds: Sicherungsarchiv, Sicherungstoken) | MS-T | **verified**: MTC: Sicherung (also "Backup" for the Azure product); compounds not checked |
| purge | bereinigen; Bereinigung / Datenbereinigung | MS-T („purge“ → „bereinigen“) | **verified**: MTC: bereinigen (also löschen, endgültig löschen) |
| data management (page) | Datenverwaltung | MS-T | **verified**: MTC: Datenverwaltung |
| integrity / data integrity | Integrität / Datenintegrität | MS-T | **verified**: MTC: Integrität, Datenintegrität |
| tamper / tampered | Manipulation / manipuliert | IATE | **verified**: IATE: tampering = Manipulation, https://iate.europa.eu/entry/result/3588136/en-de. MTC verb: manipulieren |
| tamper-evident | manipulationserkennend (never „manipulationssicher“, which would mean tamper-proof) | IATE, judgement | **unverified**: no IATE entry found for "tamper-evident" |
| audit log / audit trail | Audit-Protokoll / Audit-Trail | judgement. The product already used these terms. MS-T „Überwachungsprotokoll“ was rejected because it collides with monitoring („Überwachung“). | **verified**: judgement row; MTC lists Überwachungsprotokoll, Audit-Trail, Überwachungspfad. "Audit-Protokoll" itself is not listed |
| logging | Protokollierung | MS-T | **verified**: MTC: Protokollierung |
| log retention | Protokollaufbewahrung | MS-T | **unverified**: not in MTC |
| log file / log line | Protokolldatei / Protokollzeile | MS-T | **verified**: MTC: Protokolldatei ("log line" not listed) |
| live tail | Live-Tail | judgement (established loanword) | **n/a**: no external source cited |
| observability | Observability | judgement. Established DevOps loanword. „Beobachtbarkeit“ is a control-theory term and reads unidiomatic in UI. | **n/a**: no external source cited |
| health / health check / health probe | Zustand / Zustandsprüfung | judgement. MS-T „Integrität“ was rejected because it collides with data integrity. | **n/a**: no external source cited |
| healthy / degraded | fehlerfrei / beeinträchtigt | MS-T | **unverified**: MTC: healthy = Fehlerfrei (supported); "degraded" not listed |
| liveness / readiness | Liveness / Readiness | judgement (Kubernetes probe names) | **n/a**: no external source cited |
| uptime | Betriebszeit | MS-T | **contradicted**: MTC "uptime" = Uptime, not Betriebszeit |
| alert / acknowledge | Alarm / bestätigen | MS-T | **contradicted**: MTC "alert" = Warnung or Benachrichtigung, not Alarm; MTC "acknowledge" (general sense) = anerkennen |
| rate limiting | Ratenbegrenzung | MS-T | **verified**: MTC: Ratenbegrenzung |
| redact | schwärzen; Schwärzung | IATE | **unverified**: no IATE entry found; MTC "redact" = maskieren |
| data breach | Datenschutzverletzung / Sicherheitsverletzung | IATE | **unverified**: IATE: security breach = Sicherheitsverletzung (https://iate.europa.eu/entry/result/906701/en-de); "Datenschutzverletzung" not seen (IATE personal data breach = Verletzung des Schutzes personenbezogener Daten). MTC: Datenpanne, Datenleck |
| GDPR | DSGVO | IATE | **verified**: IATE: DSGVO, https://iate.europa.eu/entry/result/3550614/en-de |
| remote code execution | Remotecodeausführung | MS-T | **unverified**: not in MTC |
| path traversal | Verzeichnistraversierung | judgement | **n/a**: no external source cited |
| payload (request) | Nutzdaten (security marketing copy may keep „Payload“) | MS-T | **verified**: MTC: Nutzdaten |
| request body | Body / Anfragetext | judgement | **n/a**: no external source cited |
| constraint (DB) | Einschränkung | MS-T | **verified**: MTC: Einschränkung (also Constraint) |
| registry (connection registry) | Verbindungsregister | judgement. „Registrierung“ was rejected because it reads as the act of registering. | **n/a**: no external source cited |
| pool / connection pooling | Pool / Verbindungspooling | MS-T | **unverified**: MTC: Pool (supported); "connection pooling" not listed |
| pagination | Paginierung | MS-T | **verified**: MTC: Paginierung |
| breadcrumb | Navigationspfad | judgement | **n/a**: no external source cited |
| template (product) | Vorlage (CATHERINE-Vorlage) | MS-T | **verified**: MTC: Vorlage |
| secret (credential) | Geheimnis | MS-T | **verified**: MTC: Geheimnis |
| changelog (artifact) / version history (page) | Changelog / Versionsverlauf | judgement | **n/a**: no external source cited |
| release / release candidate / stable | Release / Release Candidate (badge: RC) / Stable (stage name), stabil (adjective) | judgement | **n/a**: no external source cited |
| promote / cut (release train) | hochstufen / freigeben | judgement | **n/a**: no external source cited |
| release train | Release Train | judgement | **n/a**: no external source cited |
| version badge | Versions-Badge | Duden (das Badge) | **verified**: Duden: "der oder das Badge", https://www.duden.de/rechtschreibung/Badge |
| Super Admin / Admin / User (role labels) | Superadmin / Admin / Benutzer. The dashboard source spells out „Super Administrator“, so German uses „Superadministrator“ there. | Duden („Admin“), judgement | **verified**: Duden lists the short form "Admin", https://www.duden.de/rechtschreibung/Administrator |
| admin management (page) | Administratorverwaltung | judgement | **n/a**: no external source cited |
| debugging / troubleshooting | Debugging / Fehlerbehebung | MS-T | **contradicted**: MTC: debugging = Debuggen; troubleshooting = Problembehandlung (not Fehlerbehebung) |
| theme (light/dark/system) | helles / dunkles Design, Systemdesign | MS-T | **verified**: MTC "theme" = Design |
| dismiss | schließen | MS-T | **verified**: MTC: schließen |
| clear (search / selection / filter) | löschen (search), aufheben (selection), zurücksetzen (filters) | MS-T | **unverified**: MTC: löschen (supported); aufheben and zurücksetzen not shown |
| append-only (ledger) | nur anfügend („Nur-Anfügen-Ledger“) | judgement | **n/a**: no external source cited |
| capability (money) | Geld-Infrastruktur | judgement | **n/a**: no external source cited |
| GC collections | GC-Läufe | judgement | **n/a**: no external source cited |

## Open queries for the human reviewer

- Observability vs. Beobachtbarkeit (page and nav title).
- Audit-Protokoll vs. Überwachungsprotokoll.
- „Zustand“ for health.
- The three remaining badge abbreviations: `needsImprovementShort` („Verb.“), the time-range presets „1T/1J“ and „YTD“.
