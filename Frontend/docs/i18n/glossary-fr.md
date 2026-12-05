# French (fr-FR) localization glossary

Reference for every French string in `src/i18n/dictionaries/fr.ts` and the per-feature `i18n/fr.ts` modules.
Source of truth is always the sibling `en-US.ts`. AI localization review, 2026-12-04; a native-speaker sign-off is still pending.

## Verification 2026-12-04

Each row has a tag in the Verification column. Citations were checked against the sources themselves; terms were not changed.

- **verified**: a source that was actually opened supports the decision (it may be a different authority from the one first cited; the cell says which).
- **contradicted**: an opened source recommends something else. The term is kept as it is until a reviewer decides.
- **unverified**: the source could not be opened, or does not cover the point. Treat the term as a judgement.
- **n/a**: the row cites no external source.

Evidence keys:

- **MTC**: Microsoft Terminology Collection (TBX export), downloaded from https://learn.microsoft.com/en-us/globalization/reference/microsoft-terminology (file: https://download.microsoft.com/download/b/2/d/b2db7a7c-8d33-47f3-b2c1-ee5e6445cf45/MicrosoftTermCollection.zip). The export is dated November 2024.
- **SG**: Microsoft localization style guide, https://download.microsoft.com/download/c/7/9/c7921dbd-4531-4a4e-8490-e4656d739f3d/fra-fra-StyleGuide.pdf
- **CLDR**: https://raw.githubusercontent.com/unicode-org/cldr/main/common/main/fr.xml
- **IATE**: queried through the public IATE search service; the links point to the entry pages.

| Table | verified | contradicted | unverified | n/a |
| --- | --- | --- | --- | --- |
| Register and typography | 8 | 0 | 2 | 1 |
| Terms | 25 | 3 | 16 | 17 |
| Total | 33 | 3 | 18 | 18 |

- MS-PUNCT (Microsoft Learn) was opened; it only says French uses a space, ideally non-breaking, around most punctuation.
- GDT started returning HTTP 429 during the check; the GDT rows marked unverified should be rechecked by hand. The note on no-break spaces (test behaviour) was not tested.

## Sources

| Key | Source |
| --- | --- |
| MS-SG | Microsoft French (France) Localization Style Guide — https://download.microsoft.com/download/c/7/9/c7921dbd-4531-4a4e-8490-e4656d739f3d/fra-fra-StyleGuide.pdf |
| MS-PUNCT | Microsoft Learn, *Punctuation and separators* (fr-FR) — https://learn.microsoft.com/fr-fr/globalization/internationalization/punctuation-separators |
| MS-TERM | Microsoft Terminology / Language Portal — https://learn.microsoft.com/globalization/reference/microsoft-terminology |
| FT | FranceTerme (Commission d’enrichissement de la langue française) — https://www.culture.fr/franceterme |
| GDT | OQLF Grand dictionnaire terminologique — https://vitrinelinguistique.oqlf.gouv.qc.ca |
| AF | Académie française, *Dire, ne pas dire* — https://www.academie-francaise.fr/dire-ne-pas-dire |
| CLDR | Unicode CLDR, fr locale (number/percent formatting) — https://cldr.unicode.org |
| judgement | No authoritative source settles it; the most widely used software term was chosen |

## Register and typography

| Rule | Decision | Source | Verification |
| --- | --- | --- | --- |
| Address | « vous » throughout | MS-SG | **verified**: SG: user addressed with "vous" |
| Buttons and commands | Infinitive (« Enregistrer », « Annuler », « Exporter la trace ») | MS-SG | **unverified**: SG: no explicit infinitive rule found |
| Instructions, tooltips | Imperative with « vous » (« Cliquez pour copier », not « Cliquer pour… ») | MS-SG | **unverified**: SG: no explicit rule found (only general "indicative or imperative mood") |
| Capitalisation | Sentence case. Page and feature names keep a capital on the first word only (« Journalisation et observabilité ») | MS-SG | **verified**: SG 4.1.5 |
| Before `:` `;` `!` `?` `%`, and inside « » | A space is always written. **For now this is a plain U+0020 space, not U+00A0 / U+202F** — see the note below | MS-PUNCT, MS-SG, CLDR (fr percent pattern `#,##0 %`) | **verified**: SG: non-breaking space required (SG also says not to use them in online help live content); CLDR fr percent pattern. The U+0020 choice itself departs from these sources |
| Quotes | « » with a space inside. English literals (log messages, browser errors) go inside guillemets unchanged | MS-SG | **verified**: SG, Quotation mark (SG also says not to use « » in developer software) |
| Ellipsis | `…` (U+2026) in prose. Code samples such as `[...]` and `{...}` stay as written | MS-SG | **verified**: SG, Ellipsis |
| Apostrophe | Typographic `’` | MS-SG | **verified**: SG: curly apostrophe in general |
| Units | Space between number and unit: « 30 s », « 200 Mo », « 5 000 ms » | MS-SG, CLDR | **verified**: SG: space between number and unit; CLDR fr |
| Accented capitals | Always written (« État », « Échec », « À ») | AF | **verified**: Académie: https://www.academie-francaise.fr/questions-de-langue |
| Not translated | Product and tech names (Aumovio, CATHERINE, Oracle, Mira ORM, Next.js, CORS, CSRF, JWT, SSE, IIS, Excel, JSON, Web Vitals), HTTP codes, identifiers, env vars, paths, URLs, commands, backtick spans, syslog level names (Emergency…Debug, matching what the log files contain) | brief | **n/a**: no external source cited |

### Note: no-break spaces are deferred

Correct fr-FR typography uses U+00A0 before `:` and `%` and inside « », and U+202F before `;` `!` `?`.
These were applied during the review and then reverted. Component tests (`helpAssistantPanel`, `helpAssistantLauncher`, `codeBlock`, `signatureMismatch` fr) compare the dictionary string with DOM text. Testing Library collapses U+00A0 and U+202F to an ordinary space in the DOM text but not in the expected string, so those tests fail.
To switch to no-break spaces, first make the tests normalise the expected string too (for example `normalizer` / `.replace(/\s+/g, " ")`), then replace the spaces in the fr files.

## Terms

| EN | FR | Source / note | Verification |
| --- | --- | --- | --- |
| dashboard | tableau de bord | MS-TERM | **verified**: MTC: tableau de bord |
| sign in / sign out | se connecter / se déconnecter; noun « connexion » / « déconnexion » | MS-TERM | **verified**: MTC: se connecter, se déconnecter, connexion |
| email | e-mail | MS-TERM fr-FR (FT recommends « courriel », which is mostly used in fr-CA; Microsoft fr-FR uses « e-mail ») | **verified**: MTC: e-mail (also courriel); FranceTerme: courriel, https://www.culture.fr/franceterme/terme/INFO638 |
| upload (file into the app) | importer / importation | judgement. MS-TERM gives « charger »; for data files (Excel, backup .zip), « importer » is the established fr-FR UI wording. « Téléverser » (GDT) is not used | **verified**: MTC lists téléverser, chargement, charger vers le serveur; "importer" remains a judgement |
| download | télécharger | MS-TERM | **verified**: MTC: télécharger |
| purge | purge / purger | GDT (« purge » for database cleanup) | **unverified**: GDT record https://vitrinelinguistique.oqlf.gouv.qc.ca/fiche-gdt/fiche/8371364/purge not opened (HTTP 429). MTC "purge" = vider, supprimer définitivement |
| backup / restore (archive) | sauvegarde / restaurer, restauration | MS-TERM | **verified**: MTC: sauvegarde, restaurer, restauration |
| restore (excluded row) | rétablir | judgement: reverses an exclusion, not a backup restore | **n/a**: no external source cited |
| exclude / excluded | exclure / exclu(e) | MS-TERM | **unverified**: not in MTC |
| retain (verify status) / retained | conservation / conservé | judgement | **n/a**: no external source cited |
| create / update (status badges) | création / mise à jour (noun form for status labels) | MS-SG: status labels are nouns or participles, not infinitives | **unverified**: SG: rule on status labels not found |
| conflict | conflit | MS-TERM | **verified**: MTC: conflit |
| integrity | intégrité | MS-TERM | **verified**: MTC: intégrité |
| tamper-evident / tampered | anti-altération / altéré | judgement (« inviolable » means tamper-proof, a different claim) | **n/a**: no external source cited |
| re-sign (signature) | re-signer (with hyphen) | AF / Larousse: the hyphen avoids confusion with « résigner » | **unverified**: no Académie or Larousse entry found for "re-signer" |
| audit log | journal d’audit | MS-TERM | **verified**: MTC: journal d’audit |
| audit trail | piste d’audit | MS-TERM | **verified**: MTC: piste d’audit |
| log retention | rétention des journaux | MS-TERM (Microsoft 365 « stratégie de rétention ») | **verified**: MTC retention policy = stratégie de rétention; https://learn.microsoft.com/fr-fr/purview/retention ("log retention" itself not listed) |
| logging | journalisation | MS-TERM, GDT | **verified**: MTC; GDT https://vitrinelinguistique.oqlf.gouv.qc.ca/fiche-gdt/fiche/8355561/journalisation |
| logger | journaliseur | GDT | **unverified**: GDT "journaliseur" not found; MTC "logger" = enregistreur d’événements |
| observability | observabilité | GDT | **unverified**: MTC: observabilité (supported). The only GDT record opened covers "data observability" and rejects "observabilité des données": https://vitrinelinguistique.oqlf.gouv.qc.ca/fiche-gdt/fiche/26561245/capacite-dobservation-des-donnees |
| metrics | métriques | MS-TERM (Azure Monitor « Métriques »); not « mesures » | **verified**: https://learn.microsoft.com/fr-fr/azure/azure-monitor/metrics/data-platform-metrics uses "Métriques"; MTC differs (mesures, indicateurs de performance) |
| Four Golden Signals | quatre signaux clés | judgement (Google SRE term; « signaux » keeps the metaphor) | **n/a**: no external source cited |
| health (tab, endpoint) | santé | judgement. « Intégrité » is already used for data integrity, so « Santé » avoids the clash | **n/a**: no external source cited |
| status (account / service) | état | MS-TERM | **verified**: MTC: état (also statut) |
| status (HTTP) | statut | judgement (common usage, « statut HTTP ») | **n/a**: no external source cited |
| request ID | ID de requête | MS-TERM style (« ID » abbreviation is standard in fr-FR UI) | **unverified**: not in MTC |
| endpoint | point de terminaison | MS-TERM | **verified**: MTC: point de terminaison |
| session / session timeout | session / expiration de session | MS-TERM | **unverified**: MTC: session (supported); "time-out" = délai d’expiration / délai d’attente, compound not listed |
| token | jeton | MS-TERM, GDT | **verified**: MTC: jeton (GDT security record not checked) |
| credentials | identifiants; « données d’identification » for credential material | MS-TERM | **verified**: MTC: identifiants, informations d’identification |
| lockout | verrouillage | MS-TERM | **verified**: MTC: verrouillage de compte |
| super admin / admin / user (roles) | superadministrateur / administrateur / utilisateur | AF (1990 spelling reform: « super- » is written as one word) | **unverified**: Académie dictionary allows the closed form for "super-héros" (https://www.dictionnaire-academie.fr/article/A9S3418); "superadministrateur" itself not seen |
| permissions / permission flags | autorisations / indicateurs d’autorisation | MS-TERM | **verified**: MTC: autorisations ("indicateurs" not listed) |
| acknowledge (alert) | acquitter / acquittement | GDT | **unverified**: no GDT record found for alarm acknowledgement |
| suppressed (alert transition) | mise en sourdine | judgement (« supprimée » would read as « deleted ») | **n/a**: no external source cited |
| escalated | gravité accrue | judgement | **n/a**: no external source cited |
| garbage collection | récupération de mémoire (GC) | GDT | **unverified**: GDT record https://vitrinelinguistique.oqlf.gouv.qc.ca/fiche-gdt/fiche/8369956/recuperation-de-place not opened (HTTP 429); a search summary suggests it prefers "récupération de place" - check by hand. MTC: nettoyage de la mémoire |
| heap | tas | GDT | **unverified**: GDT record not found; MTC lists tas and segment de mémoire |
| event-loop lag | latence de la boucle d’événements | judgement | **n/a**: no external source cited |
| backoff (exponential) | temporisation exponentielle | judgement | **n/a**: no external source cited |
| pool (connection) | pool de connexions | MS-TERM (.NET docs) | **verified**: https://learn.microsoft.com/fr-fr/dotnet/framework/data/adonet/sql-server-connection-pooling uses "pool de connexions" (title uses "regroupement de connexions") |
| bind variable | variable de liaison | Oracle fr docs | **unverified**: Oracle French documentation not checked |
| lazy (query, pool) | différé / à initialisation différée | GDT | **unverified**: GDT record not found |
| master list | liste de référence | judgement | **n/a**: no external source cited |
| verify (step) | vérifier / vérification | MS-TERM | **verified**: MTC: vérifier, vérification |
| scope (purge) | périmètre | judgement | **n/a**: no external source cited |
| changelog | journal des modifications | MS-TERM | **verified**: MTC: journal des modifications |
| release / release candidate | version / version candidate | MS-TERM | **contradicted**: MTC "release candidate" = "version Release Candidate", "RC" or "version finale (RC)", not "version candidate" ("release" = version is supported) |
| Getting Started (page) | Bien démarrer | MS-TERM (Microsoft « Bien démarrer »). Used for the page and the Help category | **verified**: MTC lists "bien démarrer" (more often "Prise en main") |
| Help Center | Centre d’aide | MS-TERM | **unverified**: MTC entry is a games product name kept in English |
| Money and Currency | Montants et devises | judgement (matches the Help category) | **n/a**: no external source cited |
| raw SQL / pure SQL | SQL brut / SQL pur | judgement (follows the English distinction) | **n/a**: no external source cited |
| zoom in / zoom out | zoom avant / zoom arrière | MS-TERM | **verified**: MTC: zoom avant, zoom arrière |
| Esc / Space (keys) | Échap / Espace | MS-SG (French keyboard key names) | **contradicted**: SG key table: Échap, "Barre d’espace" (not "Espace"); MTC does list "Espace" for the Spacebar |
| breaking (change type) | rupture de compatibilité | judgement | **n/a**: no external source cited |
| GA (release-stage short label) | GA | judgement: tight 10 px label; « disponibilité générale » does not fit | **n/a**: no external source cited |
| YTD (range chip) | Cumul annuel | judgement | **n/a**: no external source cited |
| cross-site scripting / CSRF | script intersites (XSS) / falsification de requête intersites | GDT | **verified**: GDT https://vitrinelinguistique.oqlf.gouv.qc.ca/fiche-gdt/fiche/26543925/script-intersites and https://vitrinelinguistique.oqlf.gouv.qc.ca/fiche-gdt/fiche/26545138/falsification-de-requete-intersites |
| forensic | investigation (numérique) | FT | **contradicted**: FranceTerme "digital forensics" = criminalistique numérique (https://www.culture.fr/franceterme/terme/JURI78); "investigation informatique" is its term for e-discovery (https://www.culture.fr/franceterme/terme/INFO806) |
| scanning (attack) | balayage | GDT | **unverified**: GDT record https://vitrinelinguistique.oqlf.gouv.qc.ca/fiche-gdt/fiche/8363610/balayage-de-ports not opened (HTTP 429) |
