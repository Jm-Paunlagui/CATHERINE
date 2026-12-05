/** ⚠ Machine-drafted Italian — needs native-speaker review before release. */
/** Italian copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-it.md); human native sign-off pending. */
import type { MoneyText } from "./en-US";

const text: MoneyText = {
    sections: {
        overview: "Panoramica",
        whyNotNumber: "Perché non usare Number",
        currencyModel: "Modello valutario",
        moneyTable: "Definire una tabella monetaria",
        signing: "Firmare una riga monetaria",
        idempotency: "Route monetarie idempotenti",
        streaming: "Trasmettere un saldo",
        export: "Esportare importi monetari",
        accounting: "Regole contabili",
        next: "Prossimi passi",
    },
    hero: {
        kicker: "Riferimento",
        titleHighlight: "Denaro",
        title: "{highlight} e valute",
        summary: "CATHERINE fornisce una **capacità** monetaria, non una funzionalità monetaria. Include aritmetica decimale esatta, un registro delle valute, firma delle righe consapevole degli importi, route idempotenti, streaming in tempo reale ed esportazione sicura per gli importi, ma nessun Wallet e nessun gruppo Finance. Questa pagina è il riferimento per costruire su questa base il tuo dominio monetario, correttamente, fin dal primo giorno.",
        badges: {
            decimals: "Decimali esatti (BigInt)",
            iso: "ISO 4217",
            column: "Nessuna colonna valuta",
            ledgers: "Registri append-only",
            idempotent: "Idempotente",
            license: "Apache 2.0",
        },
        calloutTitle: "Sono regole di contabilizzazione, non preferenze stilistiche",
        callout: "Ogni regola di questa pagina ha una **conseguenza di audit** se viene violata. Un errore di arrotondamento non è una minuzia di formattazione: compromette l'identità contabile. Leggi questa pagina prima di aggiungere una sola colonna monetaria.",
    },
    why: {
        title: "Perché non usare `Number`",
        intro: "Un `Number` JavaScript è un numero in virgola mobile a doppia precisione IEEE-754. Per gli importi monetari presenta due problemi distinti, entrambi dimostrabili con valori reali:",
        cards: {
            fractions: {
                title: "Le frazioni non sono rappresentate esattamente",
                body: '0.1 + 0.2 === 0.30000000000000004. Sommando una colonna di questi valori, il totale si discosta. Money.from("0.1").add(Money.from("0.2")).toStorage() === "0.3000", esattamente.',
            },
            scale: {
                title: "La scala va in overflow senza avvisi",
                body: "Con numeri interi scalati, un importo oltre 9.0e11 alla scala 4 supera MAX_SAFE_INTEGER e viene arrotondato senza errori. Il coefficiente BigInt non ha un limite massimo: il valore rimane intatto.",
            },
        },
        codeTitle: "Money: coefficiente BigInt più scala intera",
        precisionTitle: "Nessun arrotondamento: la precisione eccessiva viene rifiutata, non troncata",
        precisionBody: "`toStorage()` genera un errore **400** per valori con più di quattro decimali non nulli, invece di troncarli silenziosamente in `NUMBER(19,4)`. Il troncamento silenzioso perde un centesimo; un errore esplicito è un bug individuabile nel punto di chiamata.",
    },
    currency: {
        title: "Modello valutario",
        intro: "La valuta di base è un **dato di sistema**, conservato nella configurazione (`MONEY_BASE_CURRENCY`), mai in una colonna della riga di transazione. Si persiste solo il codice ISO 4217 di tre lettere; i simboli sono elementi di presentazione risolti tramite il registro.",
        codeTitle: "Il registro: codice, scala di visualizzazione, simbolo, impostazioni locali",
        definitions: {
            storageScale: {
                name: "Scala di archiviazione",
                value: "Sempre 4 (NUMBER(19,4)) per tutte le valute: è così possibile sommare due colonne monetarie senza conoscere una scala specifica per valuta.",
            },
            displayScale: {
                name: "Scala di visualizzazione",
                value: "Da 0 a 3 per valuta. Serve solo alla presentazione: formatta, ma non arrotonda mai il valore memorizzato.",
            },
            persisted: {
                name: "Valore persistito",
                value: "Solo il codice di tre lettere e solo quando serve davvero (ad es. in una riga di cambio). Mai un simbolo.",
            },
        },
        invariantTitle: "L'invariante che chi copia il template non deve violare",
        invariant: "Un importo non espresso nella valuta di base non deve mai raggiungere direttamente una colonna monetaria. La conversione avviene al **confine di lettura**, usando il tasso valido alla data della riga: l'inserimento di un tasso più recente non modifica quindi un dato passato.",
    },
    table: {
        title: "Definire una tabella monetaria",
        intro: "Due classi di colonne, mai una sola. Un importo contabilizzato e un tasso sono tipi di valore diversi con scale diverse: non mescolarli.",
        ddlTitle: "Contratto delle colonne (DDL di riferimento: il template non ne include alcuno)",
        bindTitle: "Associa la STRING a scala fissa, mai un double",
        calloutTitle: "Il DDL di riferimento completo è nel README dello schema",
        callout: "`Backend/sql/README.md` contiene il DDL commentato per `T_FX_RATE_DEV`, la tabella delle epoche della valuta di base e un registro a partita singola. Copiali quando crei un dominio monetario, non prima.",
    },
    signing: {
        title: "Firmare una riga monetaria",
        intro: "Un HMAC è verificabile solo se chi firma e chi verifica costruiscono un oggetto di campi **identico byte per byte**. Prima occorre canonizzare gli importi, altrimenti quattro rappresentazioni dello stesso importo producono quattro digest.",
        spellingsTitle: "Quattro rappresentazioni, quattro digest: l'errore da evitare",
        projectionTitle: "Un'unica proiezione, con importi canonizzati, condivisa da chi firma e da chi verifica",
        calloutTitle: "Un solo builder, mai quattro",
        callout: "In un progetto precedente, la proiezione era stata copiata in quattro punti (due usavano `parseFloat`, due `Number()`) e una riga corretta risultava TAMPERED per sempre. Deve esistere una sola funzione di proiezione. Gli hash delle righe aggiungono difesa in profondità; **append-only** è il controllo principale.",
    },
    idempotency: {
        title: "Rendere idempotente una route monetaria",
        intro: "Una richiesta duplicata che sposta denaro non è recuperabile a posteriori. Il client invia un `Idempotency-Key`; una ripetizione restituisce l'esito memorizzato invece di contabilizzare due volte.",
        codeTitle: "Montalo dopo RateLimiter e prima dell'handler",
        definitions: {
            methods: {
                name: "Metodi protetti",
                value: "POST, PUT, PATCH. GET/DELETE passano senza modifiche.",
            },
            bodyHash: {
                name: "Hash del body",
                value: "SHA-256 di JSON stabile con chiavi ordinate: un body riordinato è la STESSA richiesta, non un conflitto.",
            },
            caller: {
                name: "Ambito del chiamante",
                value: "ID utente → IP → 'anonymous'. La chiave di un chiamante non restituisce mai la risposta di un altro (CWE-639).",
            },
            storage: {
                name: "Archiviazione",
                value: "Uno store dedicato del registro cache con TTL proprio. Si memorizzano solo esiti 2xx.",
            },
        },
    },
    streaming: {
        title: "Trasmettere un saldo",
        intro: "`ScopedSsePoller` condivide un polling tra tutti i client che osservano uno scope; `useLiveStream` gestisce il ciclo di vita della connessione sul client.",
        codeTitle: "Server + client",
        calloutTitle: "La regola d'ordine fondamentale",
        callout: "Svuota la cache **prima** di trasmettere l'evento `update`. Un client che aggiorna i dati dopo l'evento non deve mai ricevere le righe obsolete di cui gli è stata appena segnalata la modifica.",
    },
    export: {
        title: "Esportare importi monetari",
        intro: "Un importo esportato senza una base di conversione dichiarata non è verificabile. Ogni cartella di lavoro riporta valuta e base; ogni cella monetaria usa il formato ricavato dal registro.",
        codeTitle: "Formato derivato dal registro + intestazione obbligatoria della base",
        calloutTitle: "I due difetti silenziosi che questo elimina",
        callout: 'Un formato fisso `"#,##0.00"` tronca una valuta con tre decimali; `moneyFmtFor` legge la scala di visualizzazione dal registro. Inoltre `toExcelDate` applica prima lo scarto del fuso orario del valore, correggendo la differenza UTC/ora locale che salvava `06:01 AM` come `10:01 PM` del giorno precedente.',
    },
    accounting: {
        title: "Regole contabili",
        intro: "La rappresentazione stabilisce come archiviare il denaro; queste regole stabiliscono come gli è consentito comportarsi. Ognuna comporta conseguenze di audit.",
        cards: {
            postedDerived: {
                title: "Contabilizzato o derivato",
                body: "allocate() è contabilizzato: le parti sommano ESATTAMENTE al totale, con il metodo dei maggiori resti e spareggio deterministico basato su un ID stabile. divide() è derivato: richiede precisione e restituisce il resto come evidenza.",
            },
            allocation: {
                title: "allocate() mantiene sempre il totale",
                body: "Dividendo ₱100 in tre parti si ottiene 33.3334 / 33.3333 / 33.3333, mai 33/33/33 e mai un rifiuto. Un conto per differenze di arrotondamento non è lo strumento giusto per ripartire un importo.",
            },
            ledger: {
                title: "I registri sono append-only",
                body: "Una riga contabilizzata non viene mai aggiornata. Correggila con una registrazione di storno (stesso importo e segno opposto) e poi con quella corretta: entrambe restano visibili. Gli hash delle righe aggiungono difesa in profondità.",
            },
            entry: {
                title: "La partita singola è un limite dichiarato",
                body: "Il registro demo memorizza DIRECTION + AMOUNT: il saldo è corretto, ma non c'è un bilancio di verifica né il rilevamento di una contropartita mancante. La partita doppia aggiungerebbe registrazioni abbinate con somma zero.",
            },
            rates: {
                title: "Anche i tassi sono append-only",
                body: "Un tasso non si modifica: una correzione chiude il periodo valido e ne apre uno nuovo. La conversione di una riga storica riproduce sempre lo stesso importo (regola 4).",
            },
            base: {
                title: "La valuta di base è un'epoca",
                body: "Secondo IAS 21, un cambio della valuta di base vale solo per il futuro: non si ricalcolano retroattivamente i dati. La base è un'epoca indicizzata nel tempo; una riga usa quella valida al proprio CREATED_AT. bootGuard rifiuta una modifica in-place.",
            },
            duties: {
                title: "Separazione dei compiti",
                body: "Una route che movimenta denaro supporta il modello maker/checker tramite requireAccess(predicate): chi avvia l'operazione non può anche verificarla.",
            },
            close: {
                title: "Chiusura del periodo e cut-off",
                body: "Dopo la chiusura di un periodo non vi si possono più registrare operazioni. Le registrazioni retroattive in un periodo chiuso sono il difetto monetario più comune e restano invisibili fino alla riconciliazione.",
            },
            retention: {
                title: "Conservazione",
                body: "Documenti monetari: BIR RR 17-2013 = 10 anni, SOX = 7 anni. Definisci deliberatamente il periodo di conservazione: non ereditare un valore predefinito.",
            },
        },
        calloutTitle: "L'aritmetica esatta costa quasi nulla",
        callout: "BigInt è nativo, non richiede dipendenze e il percorso monetario non è critico per le prestazioni: non c'è un compromesso da valutare. L'unica decisione con un costo riguarda il `fetchTypeHandler` del driver: selezionare con `scale > 0` mantiene l'impatto nullo finché non esiste una colonna monetaria.",
    },
    next: {
        title: "Prossimi passi",
        items: {
            mira: {
                label: "Mira ORM",
                desc: "Il livello di query: transazioni, scritture con bind sicuri e join $lookup per un dominio monetario.",
            },
            database: {
                label: "Connessione al database",
                desc: "Pool e registro delle connessioni usati dal percorso monetario.",
            },
            backend: {
                code: "Backend/CLAUDE.md → Money",
                desc: "Il contratto backend obbligatorio: tipo di valore, classi di colonne, disciplina delle transazioni e regole contabili.",
            },
            schema: {
                code: "Backend/sql/README.md",
                desc: "DDL di riferimento commentato per tabella dei tassi, epoche della valuta di base e registro a partita singola.",
            },
        },
    },
    footer: "Capacità monetaria · decimali esatti, ISO 4217 © 2026 John Moises Paunlagui (Apache 2.0)",
};

export default text;
