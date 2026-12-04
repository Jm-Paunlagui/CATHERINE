# Spanish (es) UI glossary

Spanish copy in `src/i18n/dictionaries/es.ts` and every `src/features/**/i18n/es.ts` / `src/views/**/i18n/es.ts` follows this glossary. The English source of truth is the sibling `en-US.ts`.

Status: AI localization review on 2026-12-04. A native Spanish speaker still has to sign off before release.

## Verification 2026-12-04

Each row has a tag in the Verification column. Citations were checked against the sources themselves; terms were not changed.

- **verified**: a source that was actually opened supports the decision (it may be a different authority from the one first cited; the cell says which).
- **contradicted**: an opened source recommends something else. The term is kept as it is until a reviewer decides.
- **unverified**: the source could not be opened, or does not cover the point. Treat the term as a judgement.
- **n/a**: the row cites no external source.

Evidence keys:

- **MTC**: Microsoft Terminology Collection (TBX export), downloaded from https://learn.microsoft.com/en-us/globalization/reference/microsoft-terminology (file: https://download.microsoft.com/download/b/2/d/b2db7a7c-8d33-47f3-b2c1-ee5e6445cf45/MicrosoftTermCollection.zip). The export is dated November 2024.
- **SG**: Microsoft localization style guide, https://download.microsoft.com/download/4/3/1/431d9836-40dc-4f2b-aafc-def5c7b5d0f3/spa-neu-StyleGuide.pdf
- **CLDR**: https://raw.githubusercontent.com/unicode-org/cldr/main/common/main/es.xml
- **IATE**: queried through the public IATE search service; the links point to the entry pages.

| Table | verified | contradicted | unverified | n/a |
| --- | --- | --- | --- | --- |
| Register and typography | 7 | 2 | 3 | 1 |
| Terms | 23 | 7 | 20 | 9 |
| Total | 30 | 9 | 23 | 10 |

- No RAE/DPD citation could be checked (rae.es refuses automated requests, HTTP 403). No FundéuRAE citation could be checked.

## Variant, register, and style

| Decision | Choice | Source / reason | Verification |
| --- | --- | --- | --- |
| Variant | Neutral international Spanish (locale `es`). No *vosotros* and no voseo. Avoid region-only words: *ordenador*/*computadora* became *equipo*, *vaquero* was dropped, *contactar con* became *ponerse en contacto con*. | Microsoft Spanish (Neutral) Style Guide §2.2 "Worldwide Spanish" ([spa-neu-StyleGuide.pdf](https://download.microsoft.com/download/4/3/1/431d9836-40dc-4f2b-aafc-def5c7b5d0f3/spa-neu-StyleGuide.pdf)) | **verified**: SG 2.2: neutral Spanish, "equipo" or "su PC"; SG: no "vosotros". Voseo, "vaquero" and "contactar con" are not covered |
| Form of address | **tú** everywhere: imperatives *Selecciona*, *Haz clic*, *Inténtalo*; possessives *tu*/*tus*. System Admin used **usted**, and it was converted to **tú**. | Existing copy was dominantly *tú* (shell, auth, dashboard, help, reference pages); System Admin was the only *usted* file. Microsoft Neutral guide §3.3: Windows and most consumer products use *tú*. Some enterprise products (Exchange, Cloud & Enterprise) use *usted*, so *usted* stays defensible if product owners prefer it (see open queries). | **verified**: SG 3.3 and Microsoft voice: tú recommended; Cloud & Enterprise products use usted |
| Buttons and commands | Infinitive: *Guardar*, *Cancelar*, *Descargar copia de seguridad*, *Ejecutar purga* | Microsoft Spanish Style Guide (UI commands) | **verified**: SG, Pronouns: infinitive when the user commands the program |
| Instructions in body text | Imperative *tú*: *Selecciona una cuenta…* | Microsoft Spanish Style Guide (Microsoft voice) | **verified**: SG Microsoft voice samples use tú |
| Capitalization | Sentence case for titles, labels, tabs, and buttons. Spanish does not use title case. | RAE, *Ortografía de la lengua española* (2010) §4.2; Microsoft style guide | **verified**: SG 5.1.5: only the first word capitalised. RAE not checked (rae.es returns 403) |
| Quotation marks | Angle quotes «…» in prose and for quoted UI labels or messages. Straight quotes are kept only inside code or literal values (for example `"host:port/service"`). | RAE, *Diccionario panhispánico de dudas*, entry "comillas" ([dle.rae.es](https://www.rae.es/dpd/comillas)) | **contradicted**: Microsoft SG says to use curly quotes “ ” in neutral Spanish text (it notes that normative sources recommend « »). The cited RAE DPD page could not be opened (403) |
| Ellipsis | Single character `…`, never `...` | RAE, DPD, entry "puntos suspensivos" | **unverified**: RAE returns 403; SG covers spacing only (no space before …) |
| Opening marks | Always ¿ and ¡ | RAE, *Ortografía* 2010 | **verified**: SG, Punctuation: opening ¿ ¡ used. RAE not checked |
| *solo* and demonstratives | No written accent (*solo*, *este*) | RAE, *Ortografía* 2010 | **unverified**: RAE returns 403 |
| Units | Space between number and unit: *30 s*, *15 s*, *10 MB*. Values that appear as literal config (`30s / 30s`) are left unchanged. | CLDR `es` unit patterns; RAE *Ortografía* (symbols) | **verified**: SG 5.1.10: non-breaking space between number and unit. RAE not checked |
| Thousands and decimals in prose | Space as thousands separator (*362 000*). Numbers from code or examples (`0.1`, `33.3334`) stay unchanged. | RAE/ASALE thousands rule; CLDR `es` | **contradicted**: CLDR es: group separator "." (not a space) and no grouping below 5 digits; decimal ",". https://raw.githubusercontent.com/unicode-org/cldr/main/common/main/es.xml. RAE not checked |
| *período* vs *periodo* | *período* everywhere | Both are RAE-valid; one form chosen for consistency (judgement) | **unverified**: RAE returns 403 |
| Help login subtitles | Each one is exactly 44 characters, to match the English pool's no-reflow contract (comment in `auth/i18n/en-US.ts`) | Product constraint | **n/a**: no external source cited |

## Terms

| EN | ES | Source / reason | Verification |
| --- | --- | --- | --- |
| dashboard | panel | Microsoft Terminology | **verified**: MTC: panel |
| upload (v / n) | cargar / carga | Microsoft Terminology (neutral) | **verified**: MTC: cargar, carga (also subir) |
| download | descargar | Microsoft Terminology | **verified**: MTC: descargar |
| sign in / sign out | iniciar sesión / cerrar sesión | Microsoft Terminology | **verified**: MTC: iniciar sesión, cerrar sesión |
| session expires / timed out | la sesión caduca / sesión caducada | Microsoft Terminology; replaces mixed *vence/expira* | **contradicted**: MTC "expire" = expirar; no entry for "caducar" |
| session timeout | tiempo de espera de la sesión | Microsoft Terminology | **unverified**: MTC "time-out" = tiempo de espera; compound not listed |
| request | solicitud | Microsoft Terminology | **verified**: MTC: solicitud |
| request ID | ID de solicitud | Microsoft Terminology | **unverified**: not in MTC |
| endpoint | punto de conexión | Microsoft Terminology (Azure docs) | **verified**: MTC: punto de conexión |
| connection pool / pool | grupo de conexiones / grupo | Microsoft Terminology (ADO.NET docs, "agrupación de conexiones") | **verified**: MTC pool = grupo; https://learn.microsoft.com/es-es/dotnet/framework/data/adonet/sql-server-connection-pooling uses "grupo de conexiones" |
| connection pooling | agrupación de conexiones | Microsoft Terminology | **verified**: same page: "agrupación de conexiones" |
| bind variable | variable de enlace | Oracle Spanish documentation usage (judgement) | **n/a**: no external source cited |
| pipeline (aggregation, CI/CD) | canalización | Microsoft Terminology | **verified**: MTC: canalización |
| join (SQL) | combinación | Microsoft Terminology (SQL Server docs). *Unión* is reserved for UNION. | **verified**: MTC (table join sense): combinar, combinación |
| payload | carga útil | IATE / Microsoft Terminology | **verified**: MTC: carga útil; IATE https://iate.europa.eu/entry/result/784277/en-es |
| purge (v / n) | purgar / purga | Microsoft Terminology. Replaces *depurar/depuración*, which collides with *debug* (log level *Depuración*). | **verified**: MTC: purgar |
| backup (n) | copia de seguridad | Microsoft Terminology | **verified**: MTC: copia de seguridad |
| back up (v) | crear copia | Microsoft Terminology | **contradicted**: MTC: "hacer/realizar una copia de seguridad", not "crear copia" |
| restore | restaurar / restauración | Microsoft Terminology | **verified**: MTC: restaurar, restauración |
| archive (n) | archivo / datos archivados | Microsoft Terminology | **verified**: MTC: archivo |
| integrity / Data Integrity (page) | integridad / *Integridad de los datos* | Matches the nav label | **n/a**: no external source cited |
| tamper / tampered | manipulación / manipulado | IATE (*manipulación*). Replaces *alteración*. | **verified**: IATE: manipulación, https://iate.europa.eu/entry/result/3588136/en-es. MTC verb differs: alterar |
| audit log | registro de auditoría | Microsoft Terminology | **verified**: MTC: registro de auditoría |
| log / logging | registro / registros | Microsoft Terminology | **verified**: MTC: registro |
| Logging & Observability (page) | *Registros y observabilidad* | Matches the nav label in every file | **n/a**: no external source cited |
| trace | traza | Microsoft Terminology | **contradicted**: MTC (database trace sense) = seguimiento; "traza" is listed only for the matrix sense |
| retain / retention | conservar / retención | Microsoft Terminology | **verified**: MTC: conservar, retención |
| exclude | excluir | Microsoft Terminology | **unverified**: not in MTC |
| conflict | conflicto | Microsoft Terminology | **verified**: MTC: conflicto |
| verify | verificar | Microsoft Terminology | **contradicted**: MTC "verify" = comprobar |
| acknowledge (alert) | confirmar | Microsoft Terminology (Azure Monitor) | **contradicted**: Azure Monitor (es-es) uses the alert state "Reconocido", https://learn.microsoft.com/es-es/azure/azure-monitor/alerts/alerts-overview; MTC: reconocer |
| scheduler | programador | Microsoft Terminology. Replaces *planificador*. | **verified**: MTC: programador (also Scheduler, planificador) |
| event loop | bucle de eventos | Microsoft Terminology (judgement for Node.js) | **unverified**: not in MTC |
| heap | heap | Kept as a V8/Node technical term. There is no established UI equivalent; *montón* is rare in practice (judgement). | **n/a**: no external source cited |
| runtime | tiempo de ejecución / entorno de ejecución | Microsoft Terminology | **unverified**: MTC keeps "runtime"; "tiempo de ejecución" is listed only for the manufacturing sense |
| rate limiting | limitación de frecuencia | Microsoft Terminology | **contradicted**: MTC: limitación de volumen, not limitación de frecuencia |
| golden signals | señales doradas | Google SRE book, Spanish edition usage (judgement). Replaces mixed *señales de oro / clave / principales*. | **unverified**: SRE book Spanish edition not checked |
| liveness / readiness | actividad / preparación | Microsoft Terminology (AKS probes, judgement) | **unverified**: Microsoft is inconsistent: MTC "sondeo de ejecución" / "sondeo de preparación"; https://learn.microsoft.com/es-es/azure/container-apps/health-probes shows "actividad", "Vivacidad", "disponibilidad" and "Preparación" |
| release candidate | versión candidata | Microsoft Terminology | **unverified**: MTC: "versión candidata para lanzamiento" (longer form) |
| release (control) | publicación | Avoids *control de versiones* (= version control) | **n/a**: no external source cited |
| feature (changelog type) | función | FundéuRAE (*funcionalidad* discouraged for "feature") | **unverified**: fundeu.es could not be fetched |
| commit (DB) | confirmación | Microsoft Terminology | **verified**: MTC: confirmación |
| commit history (git) | historial de confirmaciones | Microsoft Terminology | **unverified**: "commit history" not in MTC; MTC keeps "commit" in the git sense |
| redact / redaction | ocultar / ocultación | *Redactar* means "to write" in Spanish (RAE DLE), so it is a false friend | **unverified**: RAE returns 403; MTC "redact" = tachar |
| sanitize / sanitization | sanear / saneamiento | FundéuRAE (*sanitizar* is an anglicism) | **unverified**: fundeu.es could not be fetched |
| bundle (JS) | paquete | Microsoft Terminology | **unverified**: MTC lists "paquete" only for the sales-bundle sense |
| fixtures (test) | datos de prueba | Microsoft Terminology | **unverified**: MTC "fixture" (test class sense) = accesorio de prueba |
| security posture | nivel de seguridad | FundéuRAE (avoid calque *postura*) | **unverified**: fundeu.es could not be fetched |
| data breach | filtración de datos | IATE; IBM's Spanish report title | **unverified**: no IATE entry found; MTC supports "filtración de datos" (also vulneración de datos) |
| OOP | POO | Standard Spanish acronym (programación orientada a objetos) | **n/a**: no external source cited |
| IAS 21 | NIC 21 (IAS 21) | IFRS Foundation Spanish naming | **unverified**: IFRS Foundation page not checked |
| maker/checker | doble control (maker/checker) | IATE (*principio de doble control*) | **verified**: IATE: dual control = doble control, https://iate.europa.eu/entry/result/1382300/en-es |
| append-only | de solo anexión | Microsoft Terminology (*solo anexar*) | **unverified**: "append-only" not in MTC (MTC "append" = anexar) |
| Admin Management (page) | Gestión de administradores | Matches the English source. The old *Administración de usuarios* was inaccurate. | **n/a**: no external source cited |
| Money and Currency (page) | Dinero y monedas | ISO 4217 Spanish: *códigos de moneda*. Matches the in-page text. | **unverified**: ISO 4217 Spanish not checked |
| Support (nav group) | Soporte | Keeps it distinct from *Centro de ayuda* (Help Center) | **n/a**: no external source cited |
| Super Admin / Admin / User | Superadministrador / Administrador / Usuario | RAE (prefix *super-* is written joined) | **unverified**: RAE returns 403 |
| allow-list | lista permitida | Microsoft Terminology | **contradicted**: MTC: "lista de permitidos", not "lista permitida" |
| wrapper (Oracle-Mongo-Wrapper) | wrapper | Kept: it is part of the product name (judgement) | **n/a**: no external source cited |

## Not translated

Product and technology names (Aumovio, CATHERINE, Project Catherine, Oracle, Mira/MiraORM, Next.js, Express, Bun, IIS, Excel, JSON, JWT, CSRF, CORS, SSE, HMAC, RBAC, CWE/CVE IDs), code identifiers, env vars, file paths, URLs, CLI commands, text in backticks, HTTP status codes, and literal server or terminal messages quoted from English-only code (for example «Blocked cross-origin request to Next.js dev resource»). Server status banner strings («Redirecting in», «Back online.») are localized in the shell dictionary (namespace `serverStatus`), so text that quotes them uses the Spanish wording from that namespace.
