/** ⚠ Machine-drafted Italian — needs native-speaker review before release. */
/** Italian copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-it.md); human native sign-off pending. */
import type { MiraOrmText } from "./en-US";

const text: MiraOrmText = {
    sections: {
        overview: "Panoramica",
        why: "Perché Mira",
        capabilities: "Funzionalità",
        crud: "Nozioni di base CRUD",
        query: "Query e filtri",
        aggregation: "Aggregazioni e join",
        transactions: "Transazioni",
        advanced: "Avanzate",
        schema: "Schema e DCL",
        ormVsSql: "ORM o SQL diretto",
        bestPractices: "Best practice",
        debugging: "Debug",
        testing: "Test",
        next: "Prossimi passi",
    },
    hero: {
        kicker: "Per iniziare",
        summary: "Mira è l'**ORM Oracle in stile MongoDB** integrato in CATHERINE: `oracle-mongo-wrapper`. Scrivi JavaScript familiare e Mira genera SQL Oracle parametrizzato. Lo stesso modello di query va da un semplice `findOne` fino alle CTE ricorsive e alle funzioni finestra.",
        badges: {
            mongo: "Stile MongoDB",
            bind: "Bind sicuri per impostazione predefinita",
            cursors: "Cursori differiti",
            pipeline: "Pipeline di aggregazione",
            transactions: "Transazioni",
            license: "Apache 2.0",
        },
        codeTitle: "L'idea in quattro righe",
    },
    why: {
        title: "Perché scelgo Mira",
        intro: "Una rapida spiegazione da sviluppatore a sviluppatore: perché per gran parte dell'app è meglio che scrivere SQL a mano.",
        cards: {
            injection: { title: "Protezione dalle injection integrata", body: "Ogni valore passa da parseFilter / parseUpdate come bind variable. Non puoi dimenticare di parametrizzarlo: lo fa il wrapper per te (CWE-89)." },
            intent: { title: "Meno codice, intento più chiaro", body: "findOne({ USERNAME }) esprime chiaramente il requisito. Niente concatenazione di stringhe, gestione manuale dei bind o preparazione della forma dei risultati." },
            model: { title: "Un solo modello, fino alle query avanzate", body: "La stessa API concatenabile si estende dalle operazioni CRUD alle pipeline di aggregazione, ai join, alle funzioni finestra e alle CTE ricorsive." },
            escape: { title: "Puoi sempre usare SQL diretto", body: "Ti serve una query ottimizzata a mano? Passa all'SQL diretto sugli stessi pool di connessioni quando vuoi: Mira non ti vincola." },
        },
    },
    capabilities: {
        title: "Cosa può fare",
        intro: "Le funzionalità si basano su `OracleCollection`, `OracleSchema`, `OracleDCL`, `Transaction` e sui builder per pipeline, CTE e sottoquery:",
        cards: {
            crud: { title: "CRUD", body: "insertOne / insertMany, find / findOne, updateOne / updateMany, deleteOne / deleteMany, countDocuments, distinct e indici." },
            operators: { title: "Operatori di query", body: "$gt $gte $lt $lte $ne $in $nin $between $like $regex $exists e i gruppi logici $and / $or / $nor / $not." },
            aggregation: { title: "Aggregazione", body: "$match $group $project $addFields $sort $limit $skip $count $having $bucket $out $merge, concatenati in una pipeline." },
            joins: { title: "Join e operazioni insiemistiche", body: "$lookup (left/right/inner/full/self/natural), join con più condizioni, UNION / INTERSECT / MINUS." },
            analytics: { title: "Analisi", body: "Funzioni finestra (RANK, LAG, SUM cumulativa…), CTE, CTE ricorsive, CONNECT BY, PIVOT / UNPIVOT, ROLLUP / CUBE." },
            schema: { title: "Schema e autorizzazioni", body: "OracleSchema per DDL (tabelle, colonne, vincoli, sequenze, viste) e OracleDCL per GRANT / REVOKE." },
            transactions: { title: "Transazioni", body: "Transaction con savepoint, bulkWrite, MERGE / UPSERT: tutto o niente, con commit/rollback automatico." },
            performance: { title: "Strumenti per le prestazioni", body: "createPerformance(): explainPlan, statistiche delle tabelle, viste materializzate; .explain() mostra l'SQL generato." },
        },
        calloutTitle: "Questa pagina è una panoramica, non la documentazione completa",
        callout: "Il riferimento completo degli operatori si trova nel README di `@paunlagui/mira` (`Backend/node_modules/@paunlagui/mira/README.md`). Di seguito trovi esempi rappresentativi ed eseguibili per ogni area.",
    },
    crud: {
        title: "Nozioni di base CRUD",
        intro: "Una collection è un riferimento a una tabella; non viene eseguito nulla finché non chiami un metodo terminale.",
        codeTitle: "Crea · Leggi · Aggiorna · Elimina",
        lazyTitle: "find() è differito",
        lazyBody: "`find()` costruisce una query: l'SQL non viene eseguito finché non chiami un metodo terminale: `.toArray()`, `.next()`, `.count()`, `.forEach()` o `.explain()`. Non concatenare metodi dopo un terminale.",
    },
    query: {
        title: "Query e filtri",
        codeTitle: "Operatori e concatenazione",
        terminalTitle: "Metodi terminali",
        methods: {
            toArray: "Tutte le righe corrispondenti come array.",
            next: "Prima riga / verifica se esiste una riga.",
            count: "Numero di righe corrispondenti.",
            forEach: "Elabora in streaming le righe una alla volta, con memoria O(1) anche con risultati molto grandi.",
            explain: "Restituisce la stringa SQL generata senza eseguirla (debug).",
        },
    },
    aggregation: {
        title: "Aggregazioni e join",
        intro: "Un'aggregazione è un array ordinato di fasi: i dati attraversano la pipeline come un nastro trasportatore.",
        topSalesTitle: "Le 5 regioni con più vendite completate",
        lookupTitle: "$lookup: join (e come evitare ORA-00918)",
        errorTitle: "ORA-00918: colonna definita in modo ambiguo",
        errorBody: "Se la tabella unita condivide il nome di una colonna con quella a sinistra, aggiungi `select: [...]` a `$lookup` per evitare colonne duplicate nel risultato.",
    },
    transactions: {
        title: "Transazioni",
        intro: "Tutte le operazioni condividono una connessione. Il ritorno conferma la transazione, un'eccezione la annulla; puoi usare savepoint per annullamenti parziali.",
        codeTitle: "Scrittura atomica in più passaggi",
    },
    advanced: {
        title: "Funzionalità avanzate",
        intro: "Lo stesso modello dà accesso alle funzionalità analitiche di Oracle.",
        tabs: {
            window: "Funzioni finestra",
            rcte: "CTE ricorsiva",
            pivot: "PIVOT",
            sets: "Operazioni insiemistiche",
        },
        codeTitles: {
            window: "Classifica in una partizione, somma cumulativa",
            rcte: "Organigramma (visita dell'albero)",
            pivot: "Righe → colonne",
            sets: "UNION / INTERSECT / MINUS",
        },
    },
    schema: {
        title: "Schema e autorizzazioni",
        codeTitle: "DDL con OracleSchema, DCL con OracleDCL",
    },
    comparison: {
        title: "ORM o SQL diretto",
        intro: "In CATHERINE entrambi sono approcci di prima classe e condividono gli stessi pool. Ecco un confronto sincero:",
        groups: {
            miraPro: {
                title: "ORM Mira: punti di forza",
                points: {
                    bind: "Bind variable automatiche: protezione dalle injection senza sforzo",
                    boilerplate: "Molto meno codice ripetitivo per CRUD e aggregazioni",
                    composable: "Costruzione di query leggibile, componibile e differita",
                    model: "Un solo modello mentale, dalle query semplici a quelle analitiche",
                    features: "Transazioni, join, paginazione e MERGE integrati",
                },
            },
            miraCon: {
                title: "ORM Mira: compromessi",
                points: {
                    vocabulary: "C'è da imparare il vocabolario degli operatori",
                    vendorSql: "SQL esotico o specifico del fornitore può essere difficile da esprimere",
                    tuning: "Per ottimizzare devi comunque capire l'SQL generato",
                    layer: "Un ulteriore livello tra te e il database",
                },
            },
            sqlPro: {
                title: "SQL diretto: punti di forza",
                points: {
                    control: "Controllo totale: SQL preciso e tutte le funzionalità Oracle",
                    performance: "Ideale per query ottimizzate a mano e critiche per le prestazioni",
                    familiar: "Niente di nuovo da imparare se conosci già SQL",
                    client: "È semplice copiare e modificare una query da un client SQL",
                },
            },
            sqlCon: {
                title: "SQL diretto: compromessi",
                points: {
                    bind: "Devi associare ogni valore manualmente: se lo fai male, rischi injection",
                    boilerplate: "Codice ripetitivo per le comuni operazioni CRUD",
                    plumbing: "Composizione delle stringhe e gestione dei risultati manuali",
                    consistency: "È facile perdere coerenza di stile tra i membri del team",
                },
            },
        },
        ruleTitle: "La mia regola pratica",
        rule: "Scegli **Mira** per circa il 90% dell'app: CRUD, filtri, paginazione, aggregazioni e transazioni. Passa all'**SQL diretto** per le poche query ottimizzate a mano o specifiche del fornitore che il profiling richiede davvero. Entrambi associano i valori: in nessuno dei due casi concatenare input utente (CWE-89).",
    },
    bestPractices: {
        title: "Best practice",
        items: {
            bind: { title: "Lascia i bind a Mira, non interpolare mai", body: "I valori passano da parseFilter / parseUpdate come bind. L'unica eccezione documentata per l'SQL diretto è PIVOT IN, che sanifica le virgolette: non usarvi mai input utente." },
            lookup: { title: "Aggiungi select a un $lookup con colonne omonime", body: "Se la tabella unita condivide il nome di una colonna, elenca le colonne del lato destro per evitare ORA-00918." },
            lazy: { title: "Rispetta l'esecuzione differita", body: "Costruisci la query con find(), poi chiama un solo metodo terminale. Non concatenare dopo .toArray() / .next()." },
            project: { title: "Seleziona solo ciò che serve", body: "Usa .project({...}) / $project per recuperare solo le colonne necessarie: risultati più piccoli e query più veloci." },
            batch: { title: "Usa batch per evitare N+1", body: "Usa $in, insertMany o bulkUpdateByKeys invece di chiamate su singole righe in un ciclo." },
            transaction: { title: "Racchiudi le scritture multiple in una Transaction", body: "Atomicità e savepoint per annullamenti parziali, soprattutto per le operazioni che riguardano il denaro." },
        },
    },
    debugging: {
        title: "Debug",
        intro: "Controlla esattamente cosa genera Mira, senza supposizioni.",
        codeTitle: "Esamina SQL e piano di esecuzione",
        errors: {
            ora00918: "Colonna ambigua in un $lookup: aggiungi select: [...] al join.",
            ora00001: "Vincolo di unicità: usa { batchErrors: true } con insertMany per individuare la riga che causa l'errore.",
            ora01789: "Colonne non corrispondenti nella CTE ricorsiva: withRecursiveCTE ricava automaticamente gli elenchi di colonne; controlla la forma della parte anchor e di quella ricorsiva.",
        },
    },
    testing: {
        title: "Test",
        intro: "La suite di test backend usa **Vitest + Supertest** con le variabili globali di Vitest (vedi `Backend/test/server/`). Per il codice che usa Mira ci sono due schemi (i nomi dei file qui sotto sono esempi):",
        tabs: {
            unit: "Unità (simula la collection)",
            integration: "Integrazione (tabella temporanea)",
        },
        unitIntro: "Verifica la logica del servizio senza database simulando la collection con `vi.fn()`.",
        integrationIntro: "Esegui il test su una tabella reale dentro una Transaction e non eseguire mai il commit: la pulizia è garantita per costruzione.",
        unitCodeTitle: "test/server/unit/services/userService.test.ts",
        integrationCodeTitle: "test/server/integration/users.test.ts",
        calloutTitle: "Verifica l'SQL, non solo il risultato",
        callout: "Per il codice che usa molti builder, `.explain()` permette a un test unitario di verificare la forma dell'SQL generato (ad es. che un predicato sia diventato una bind variable) senza accedere al database.",
    },
    next: {
        title: "Prossimi passi",
        items: {
            database: { label: "Connessione al database", desc: "Pool, registro delle connessioni e confronto tra ORM e SQL puro." },
            gettingStarted: { label: "Per iniziare", desc: "Prerequisiti, segreti e avvio dell'app." },
            readme: { desc: "Riferimento completo degli operatori: ogni fase, builder e helper." },
            tests: { desc: "La suite Vitest + Supertest come modello per i tuoi test." },
        },
    },
    footer: "Mira ORM · oracle-mongo-wrapper © 2026 John Moises Paunlagui (Apache 2.0)",
};

export default text;
