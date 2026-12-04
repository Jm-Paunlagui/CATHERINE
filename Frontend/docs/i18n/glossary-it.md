# Italian (it-IT) localization glossary

Reference for every Italian string in `src/i18n/dictionaries/it.ts` and the per-feature `i18n/it.ts` modules.
The sibling `en-US.ts` is always the source of truth. AI localization review, 2026-12-04. A native-speaker sign-off is still pending.

## Verification 2026-12-04

Each row has a tag in the Verification column. Citations were checked against the sources themselves; terms were not changed.

- **verified**: a source that was actually opened supports the decision (it may be a different authority from the one first cited; the cell says which).
- **contradicted**: an opened source recommends something else. The term is kept as it is until a reviewer decides.
- **unverified**: the source could not be opened, or does not cover the point. Treat the term as a judgement.
- **n/a**: the row cites no external source.

Evidence keys:

- **MTC**: Microsoft Terminology Collection (TBX export), downloaded from https://learn.microsoft.com/en-us/globalization/reference/microsoft-terminology (file: https://download.microsoft.com/download/b/2/d/b2db7a7c-8d33-47f3-b2c1-ee5e6445cf45/MicrosoftTermCollection.zip). The export is dated November 2024.
- **SG**: Microsoft localization style guide, https://download.microsoft.com/download/f/f/7/ff70427c-1f7e-429f-96be-724d2e49cd47/ita-ita-StyleGuide.pdf
- **CLDR**: https://raw.githubusercontent.com/unicode-org/cldr/main/common/main/it.xml
- **IATE**: queried through the public IATE search service; the links point to the entry pages.

| Table | verified | contradicted | unverified | n/a |
| --- | --- | --- | --- | --- |
| Register and typography | 8 | 1 | 5 | 2 |
| Terms | 31 | 5 | 12 | 23 |
| Total | 39 | 6 | 17 | 25 |

- The Italian slash-plural, severity-level and other judgement rows have no external source.

## Sources

| Key | Source |
| --- | --- |
| MS-SG | Microsoft Italian Localization Style Guide (ita-ita) — https://download.microsoft.com/download/f/f/7/ff70427c-1f7e-429f-96be-724d2e49cd47/ita-ita-StyleGuide.pdf (sections 2.2 "Use of the second person", 4.1.5 Capitalization, punctuation: Dashes and hyphens, Ellipsis, Quotation mark; 5.4.2 Error messages) |
| MS-TERM | Microsoft Terminology / Language Portal — https://learn.microsoft.com/globalization/reference/microsoft-terminology |
| CRUSCA-G | Accademia della Crusca, *Genere dei forestierismi* — https://accademiadellacrusca.it/it/consulenza/genere-dei-forestierismi/1229 |
| TRECCANI | Vocabolario Treccani — https://www.treccani.it/vocabolario/ |
| IATE | IATE, the EU terminology database — https://iate.europa.eu |
| CLDR | Unicode CLDR, it locale (decimal comma, grouping dot) — https://cldr.unicode.org |
| judgement | No authoritative source settles the term. The most widely used Italian software term was chosen. |

## Register and typography

| Rule | Decision | Source | Verification |
| --- | --- | --- | --- |
| Address | Informal **tu** throughout ("Accedi al tuo account", "Controlla la connessione"). The machine draft was already mostly *tu*; a few impersonal or *Lei* fragments were aligned. | MS-SG 2.2 ("Address the user directly, using the second person pronoun": *Vuoi continuare?*, *Dai al tuo PC…*) | **verified**: SG 2.2: second person ("Vuoi continuare?", "Dai al tuo PC…") |
| Buttons and commands | 2nd-person-singular imperative, which is the Microsoft Italian command form: "Salva", "Annulla", "Esegui backup ora", "Scarica backup". Do **not** use the infinitive ("Salvare"). | MS-SG 4.1.5 examples ("Modifica filmato", "Importa/Esporta file", "Salva con nome…") | **unverified**: SG has no explicit rule; "Modifica filmato" is an example, but SG also renders some commands with the infinitive ("Selezionare", "Fare clic") |
| Tooltips and instructions | Imperative with *tu*: "Fai clic per copiare", "Trascina qui…". | MS-SG | **unverified**: no SG rule found; SG examples use "Fare clic sul pulsante" (infinitive) |
| Error messages | "Non è possibile …" / "Non è stato possibile …"; never "Impossibile …". "Failed to X" → "X non riuscito/a" or "Non è possibile X". | MS-SG 5.4.2 (*"The translation 'impossibile' should be avoided"*) | **verified**: SG 5.4.2: "Non è possibile"; "impossibile" should be avoided |
| Gender-neutral copy | Avoid gendered participles addressed to the user: "Ti diamo il bentornato" (not "Bentornato"), "per mantenere l'accesso" (not "restare connesso"). | MS-SG (Microsoft voice, inclusive language); judgement for the specific phrasings | **verified**: SG 3.1: rephrase, e.g. "Ti diamo il benvenuto" |
| Capitalisation | Sentence case. UI items capitalise only the first word ("Conservazione log", "Esegui controllo preliminare"). | MS-SG 4.1.5 | **verified**: SG 4.1.5 |
| Key names | All caps: ESC, BARRA SPAZIATRICE. | MS-SG 4.1.5 ("Enter → INVIO") | **verified**: SG 4.1.5 and key table: ESC, BARRA SPAZIATRICE |
| Em dash | Not used in Italian copy. Asides use commas or parentheses. Explanations use a colon. Title separators use a spaced hyphen ("Modifica amministratore - {username}", "Fase 1 - Fondamenta"). English log literals keep their dash (`CORS: origin blocked — …`). | MS-SG, *Em dash* ("Don't use the em dash in Italian. Instead, replace it with a hyphen") and *Hyphen* (asides → commas) | **verified**: SG, Dashes and hyphens |
| Quotation marks | « » for quoted UI labels, search terms and user-visible phrases ("«{query}»", «Aggiungi amministratore»). Single quotes are not used in prose. English literals in code or log output stay as they are. | MS-SG, *Quotation mark* ("Avoid single quotation marks") | **unverified**: SG says to avoid single quotes; it does not prescribe « » |
| Apostrophe | Straight ASCII `'` everywhere. This was the dominant form, and it is safe inside code-adjacent strings. Typographic `’` was normalised. | MS-SG (following the source is acceptable for technical implications); judgement | **unverified**: the SG "follow the source" remark is about quotation marks, not apostrophes |
| Ellipsis | `…` (U+2026) in progress messages and placeholders ("Verifica in corso…"). Code such as `[...]` or `{...}` stays as written. | MS-SG, *Ellipsis* | **verified**: SG, Ellipsis (the single-character form is not specified) |
| Accents | Grave on è/È ("è", "È possibile"), acute on perché/affinché/né. Never "E'". | TRECCANI | **unverified**: Treccani accent article did not render |
| Numbers in prose | Decimal comma and grouping dot ("0,1 più 0,2", "1.500,50", "4,88 milioni"). Code values keep the dot (`0.1 + 0.2 === …`, `1500.5000`). | CLDR it | **verified**: CLDR it: decimal ",", group "."; CLDR does not group 4-digit numbers (1500,50) |
| Units | Space between number and unit: "30 s", "10 MB", "{hours} h", "5 000 ms". | MS-SG; CLDR | **contradicted**: CLDR it groups with "." and not below 5 digits, so "5 000 ms" does not match (https://raw.githubusercontent.com/unicode-org/cldr/main/common/main/it.xml) |
| Plural fragments | Where the source builds a sentence from fixed fragments, the `/e` and `/i` slash form is used ("riga/e", "selezionato/i"). This follows the pattern already present in the file. | judgement (see unresolved queries) | **n/a**: no external source cited |
| Not translated | Product and tech names (Aumovio, CATHERINE, Catherine, Oracle, Mira ORM, MiraORM, Next.js, CORS, CSRF, JWT, SSE, IIS, Excel, JSON, Web Vitals, Golden Signals, Apdex), HTTP codes, identifiers, env vars, paths, URLs, CLI commands, backtick spans, browser and Next.js console messages. Server status banner strings ("Redirecting in", "Back online.") are localized in the shell dictionary (namespace `serverStatus`); quote the Italian wording from that namespace. | brief | **n/a**: no external source cited |

## Terms

| EN | IT | Source / note | Verification |
| --- | --- | --- | --- |
| sign in / sign-in | accedi / accesso | MS-TERM (Windows: "Accedi") | **verified**: MTC: Accedi, accesso |
| sign out / signing out | esci / disconnessione (in corso) | MS-TERM ("Esci"); "Disconnessione in corso…" for progress | **contradicted**: MTC UI element "Sign out" = Disconnetti; the verb entry lists uscire, disconnettere |
| session | sessione | MS-TERM | **verified**: MTC: sessione |
| session timeout / expired | timeout della sessione / sessione scaduta | MS-TERM | **unverified**: MTC "time-out" = timeout; compound and "expired" not listed |
| Extend session | Estendi sessione | judgement | **n/a**: no external source cited |
| dashboard | dashboard (**feminine**: "la dashboard") | CRUSCA-G (the gender of loanwords follows established usage); the feminine is prevalent in Italian IT usage — judgement | **unverified**: Crusca page gives general gender criteria only; "dashboard" is not mentioned |
| template (the CATHERINE app template) | template | judgement. "modello" would clash with "modelli di IA" on the same pages | **n/a**: no external source cited |
| template (Excel or e-mail file template) | modello ("Scarica il modello di esempio") | MS-TERM | **verified**: MTC: modello |
| upload / upload area | caricamento / caricare ("Carica file", "Area di caricamento file") | MS-TERM | **verified**: MTC: caricare, caricamento |
| drop (files) | rilascia | MS-TERM | **verified**: MTC: rilasciare |
| browse (files) | sfoglia | MS-TERM | **verified**: MTC: sfogliare |
| download (noun / verb) | download / scarica | MS-TERM | **verified**: MTC: download, scaricare |
| backup / back up now | backup / Esegui backup ora | MS-TERM (accepted loan) | **verified**: MTC: backup, eseguire un backup |
| restore | ripristina / ripristino | MS-TERM | **verified**: MTC: ripristinare, ripristino |
| purge | eliminazione (definitiva) / elimina | judgement; MS-TERM uses "eliminare definitivamente" for permanent deletion | **contradicted**: MTC "purge" = rimuovere, rimuovere definitivamente, ripulire. "eliminare definitivamente" is listed for "destroy" |
| delete permanently | elimina definitivamente | MS-TERM | **verified**: MTC: "eliminare definitivamente" (entry "destroy"); "eliminazione definitiva" (entry "hard delete") |
| integrity / Data Integrity | integrità / Integrità dei dati | MS-TERM | **verified**: MTC: integrità, integrità dei dati |
| tamper / tampered / tamper-evident | manomissione / manomesso / antimanomissione | IATE ("manomissione") | **verified**: IATE: manomissione, https://iate.europa.eu/entry/result/3588136/en-it ("antimanomissione" not checked) |
| audit log / audit trail / audit record | log di audit / traccia di audit / record di audit | judgement: "audit" is an established loan in Italian security and IT usage and was already dominant in the draft (77 occurrences). MS-TERM alternative: "log di controllo". | **verified**: judgement row; MTC lists both "log di controllo" and "log di audit" |
| logging (activity) / Logging & Observability (page) | logging, registrazione nei log / **Log e osservabilità** | judgement; "Registrazione" was dropped because it also means "sign-up" | **n/a**: no external source cited |
| log (noun) | log | MS-TERM (accepted loan) | **verified**: MTC: log (also registro) |
| observability | osservabilità | TRECCANI (osservabilità); judgement for the IT sense | **verified**: Treccani: https://www.treccani.it/vocabolario/osservabilita/ ; MTC: osservabilità |
| live / live tail | in tempo reale / flusso in tempo reale | MS-TERM | **unverified**: MTC "live" (broadcast sense) keeps "live" |
| request ID | ID richiesta | MS-TERM pattern ("ID + noun") | **unverified**: not in MTC |
| trace (noun) | traccia | MS-TERM | **verified**: MTC: traccia, registro di traccia |
| verify / verification | verifica | MS-TERM | **verified**: MTC: verificare, verifica |
| validation | convalida | MS-TERM | **verified**: MTC: convalida |
| retain / retained (verify status) | mantieni / mantenuto | judgement | **n/a**: no external source cited |
| retention (logs, records) | conservazione | IATE ("conservazione dei dati") | **verified**: IATE: conservazione di dati, https://iate.europa.eu/entry/result/892777/en-it |
| exclude / excluded | escludi / escluso | MS-TERM | **unverified**: not in MTC |
| conflict | conflitto | MS-TERM | **verified**: MTC: conflitto |
| pending | in attesa | MS-TERM | **contradicted**: MTC: "in sospeso", not "in attesa" |
| skipped | ignorato/a | MS-TERM | **unverified**: not in MTC |
| failed (status) | non riuscito/a | MS-SG 5.4.2 | **verified**: SG sample "non riuscita" |
| omitted | omesso | TRECCANI (the draft had the archaic "omisso") | **verified**: Treccani: https://www.treccani.it/vocabolario/omettere/ shows "omesso" |
| accent colour | colore principale | MS-TERM (Windows Personalization: "colore principale") | **verified**: MTC: colore principale (also colore in primo piano) |
| support (team) / Help Center | supporto / Centro assistenza | MS-TERM | **unverified**: MTC: supporto (supported); "Centro assistenza" not listed |
| Help Assistant | Assistente di supporto | judgement | **n/a**: no external source cited |
| super admin / admin / user (roles) | Super amministratore / Amministratore / Utente | judgement (two words; the draft mixed "Superamministratore" and "Super amministratore") | **n/a**: no external source cited |
| admin (person, in prose) | amministratore | judgement: prose and messages use the full word. The draft mixed "admin" and "amministratore". Short tier badges in the Help nav keep "Admin" / "Super Admin". | **n/a**: no external source cited |
| permission / permission flags | autorizzazione / flag delle autorizzazioni | MS-TERM | **verified**: MTC: autorizzazione ("flag" not listed) |
| allow-list | elenco (delle origini) consentite | judgement (avoids the "lista" calque) | **n/a**: no external source cited |
| provisioning (accounts) | creazione degli account | judgement | **n/a**: no external source cited |
| release (event) / version | release / versione | judgement (accepted loan in IT); "Cronologia versioni" for the page | **n/a**: no external source cited |
| Release Candidate | Versione candidata al rilascio (long) / RC (badge) | judgement | **n/a**: no external source cited |
| GA | GA | judgement | **n/a**: no external source cited |
| changelog | changelog | accepted loan; "Note di rilascio" for release notes | **n/a**: no external source cited |
| breaking change | modifica incompatibile | judgement | **n/a**: no external source cited |
| health / healthy / degraded | stato / integro / degradato | MS-TERM (Azure "Integro") | **unverified**: MTC: healthy = integro; health = integrità (not "stato"); "degraded" not listed |
| liveness / readiness (probes) | Liveness / Readiness | judgement: Kubernetes probe names are left in English, as in Italian Kubernetes documentation | **n/a**: no external source cited |
| severity levels (syslog) | Emergenza, Allarme, Critico, Errore, Avviso (warning), Nota (notice), Informazioni, Debug | judgement. "Nota" for *notice* avoids two "Avviso" entries | **n/a**: no external source cited |
| acknowledge (alert) | conferma | MS-TERM | **unverified**: MTC entry is the general sense ("dare atto") |
| escalated (alert transition) | aggravato | judgement | **n/a**: no external source cited |
| alert | avviso | MS-TERM | **verified**: MTC: avviso |
| scheduled jobs | attività pianificate | MS-TERM (Utilità di pianificazione "attività") | **verified**: MTC: task = attività; Task Scheduler = Utilità di pianificazione |
| lazy (query, pool) | differito | judgement | **n/a**: no external source cited |
| bind variable | bind variable | judgement (Oracle term, kept) | **n/a**: no external source cited |
| pool / pooling | pool / pooling | accepted loan | **n/a**: no external source cited |
| capability (money) | capacità (monetaria) | judgement: keeps "capability" distinct from "feature" (funzionalità) | **n/a**: no external source cited |
| feature | funzionalità | MS-TERM | **verified**: MTC: funzionalità |
| ledger / append-only | registro (contabile) / append-only | judgement | **n/a**: no external source cited |
| reversing entry | registrazione di storno | IATE | **verified**: IATE: storno, https://iate.europa.eu/entry/result/3520219/en-it |
| segregation of duties | separazione dei compiti | IATE | **contradicted**: IATE: "divisione dei compiti" / "separazione delle funzioni", https://iate.europa.eu/entry/result/748027/en-it |
| garbage collection (collections) | garbage collection (raccolte) | judgement ("collezioni" is a false friend) | **n/a**: no external source cited |
| locale (registry field) | impostazioni locali | MS-TERM | **verified**: MTC: impostazioni locali |
| offline | offline | MS-TERM | **verified**: MTC: offline |
| Back online | di nuovo online | MS-TERM | **unverified**: not in MTC |
| sidebar / top bar | barra laterale / barra superiore | MS-TERM | **unverified**: MTC: barra laterale (supported); "top bar" not listed |
| breadcrumb | percorso di navigazione | MS-TERM | **unverified**: not in MTC |
| clipboard | appunti | MS-TERM | **verified**: MTC: Appunti |
| dismiss | chiudi | MS-TERM | **contradicted**: MTC (dismiss a notification) = ignorare / eliminare, not "chiudi" |

## Reviewer queries (open)

- `dashboard` gender: the copy uses the feminine "la dashboard". If the brand voice prefers the masculine "il dashboard" (analogy with *cruscotto*), change it in every file.
- `audit` vs Microsoft's "controllo": "log di audit" was kept. Switch everything to "log di controllo" if strict Microsoft terminology is required.
- The Help nav tier badges are "Admin" / "Super Admin". They are left short for badge width. Confirm or change them to "Amministratore" / "Super amministratore".
- Help category `roleGroup` shows English "System": the Italian module spreads it from `en-US` and has no override slot (needs a code change outside this unit).
- Slash plurals ("riga/e", "selezionato/i") come from fragment-built English sentences. The source needs count-aware keys to remove them.
