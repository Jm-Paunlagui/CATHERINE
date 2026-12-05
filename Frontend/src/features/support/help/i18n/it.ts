/** ⚠ Machine-drafted Italian — needs native-speaker review before release. */
/** Italian copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-it.md); human native sign-off pending. */
import type { HelpArticleId, HelpCategoryId, HelpCorpusCopy } from "@/features/support/help/help.types";
import enUS, { type HelpText as SourceHelpText } from "./en-US";

const categoryCopy: Record<HelpCategoryId, { label: string; description: string; roleGroup?: string }> = {
    "account-login": { label: "Account e accesso", description: "Password, accesso, sessioni e sicurezza dell'account" },
    "getting-started": { label: "Per iniziare", description: "Una rapida panoramica dell'app e delle sue sezioni" },
    appearance: { label: "Aspetto e personalizzazione", description: "Modalità chiara/scura, palette dei colori principali, layout e trasparenza" },
    "version-history": { label: "Cronologia versioni", description: "Note di rilascio, badge della versione e ciclo di release" },
    "money-currency": { label: "Denaro e valute", description: "Come vengono memorizzati e formattati gli importi mantenendone la precisione" },
    "dashboard-home": { label: "Dashboard e Home", description: "La pagina Home pubblica e la Dashboard dopo l'accesso" },
    "errors-troubleshooting": { label: "Errori e risoluzione dei problemi", description: "Il significato delle schermate di errore e i casi in cui si ricarica l'intera pagina" },
    "database-connection": { label: "Database e connessioni", description: "Come l'app comunica con Oracle e gestisce i pool di connessioni" },
    "mira-orm": { label: "Mira ORM", description: "Il livello di query in stile documentale sopra SQL Oracle" },
    caching: { label: "Cache", description: "Come l'app memorizza le letture e mantiene aggiornati i dati in cache" },
    "cors-setup": { label: "Configurazione CORS", description: "Quali origini possono chiamare l'API e perché" },
    "request-lifecycle": { label: "Ciclo di vita della richiesta", description: "I controlli ordinati che ogni richiesta attraversa" },
    "boot-config-build": { label: "Avvio, configurazione e build", description: "Come il server si avvia, convalida la configurazione e viene pacchettizzato" },
    "logging-audit": { label: "Log e audit", description: "I due record prodotti da ogni richiesta e come consultarli", roleGroup: "Sistema" },
    "metrics-observability": { label: "Metriche e osservabilità", description: "Dashboard delle metriche dal vivo, golden signal e avvisi", roleGroup: "Sistema" },
    "admin-management": { label: "Gestione degli amministratori e RBAC", description: "Account privilegiati, ruoli e controllo degli accessi", roleGroup: "Sistema" },
};

const articleCopy: Record<HelpArticleId, { question: string; answer: string; highlights: string[]; tags: string[] }> = {
    "lockout-policy": {
        question: "Cosa succede se inserisco troppe volte la password sbagliata?",
        answer: "Dopo diversi tentativi di accesso non riusciti, il tuo account viene bloccato temporaneamente. Il blocco è progressivo: a ogni ciclo successivo diminuisce il numero di tentativi consentiti e aumenta l'attesa prima di poter riprovare. Se esaurisci tutti i cicli di blocco, l'account smette del tutto di accettare accessi e rimane così finché un amministratore non reimposta la password.",
        highlights: ["il tuo account viene bloccato temporaneamente", "a ogni ciclo successivo diminuisce il numero di tentativi consentiti e aumenta l'attesa", "finché un amministratore non reimposta la password"],
        tags: ["password", "blocco", "accesso", "account bloccato", "tentativi non riusciti", "bloccato", "reimpostazione"],
    },
    "lockout-escalation": {
        question: "Quanto dura il blocco dell'accesso e diventa più severo ogni volta?",
        answer: "Sì, aumenta intenzionalmente. Il primo blocco è breve: una breve pausa, poi puoi riprovare. Ma a ogni nuovo blocco si inaspriscono due aspetti: hai meno tentativi prima del blocco successivo e l'attesa prima di riprovare diventa più lunga. Lo scopo è rallentare chi cerca di indovinare la tua password, senza penalizzarti quasi per nulla se hai semplicemente fatto uno o due errori di battitura. Se continui a non riuscire in ogni fase, l'account smette del tutto di accettare accessi e può essere riattivato solo da un amministratore che reimposta la password: a quel punto aspettare non serve più.",
        highlights: ["Il primo blocco è breve", "a ogni nuovo blocco si inaspriscono due aspetti", "l'account smette del tutto di accettare accessi"],
        tags: ["blocco", "escalation", "progressivo", "tempo di attesa", "nuovo tentativo", "tentativi"],
    },
    "session-timeout": {
        question: "Perché mi è stata chiusa la sessione dopo un periodo di inattività?",
        answer: "La sessione usa una credenziale di accesso di breve durata, che scade dopo circa trenta minuti. Alla scadenza, il server segnala il timeout della sessione e l'app ti riporta alla schermata di accesso, così nessuno può usare una sessione lasciata incustodita. Mentre sei attivo, una credenziale di durata maggiore rinnova quella breve in background senza interromperti, quindi puoi continuare a lavorare senza dover accedere di nuovo.",
        highlights: ["scade dopo circa trenta minuti", "ti riporta alla schermata di accesso", "rinnova quella breve in background senza interromperti"],
        tags: ["sessione", "timeout", "inattività", "disconnessione", "scadenza", "token"],
    },
    "credentials-safe": {
        question: "Dove viene memorizzata la mia password e la pagina può leggere il token di accesso?",
        answer: "La password non viene mai memorizzata in testo normale: ne viene conservato solo un hash crittografico unidirezionale, che nemmeno un amministratore può riconvertire nella password. Dopo un accesso riuscito, il server imposta la sessione in un cookie sicuro gestito dal browser, che JavaScript della pagina non può leggere. Uno script nel browser non può quindi sottrarre il token di sessione e la credenziale viene inviata automaticamente con ogni richiesta, senza che la pagina la conservi.",
        highlights: ["non viene mai memorizzata in testo normale", "un cookie sicuro gestito dal browser, che JavaScript della pagina non può leggere"],
        tags: ["password", "hash", "cookie", "token", "sicurezza", "credenziali", "httponly"],
    },
    "wrong-password-message": {
        question: "Perché un nome utente errato mostra lo stesso errore di una password errata?",
        answer: "È una scelta intenzionale. Un nome utente sconosciuto e un nome corretto con password errata restituiscono esattamente lo stesso messaggio. Se l'app dicesse «utente inesistente» in un caso e «password errata» nell'altro, qualcuno potrebbe sondare il modulo di accesso per scoprire quali nomi utente esistono. Restituire la stessa risposta in entrambi i casi mantiene riservata questa informazione.",
        highlights: ["restituiscono esattamente lo stesso messaggio"],
        tags: ["errore", "credenziali non valide", "nome utente", "enumerazione", "sicurezza", "accesso"],
    },
    "what-is-this": {
        question: "Che cos'è questa applicazione?",
        answer: "È un template di partenza: uno scheletro di applicazione web già funzionante su cui costruire un prodotto reale. Include le parti necessarie a ogni app seria, ma che nessuno vuole ricreare: accesso sicuro, autorizzazioni basate sui ruoli, un design system personalizzabile, log delle richieste, metriche dal vivo, gestione degli errori e un livello database. Le schermate di esempio mostrano come funziona ogni componente.",
        highlights: ["un template di partenza", "accesso sicuro, autorizzazioni basate sui ruoli, un design system personalizzabile, log delle richieste, metriche dal vivo"],
        tags: ["per iniziare", "template", "panoramica", "introduzione", "che cos'è"],
    },
    "landing-pages": {
        question: "Dove arrivo quando apro l'app o dopo aver effettuato l'accesso?",
        answer: "Aprendo l'app arrivi alla pagina Home pubblica, che presenta il template e include una demo di sicurezza dal vivo. Dopo l'accesso vieni indirizzato alla tua Dashboard: una pagina iniziale personalizzata che ti saluta per nome e mostra solo le scorciatoie consentite al tuo ruolo. Se il ruolo non dispone di scorciatoie, viene mostrato uno stato vuoto chiaro invece di segnaposto vuoti.",
        highlights: ["la pagina Home pubblica", "alla tua Dashboard", "mostra solo le scorciatoie consentite al tuo ruolo"],
        tags: ["home", "dashboard", "pagina iniziale", "per iniziare", "navigazione"],
    },
    "find-help": {
        question: "Come trovo risposte a domande come queste?",
        answer: "Hai due possibilità. Questo Centro assistenza è la raccolta completa: sfoglia le categorie a destra oppure cerca nella casella in alto per andare direttamente a una risposta. In ogni altra parte dell'app trovi un pulsante di assistenza mobile nell'angolo in basso a destra: fai clic (o premi Ctrl+K) per cercare le stesse risposte senza lasciare la pagina.",
        highlights: ["cerca nella casella in alto", "un pulsante di assistenza mobile nell'angolo in basso a destra"],
        tags: ["assistenza", "ricerca", "assistente", "per iniziare", "supporto", "ctrl+k"],
    },
    "dark-mode": {
        question: "Come passo dalla modalità chiara a quella scura?",
        answer: "Apri il pannello di personalizzazione e scegli una modalità di colore: Chiara, Scura o Sistema. Sistema segue la preferenza del sistema operativo e si aggiorna in tempo reale se cambi la modalità del sistema. La scelta viene salvata su questo dispositivo e resta attiva alla visita successiva.",
        highlights: ["Chiara, Scura o Sistema", "Sistema segue la preferenza del sistema operativo"],
        tags: ["modalità scura", "modalità chiara", "tema", "aspetto", "sistema", "schema colori"],
    },
    "accent-palette": {
        question: "Posso cambiare i colori principali dell'app?",
        answer: "Sì. Scegli una delle palette predefinite oppure un singolo colore personalizzato, da cui l'app ricava uno schema coordinato completo. Appena scegli, cambiano tutti i colori principali dell'app (pulsanti, link, evidenziazioni e grafici), perché fanno riferimento alle stesse variabili di colore. Testi e icone restano leggibili con qualsiasi palette, poiché l'app ricalcola automaticamente il contrasto sia per la modalità chiara sia per quella scura.",
        highlights: ["un singolo colore personalizzato, da cui l'app ricava uno schema coordinato completo", "ricalcola automaticamente il contrasto"],
        tags: ["palette", "accento", "colore", "colore personalizzato", "aspetto", "tema"],
    },
    "layout-transparency": {
        question: "A cosa servono le opzioni di layout e trasparenza?",
        answer: "Il layout alterna la struttura dell'app tra una barra laterale a sinistra e una barra di navigazione in alto: scegli quella che preferisci. La trasparenza attiva o disattiva gli effetti di sfondo satinato e sfocato dietro pannelli e finestre; disattivandola ottieni superfici piatte e opache, che alcune persone trovano più riposanti o più veloci sui dispositivi meno recenti. Entrambe le preferenze vengono salvate su questo dispositivo.",
        highlights: ["una barra laterale a sinistra e una barra di navigazione in alto", "La trasparenza attiva o disattiva gli effetti di sfondo satinato e sfocato"],
        tags: ["layout", "barra laterale", "barra superiore", "trasparenza", "sfocatura", "aspetto"],
    },
    "personalize-stored": {
        question: "Le impostazioni dell'aspetto si sincronizzano tra dispositivi?",
        answer: "No: la personalizzazione è interamente locale. Le preferenze di modalità, palette, layout e trasparenza vengono salvate solo in questo browser e non inviate mai al server. Si caricano subito e funzionano anche prima dell'accesso, ma dovrai impostarle di nuovo su un altro dispositivo o browser.",
        highlights: ["vengono salvate solo in questo browser", "non inviate mai al server"],
        tags: ["personalizzazione", "sincronizzazione", "locale", "archiviazione", "dispositivo", "impostazioni"],
    },
    "where-changelog": {
        question: "Dove posso vedere le modifiche tra una release e l'altra?",
        answer: "La pagina Cronologia versioni elenca ogni voce di release: data, numero di versione, titolo e un elenco puntato delle modifiche. È pubblica, quindi puoi consultarla prima di accedere; inoltre, il badge della versione mostrato nell'app deriva dalla voce più recente.",
        highlights: ["data, numero di versione, titolo e un elenco puntato delle modifiche", "È pubblica"],
        tags: ["changelog", "versione", "note di rilascio", "cronologia", "aggiornamenti"],
    },
    "version-badge": {
        question: "Cosa indica il badge della versione accanto al nome dell'app?",
        answer: "Mostra la versione attuale e la relativa fase di rilascio. Una release attraversa varie fasi (sviluppo, alpha, beta, release candidate e infine stabile) e il badge indica quella della voce pubblicata più recente. Un badge precedente alla fase stabile segnala che la build è ancora in maturazione; un badge stabile indica una release completa.",
        highlights: ["sviluppo, alpha, beta, release candidate e infine stabile", "un badge stabile indica una release completa"],
        tags: ["versione", "badge", "fase", "stabile", "beta", "ciclo di release", "semver"],
    },
    "money-exact": {
        question: "Perché in questa app il denaro viene gestito con tanta attenzione?",
        answer: "I normali numeri dei computer non possono rappresentare esattamente molti valori decimali: il classico esempio è che 0,1 più 0,2 non dà esattamente 0,3. Per gli importi monetari non è accettabile, quindi l'app conserva ogni importo come valore decimale esatto, che non viene mai arrotondato durante i calcoli. L'importo viene formattato solo per la visualizzazione; il valore esatto sottostante è sempre preservato.",
        highlights: ["valore decimale esatto, che non viene mai arrotondato durante i calcoli", "il valore esatto sottostante è sempre preservato"],
        tags: ["denaro", "valuta", "decimale", "arrotondamento", "esatto", "precisione"],
    },
    "display-vs-stored": {
        question: "Perché un importo visualizzato può avere meno decimali di quelli inseriti?",
        answer: "Ogni valuta ha una scala di visualizzazione, cioè il numero di decimali mostrati sullo schermo. La maggior parte delle valute ne mostra due; alcune nessuno, come lo yen giapponese, e poche ne mostrano tre. Questo riguarda solo la presentazione. Il valore memorizzato mantiene tutta la sua precisione: un importo mostrato con due decimali è formattato, non arrotondato, e il valore esatto resta disponibile.",
        highlights: ["il numero di decimali mostrati sullo schermo", "formattato, non arrotondato"],
        tags: ["visualizzazione", "decimali", "scala", "valuta", "formato", "arrotondamento"],
    },
    "money-inert": {
        question: "Questa app addebita denaro o contiene un portafoglio?",
        answer: "No. La capacità monetaria è un insieme di strumenti, non un prodotto. Non ci sono portafoglio, registro contabile o schermata di pagamento: solo le fondamenta decimali esatte su cui un progetto potrebbe costruire una funzionalità monetaria. Finché non viene configurata una valuta di base, il meccanismo monetario rimane completamente inattivo.",
        highlights: ["un insieme di strumenti, non un prodotto", "il meccanismo monetario rimane completamente inattivo"],
        tags: ["denaro", "portafoglio", "pagamento", "funzionalità", "valuta", "strumenti"],
    },
    "home-vs-dashboard": {
        question: "Qual è la differenza tra Home e Dashboard?",
        answer: "Home è la pagina pubblica iniziale: chiunque può vederla e presenta il template con una dimostrazione di sicurezza dal vivo. Dopo l'accesso, ogni utente arriva alla Dashboard. Ti dà il benvenuto e mostra le scorciatoie disponibili per il tuo ruolo, quindi ruoli diversi vedono dashboard diverse.",
        highlights: ["Home è la pagina pubblica iniziale", "Dopo l'accesso, ogni utente arriva alla Dashboard"],
        tags: ["home", "dashboard", "pagina iniziale", "pubblica", "scorciatoie"],
    },
    "security-demo": {
        question: "Che cos'è la demo di sicurezza dal vivo nella pagina Home?",
        answer: "È un pannello che invia al backend in esecuzione richieste malevole rappresentative e mostra se ciascuna è stata bloccata. È una dimostrazione reale, non un prototipo: prova che i livelli di sicurezza dell'app intercettano davvero i tipi di attacco per cui sono stati progettati.",
        highlights: ["invia al backend in esecuzione richieste malevole rappresentative", "È una dimostrazione reale, non un prototipo"],
        tags: ["demo di sicurezza", "home", "attacco", "bloccato", "difesa", "dal vivo"],
    },
    "dashboard-shortcuts": {
        question: "Perché nella Dashboard vedo scorciatoie diverse da quelle di un collega?",
        answer: "Ogni scorciatoia dichiara quali ruoli possono usarla e la Dashboard ti mostra solo quelle compatibili con il tuo ruolo. Un ruolo con più privilegi vede più scorciatoie, uno di base ne vede meno. È un filtro di comodità aggiuntivo rispetto ai veri controlli di accesso: il server continua ad applicare le autorizzazioni a ogni richiesta, indipendentemente da ciò che mostra la Dashboard.",
        highlights: ["la Dashboard ti mostra solo quelle compatibili con il tuo ruolo", "il server continua ad applicare le autorizzazioni a ogni richiesta"],
        tags: ["dashboard", "scorciatoie", "ruolo", "autorizzazioni", "accesso"],
    },
    "full-page-vs-inline": {
        question: "Perché alcuni errori occupano tutto lo schermo e altri restano nel punto in cui si verificano?",
        answer: "L'app distingue due tipi di problema. La schermata intera viene sostituita solo quando quella corrente non può davvero proseguire: la sessione è terminata, l'intera app è soggetta a rate limiting oppure il server non risponde. Tutto il resto (un messaggio di convalida, un rifiuto di autorizzazione o un conflitto tra record) rimane in linea nel punto in cui stai lavorando, così non perdi mai un modulo compilato a metà per vedere un semplice messaggio di convalida.",
        highlights: ["La schermata intera viene sostituita solo quando quella corrente non può davvero proseguire", "rimane in linea nel punto in cui stai lavorando", "non perdi mai un modulo compilato a metà"],
        tags: ["errore", "pagina intera", "in linea", "sostituzione", "convalida", "risoluzione problemi"],
    },
    "error-envelope": {
        question: "Perché i messaggi di errore sono coerenti e non mostrano mai dettagli tecnici grezzi?",
        answer: "Ogni errore del server passa attraverso un unico classificatore e viene restituito in una forma prevedibile: stato, codice stabile, titolo e messaggio chiaro. Il testo grezzo del database, la query e lo stack trace restano nel log del server, dove gli operatori possono consultarli: tu vedi solo la versione sicura e depurata. Così i dettagli interni sensibili restano fuori dal browser, mentre il supporto riceve un ID richiesta per rintracciare l'errore esatto.",
        highlights: ["un unico classificatore", "Il testo grezzo del database, la query e lo stack trace restano nel log del server", "un ID richiesta per rintracciare l'errore esatto"],
        tags: ["errore", "messaggio", "formato", "ID richiesta", "risoluzione problemi", "log"],
    },
    "what-to-do": {
        question: "Ho ricevuto un errore: cosa devo fare?",
        answer: "Per prima cosa leggi il messaggio: nella maggior parte dei casi si tratta di avvisi di convalida o autorizzazione che indicano esattamente cosa correggere. Se l'app ti ha riportato alla schermata di accesso, la sessione è semplicemente scaduta: accedi di nuovo e continua. Se vedi la schermata di servizio non disponibile, attendi un momento e riprova; di solito il problema si risolve da solo. Se persiste, annota l'ID richiesta mostrato nell'errore e comunicalo all'amministratore, che potrà trovare la riga corrispondente nel log del server.",
        highlights: ["leggi il messaggio", "accedi di nuovo e continua", "annota l'ID richiesta"],
        tags: ["errore", "risoluzione problemi", "cosa fare", "riprovare", "ID richiesta", "supporto"],
    },
    "server-outage-lock": {
        question: "Perché la pagina si attenua, mostra «Reindirizzamento tra» e poi mi reindirizza quando il server non è disponibile?",
        answer: "È intenzionale. Finché il messaggio in alto indica che il server si sta riavviando o non è raggiungibile, pulsanti, link e campi della pagina vengono sospesi: appaiono attenuati e i clic non hanno effetto, così non compili un modulo per poi scoprire che il salvataggio non riesce. Puoi comunque leggere e scorrere; restano attivi anche il messaggio in alto, le notifiche popup, il pulsante chiaro/scuro e la × che chiude una finestra aperta. Accanto al messaggio, un conto alla rovescia («Reindirizzamento tra 57 s») arriva a un minuto dall'inizio del problema; allo zero viene mostrata la schermata «Servizio non disponibile», che ricorda la pagina in cui ti trovavi, così il pulsante «Riprendi da dove avevi interrotto» ti riporta lì quando il server si ripristina. Se il server risponde prima della fine del conto alla rovescia, il messaggio dice «Di nuovo online.» e tutto riprende a funzionare senza aggiornare la pagina. La sospensione è solo un aiuto visivo: il server continua a controllare autonomamente ogni richiesta.",
        highlights: ["È intenzionale.", "Puoi comunque leggere e scorrere", "arriva a un minuto dall'inizio del problema", "così il pulsante «Riprendi da dove avevi interrotto» ti riporta lì quando il server si ripristina", "tutto riprende a funzionare senza aggiornare la pagina"],
        tags: ["disattivato", "attenuato", "non cliccabile", "sospeso", "bloccato", "interruzione", "server non disponibile", "reindirizzamento", "conto alla rovescia", "servizio non disponibile", "di nuovo online"],
    },
    "how-db-works": {
        question: "Come si connette l'app al database?",
        answer: "L'app comunica con Oracle tramite connessioni in pool: un insieme gestito di connessioni pronte all'uso che le richieste prendono in prestito e restituiscono, invece di aprirne una nuova ogni volta. I pool vengono creati al primo utilizzo e ricostruiti automaticamente con backoff se il database è momentaneamente irraggiungibile; un monitor dello stato controlla ogni pool per rilevare e ripristinare quelli in errore, invece di lasciarli degradare senza segnalarlo.",
        highlights: ["connessioni in pool", "I pool vengono creati al primo utilizzo", "un monitor dello stato controlla ogni pool"],
        tags: ["database", "Oracle", "connessione", "pool", "stato", "backoff"],
    },
    "no-raw-sql": {
        question: "Gli sviluppatori scrivono SQL diretto? È protetto dalle injection?",
        answer: "Per il normale accesso ai dati non si scrive SQL diretto a mano. L'app usa un livello di query che trasforma richieste semplici e strutturate in istruzioni sicure per il database: ogni valore fornito passa come parametro associato e ogni nome di tabella o colonna viene racchiuso tra virgolette. Poiché non è possibile concatenare un valore nella query, il comune attacco injection semplicemente non ha una superficie su cui agire.",
        highlights: ["ogni valore fornito passa come parametro associato", "il comune attacco injection semplicemente non ha una superficie su cui agire"],
        tags: ["SQL", "injection", "sicuro", "bind variable", "query", "database", "sicurezza"],
    },
    "demo-mode": {
        question: "L'app può funzionare anche senza database?",
        answer: "Sì. La modalità demo sostituisce il database reale con uno store di fixture in memoria. Lo stesso accesso, gli stessi controlli delle password e lo stesso comportamento funzionano senza modifiche, ma usando fixture invece di Oracle. È ideale per valutare o dimostrare l'app senza predisporre un database.",
        highlights: ["sostituisce il database reale con uno store di fixture in memoria", "funzionano senza modifiche"],
        tags: ["modalità demo", "database", "fixture", "senza database", "in memoria", "offline"],
    },
    "what-is-mira": {
        question: "Che cos'è il livello di query in stile documentale?",
        answer: "È un livello dati che permette al codice di lavorare con il database usando comandi familiari e strutturati come documenti (trova un elemento, aggiornane uno, inseriscine uno) invece di scrivere SQL a mano. Dietro le quinte, traduce ogni comando in una corretta istruzione Oracle parametrizzata. Gli sviluppatori hanno un'interfaccia leggibile e pratica; il database riceve comunque SQL corretto e sicuro.",
        highlights: ["comandi familiari e strutturati come documenti", "traduce ogni comando in una corretta istruzione Oracle parametrizzata"],
        tags: ["ORM", "Mira", "query", "documento", "stile MongoDB", "database"],
    },
    "lazy-cursor": {
        question: "Quando viene eseguita davvero una query?",
        answer: "Le query sono differite. Descrivere una query (quali record trovare, come ordinarli e quanti recuperarne) non esegue nulla da solo. Il database viene contattato solo quando chiedi il risultato, nel passaggio terminale che lo recupera. Puoi così comporre una query in più fasi senza effettuare un round trip al database finché i dati non ti servono davvero.",
        highlights: ["Le query sono differite", "Il database viene contattato solo quando chiedi il risultato"],
        tags: ["query", "differita", "cursore", "ORM", "Mira", "prestazioni"],
    },
    "advanced-unused": {
        question: "L'app sfrutta tutte le potenzialità di questo livello dati?",
        answer: "Solo in parte. Le schermate del template usano semplici letture e scritture tramite un unico pool di connessioni. Le funzionalità più avanzate (pipeline di aggregazione, join tra tabelle, funzioni finestra e query gerarchiche) sono già disponibili ma non utilizzate; un progetto può adottarle quando ne ha bisogno.",
        highlights: ["Solo in parte", "sono già disponibili ma non utilizzate"],
        tags: ["ORM", "Mira", "aggregazione", "join", "avanzate", "non usate", "funzionalità"],
    },
    "how-cache-works": {
        question: "Come funziona la cache in questa app?",
        answer: "Il backend mantiene una cache in-process: alcune richieste di lettura vengono ricordate per un breve periodo, così le richieste ripetute possono ricevere una risposta dalla memoria invece di interrogare di nuovo il database. Ogni area in cache risiede in uno store nominato con impostazioni proprie. Non c'è un server di cache esterno: la cache si trova nell'app in esecuzione.",
        highlights: ["una cache in-process", "ricevere una risposta dalla memoria invece di interrogare di nuovo il database"],
        tags: ["cache", "memorizzazione nella cache", "prestazioni", "lettura", "store", "memoria"],
    },
    "cache-invalidation": {
        question: "In che modo l'app evita di servire dati in cache obsoleti dopo una modifica?",
        answer: "La parte difficile della cache non è memorizzare i dati, ma sapere quando eliminarli. Quando una richiesta modifica i dati, l'app svuota le voci di cache interessate, così la lettura successiva le ricostruisce dalla fonte. Se l'app usa più processi worker, un'invalidazione su un worker viene inoltrata agli altri, così nessuno continua a servire una copia obsoleta dopo una modifica.",
        highlights: ["l'app svuota le voci di cache interessate", "viene inoltrata agli altri", "nessuno continua a servire una copia obsoleta"],
        tags: ["cache", "invalidazione", "obsoleto", "aggiornato", "worker", "cluster"],
    },
    "cache-stampede": {
        question: "Cosa succede se molte richieste non trovano contemporaneamente il dato in cache?",
        answer: "L'app le accorpa. Se più richieste chiedono contemporaneamente gli stessi dati non memorizzati, solo una esegue davvero il lavoro costoso; le altre attendono e condividono quel risultato. In questo modo, un'ondata di richieste identiche non assale il database nello stesso momento per recuperare lo stesso valore.",
        highlights: ["solo una esegue davvero il lavoro costoso", "le altre attendono e condividono quel risultato"],
        tags: ["cache", "tempesta di richieste", "single flight", "accorpamento", "concorrenza", "prestazioni"],
    },
    "what-is-cors": {
        question: "Che cos'è CORS e perché l'app lo applica?",
        answer: "CORS controlla quali siti web possono inviare richieste a questa API da un browser. Per impostazione predefinita, il browser impedisce a una pagina di un sito di chiamare un'API su un altro; l'app dichiara un elenco esplicito di origini attendibili, così solo il tuo frontend può comunicare con l'API. Le richieste provenienti da un'origine non elencata vengono rifiutate prima di raggiungere qualsiasi logica applicativa.",
        highlights: ["quali siti web possono inviare richieste a questa API", "un elenco esplicito di origini attendibili", "vengono rifiutate prima di raggiungere qualsiasi logica applicativa"],
        tags: ["CORS", "origine", "elenco consentiti", "cross-origin", "browser", "sicurezza"],
    },
    "configure-cors": {
        question: "Dove si configurano le origini consentite?",
        answer: "Le origini consentite si impostano nella configurazione, non nel codice: aggiungere un nuovo indirizzo frontend è quindi una modifica dell'ambiente e non del codice. Se distribuisci il frontend su un nuovo dominio e le richieste iniziano a essere bloccate, aggiungere quel dominio all'impostazione delle origini consentite è quasi sempre la soluzione.",
        highlights: ["si impostano nella configurazione, non nel codice", "aggiungere quel dominio all'impostazione delle origini consentite è quasi sempre la soluzione"],
        tags: ["CORS", "configurazione", "origine", "dominio", "bloccato", "setup", "ambiente"],
    },
    "middleware-chain": {
        question: "Cosa succede a una richiesta tra il suo arrivo e la gestione?",
        answer: "Ogni richiesta attraversa una sequenza fissa e ordinata di controlli prima che il codice delle funzionalità possa vederla. Nell'ordine, passa dalle intestazioni di sicurezza, dal filtro di sicurezza, dall'assegnazione dell'ID richiesta, dal parsing del body, dalla misurazione dei tempi di risposta, dalla compressione, dai controlli cross-origin, dal parsing dei cookie, dalla protezione contro le richieste contraffatte cross-site e dal rate limiting. Solo una richiesta che supera tutti i controlli raggiunge la route che svolge il lavoro effettivo.",
        highlights: ["una sequenza fissa e ordinata di controlli", "Solo una richiesta che supera tutti i controlli raggiunge la route"],
        tags: ["middleware", "richiesta", "ciclo di vita", "catena", "ordine", "pipeline"],
    },
    "order-matters": {
        question: "Perché l'ordine dei controlli è importante?",
        answer: "Perché ogni passaggio dipende da quelli precedenti. Le intestazioni di sicurezza vengono prima, così si applicano a tutto. L'ID richiesta viene assegnato subito, affinché ogni passaggio successivo e ogni riga di log possano essere associati a quella richiesta. Il body deve essere analizzato prima che qualcuno possa leggerlo. L'ordine è intenzionale e fisso: cambiarlo comprometterebbe le garanzie su cui si basa ciascun passaggio.",
        highlights: ["ogni passaggio dipende da quelli precedenti", "L'ordine è intenzionale e fisso"],
        tags: ["middleware", "ordine", "sequenza", "ID richiesta", "ciclo di vita", "dipendenza"],
    },
    "error-catch-all": {
        question: "Cosa gestisce una richiesta che non corrisponde a nessuna route o genera un errore?",
        answer: "Due handler si trovano proprio alla fine della catena. Le richieste senza route corrispondente arrivano a un handler not-found; quelle che generano un errore o falliscono passano a un unico handler globale degli errori, che le converte nella risposta di errore standard dell'app. Sono aggiunti per ultimi intenzionalmente, perché un handler degli errori può intercettare solo ciò che è stato registrato prima di lui.",
        highlights: ["a un handler not-found", "a un unico handler globale degli errori", "Sono aggiunti per ultimi intenzionalmente"],
        tags: ["errore", "404", "non trovato", "handler", "middleware", "ciclo di vita"],
    },
    "boot-guard": {
        question: "Che cos'è il controllo boot guard eseguito all'avvio?",
        answer: "All'avvio, il server convalida la configurazione prima di fare qualsiasi altra cosa. Il boot guard verifica che ogni segreto richiesto sia presente, sufficientemente lungo e non sia ancora il segnaposto del template. In produzione, se qualcosa manca o non è sicuro, il processo rifiuta di avviarsi invece di partire in uno stato non sicuro: un controllo fail-closed che trasforma una configurazione errata in un chiaro errore di avvio, non in una vulnerabilità silenziosa.",
        highlights: ["convalida la configurazione prima di fare qualsiasi altra cosa", "il processo rifiuta di avviarsi invece di partire in uno stato non sicuro", "fail-closed"],
        tags: ["avvio", "startup", "configurazione", "segreti", "convalida", "fail-closed"],
    },
    clustering: {
        question: "Il server viene eseguito in un solo processo o in più processi?",
        answer: "Può essere eseguito come cluster di processi worker per usare più di un core CPU oppure come singolo worker. In un cluster, un worker viene eletto leader per le attività pianificate, così un'attività ricorrente non viene eseguita più volte. Se un worker si arresta in modo anomalo, viene sostituito; anche lo spegnimento è controllato: le richieste in corso possono terminare prima che il processo esca.",
        highlights: ["come cluster di processi worker", "un worker viene eletto leader per le attività pianificate", "lo spegnimento è controllato"],
        tags: ["cluster", "worker", "processo", "leader", "spegnimento", "avvio"],
    },
    "pkg-build": {
        question: "Come viene pacchettizzato il backend per la distribuzione?",
        answer: "Il backend può essere compilato in un unico eseguibile autonomo, così da funzionare senza installare un runtime separato sul computer di destinazione. Durante la build, alcuni componenti nativi non incorporabili nel bundle vengono copiati accanto all'eseguibile, che potrà così trovarli durante l'esecuzione. La configurazione viene letta da un file accanto all'eseguibile, perciò l'app funziona indipendentemente dalla cartella da cui viene avviata.",
        highlights: ["un unico eseguibile autonomo", "La configurazione viene letta da un file accanto all'eseguibile"],
        tags: ["build", "bun", "eseguibile", "distribuzione", "pacchetto", "nativo"],
    },
    "two-records": {
        question: "Quali informazioni registra l'app per ogni richiesta?",
        answer: "Ogni richiesta produce due record indipendenti. Il primo è un insieme di righe di log in testo semplice su disco, raggruppate per gravità e contrassegnate con data e ora, macchina, processo e ID di correlazione della richiesta. Il secondo è una riga strutturata in una tabella di audit, con metodo, endpoint, stato, durata, indirizzo del client e autore. La riga di audit viene scritta dopo l'invio della risposta, così il logging non rallenta mai l'utente.",
        highlights: ["due record indipendenti", "righe di log in testo semplice su disco", "una riga strutturata in una tabella di audit"],
        tags: ["logging", "audit", "log", "record", "richiesta", "traccia"],
    },
    "request-id-trace": {
        question: "Come posso ricostruire tutto ciò che ha fatto una singola richiesta?",
        answer: "Usando il suo ID richiesta. Ogni richiesta riceve un ID univoco appena arriva, che viene aggiunto alla risposta, inserito in ogni riga di log prodotta e memorizzato nella relativa riga di audit. Partendo da una riga di audit puoi recuperare tutte le righe di log scritte da quella richiesta: un ID collega l'intera sequenza, che è proprio lo scopo del sistema.",
        highlights: ["Usando il suo ID richiesta", "un ID collega l'intera sequenza"],
        tags: ["ID richiesta", "traccia", "correlazione", "logging", "audit", "debug"],
    },
    redaction: {
        question: "I valori sensibili vengono esclusi dai log?",
        answer: "Sì: le credenziali e i dati personali vengono oscurati prima di essere scritti. Esistono intenzionalmente due elenchi di oscuramento: le righe di log rimuovono sia le credenziali sia i dati personali, mentre il record di audit usa un elenco più ristretto che riguarda solo le credenziali, perché quella colonna è una prova forense e oscurarla troppo eliminerebbe silenziosamente dettagli utili a un'indagine successiva.",
        highlights: ["le credenziali e i dati personali vengono oscurati prima di essere scritti", "due elenchi di oscuramento"],
        tags: ["oscuramento", "sensibili", "credenziali", "privacy", "logging", "audit"],
    },
    "browse-logs": {
        question: "Dove posso consultare i log e i record di audit?",
        answer: "Nella pagina Log e osservabilità, riservata al ruolo più elevato. L'area Log di audit offre due viste: una legge la traccia di audit dal database con statistiche, tabella filtrabile e tracciamento per richiesta; l'altra legge i file di log su disco per gravità e offre un flusso dal vivo che trasmette le nuove righe man mano che vengono scritte.",
        highlights: ["Nella pagina Log e osservabilità", "un flusso dal vivo che trasmette le nuove righe man mano che vengono scritte"],
        tags: ["log", "consultazione", "traccia di audit", "flusso dal vivo", "osservabilità", "logging"],
    },
    "how-metrics-work": {
        question: "In che modo l'app misura le proprie prestazioni?",
        answer: "Misura sé stessa senza strumenti di monitoraggio esterni. L'app registra continuamente la durata di ogni route, il numero di richieste servite e la frequenza degli errori, oltre a controlli in background sullo stato del sistema. Registrare una richiesta costa poco: i valori vengono ordinati e riepilogati solo quando apri effettivamente la dashboard.",
        highlights: ["senza strumenti di monitoraggio esterni", "la durata di ogni route, il numero di richieste servite e la frequenza degli errori"],
        tags: ["metriche", "osservabilità", "prestazioni", "monitoraggio", "dashboard", "telemetria"],
    },
    "golden-signals": {
        question: "Come si legge la dashboard delle metriche?",
        answer: "I riquadri della scheda Panoramica mostrano i quattro golden signal di un servizio sano. La latenza indica quanto durano le richieste, misurata usando percentili elevati affinché gli outlier lenti non vengano nascosti dalla media. Il traffico è il numero di richieste servite. Gli errori sono la quota di richieste non riuscite. La saturazione indica quanto è carico il sistema: memoria, ritardo dell'event loop e utilizzo del pool database. Le suddivisioni per route qui sotto aiutano a trovare l'endpoint lento o con errori.",
        highlights: ["i quattro golden signal", "La latenza", "Il traffico", "Gli errori", "La saturazione"],
        tags: ["metriche", "dashboard", "golden signal", "latenza", "traffico", "errori", "saturazione"],
    },
    alerts: {
        question: "Come funzionano gli avvisi sulle metriche e perché non inviano spam?",
        answer: "Un insieme di regole viene confrontato con le misurazioni più recenti per determinare se qualcosa non funziona correttamente. Le notifiche vengono inviate solo quando cambia lo stato: al primo avviso, quando si aggrava o quando si risolve, non a ogni controllo. Un problema costante, verificato ogni minuto, genererebbe altrimenti sempre lo stesso avviso; registrare solo i cambiamenti mantiene significative le notifiche.",
        highlights: ["Le notifiche vengono inviate solo quando cambia lo stato", "registrare solo i cambiamenti mantiene significative le notifiche"],
        tags: ["avvisi", "metriche", "notifica", "transizione", "regole", "osservabilità"],
    },
    "frontend-telemetry": {
        question: "L'app misura anche l'esperienza nel browser?",
        answer: "Sì. Il frontend raccoglie misurazioni delle prestazioni web (quanto rapidamente la pagina diventa utilizzabile e quanto è stabile) insieme agli errori non intercettati, e le invia all'app. Queste segnalazioni sono consentite intenzionalmente anche prima dell'accesso, perché servono proprio a misurare la pagina di accesso, che ogni utente vede per prima.",
        highlights: ["misurazioni delle prestazioni web", "sono consentite intenzionalmente anche prima dell'accesso"],
        tags: ["frontend", "telemetria", "web vitals", "prestazioni", "browser", "metriche"],
    },
    roles: {
        question: "Quali ruoli esistono e cosa può fare ciascuno?",
        answer: "Gli account privilegiati hanno uno di tre ruoli: utente di base, amministratore e super amministratore. L'accesso non si basa su una tabella di autorizzazioni fissa: ogni azione protetta definisce la propria regola in base al ruolo. In generale, gli amministratori gestiscono le funzionalità quotidiane, mentre i super amministratori possono accedere anche alle aree sensibili, come logging, metriche e gestione degli account.",
        highlights: ["uno di tre ruoli", "ogni azione protetta definisce la propria regola in base al ruolo"],
        tags: ["RBAC", "ruoli", "admin", "super admin", "controllo accessi", "autorizzazioni"],
    },
    "tamper-evident": {
        question: "Come fa l'app a sapere se una riga dell'account è stata modificata direttamente nel database?",
        answer: "Ogni account privilegiato contiene una firma crittografica sui suoi campi chiave. Prima di apportare modifiche, l'app ricalcola la firma e rifiuta l'operazione se non corrisponde: una riga modificata direttamente nel database non può quindi essere aggiornata, eliminata o disattivata finché la firma non viene riparata. Dopo ogni modifica legittima la riga viene firmata di nuovo, mantenendo intatta la protezione.",
        highlights: ["una firma crittografica sui suoi campi chiave", "rifiuta l'operazione se non corrisponde", "una riga modificata direttamente nel database non può quindi essere aggiornata, eliminata o disattivata"],
        tags: ["firma", "manomissione", "integrità", "account", "RBAC", "sicurezza"],
    },
    "safety-guards": {
        question: "Cosa impedisce a un amministratore di escludere tutti dall'app?",
        answer: "Ci sono due protezioni. Prima di eliminare o disattivare un account, l'app conta i super amministratori ancora attivi e rifiuta l'azione se ne rimarrebbero zero: non puoi mai rimuovere l'ultimo super amministratore. Inoltre, non è mai possibile impostare una nuova password sul valore predefinito noto per la reimpostazione, così il segnaposto non può diventare silenziosamente una credenziale reale e funzionante.",
        highlights: ["non puoi mai rimuovere l'ultimo super amministratore", "non è mai possibile impostare una nuova password sul valore predefinito noto per la reimpostazione"],
        tags: ["protezione", "ultimo admin", "controllo", "password predefinita", "RBAC", "blocco"],
    },
    provisioning: {
        question: "Come vengono creati i nuovi account privilegiati?",
        answer: "Solo dalla schermata di gestione degli account: non esiste una registrazione pubblica autonoma. Un amministratore esistente crea ogni account, ne imposta il ruolo e può reimpostare le password, riparare una firma danneggiata o disattivare l'account dalla stessa lista, dove ogni riga mostra a colpo d'occhio ruolo, stato di attività e integrità.",
        highlights: ["non esiste una registrazione pubblica autonoma", "Un amministratore esistente crea ogni account"],
        tags: ["creazione account", "crea account", "admin", "registrazione", "elenco", "RBAC"],
    },
};

const detailCopy = {
    "display-vs-stored": {
        formula: { label: "Importo visualizzato", text: "valore memorizzato → formatta secondo la scala di visualizzazione della valuta (valore invariato)" },
        defList: {
            label: "Termini",
            items: [
                { name: "Valore memorizzato", desc: "L'importo esatto conservato internamente, con precisione completa.", color: "purple" as const },
                { name: "Scala di visualizzazione", desc: "Numero di decimali mostrati sullo schermo per una valuta (0, 2 o 3).", color: "blue" as const },
            ],
        },
        example: {
            title: "Un importo memorizzato con più decimali di quelli mostrati",
            variant: "info" as const,
            steps: [
                { label: "Valore memorizzato", value: "1500.5000" },
                { label: "Scala di visualizzazione della valuta", value: "2 decimali" },
            ],
            result: "Visualizzato come 1.500,50: il valore esatto resta invariato",
            exampleLabel: "Esempio",
            resultLabel: "Risultato",
        },
        callout: {
            variant: "info" as const,
            text: "{mark} Una valuta che mostra meno decimali viene formattata solo per facilitarne la lettura.",
            mark: "La visualizzazione non arrotonda mai il valore memorizzato.",
        },
    },
    "golden-signals": {
        defList: {
            label: "I quattro golden signal",
            items: [
                { name: "Latenza", desc: "Durata delle richieste, misurata con percentili elevati per mostrare gli outlier lenti.", color: "blue" as const },
                { name: "Traffico", desc: "Numero di richieste attualmente servite dall'app.", color: "purple" as const },
                { name: "Errori", desc: "Quota di richieste che falliscono con un errore del server.", color: "red" as const },
                { name: "Saturazione", desc: "Carico del sistema: memoria, ritardo dell'event loop e utilizzo del pool database.", color: "orange" as const },
            ],
        },
        callout: {
            variant: "info" as const,
            text: "Inizia dai riquadri per una panoramica dello stato, poi usa la {mark} per individuare l'endpoint specifico all'origine di un segnale negativo.",
            mark: "suddivisione per route",
        },
    },
};

const corpus: HelpCorpusCopy = enUS.corpus.map((category) => {
    const categoryText = categoryCopy[category.id];
    return {
        ...category,
        ...categoryText,
        articles: category.articles.map((article) => {
            const { highlights, ...localized } = articleCopy[article.id];
            const detail = detailCopy[article.id as keyof typeof detailCopy];
            const highlight = article.highlight.map((item, index) => {
                const phrase = highlights[index];
                if (phrase === undefined) throw new Error(`Missing Italian highlight ${index} for Help article "${article.id}"`);
                return { ...item, phrase };
            });
            return {
                ...article,
                ...localized,
                highlight,
                ...(detail ? { detail } : {}),
            };
        }),
    };
});

const text = {
    ...enUS,
    header: {
        titleLead: "Centro ",
        titleAccent: "assistenza",
        subtitle: "Trova risposte alle domande più comuni su CATHERINE",
    },
    footer: {
        prompt: "Non trovi quello che cerchi?",
        contact: "Per ulteriore assistenza, contatta l'amministratore di sistema.",
    },
    body: {
        nav: {
            landmark: "Categorie della guida",
            heading: "Categorie",
            searchPlaceholder: "Cerca nella guida…",
            allCategories: "Tutte le categorie",
            articleOne: "{count} articolo",
            articleMany: "{count} articoli",
            categoryOne: "{count} categoria",
            categoryMany: "{count} categorie",
            tierAdmin: "Admin",
            tierSuperAdmin: "Super Admin",
            roleScoped: "Limitato per ruolo",
        },
        panel: {
            empty: "Nessun articolo disponibile.",
            noResults: "Non abbiamo trovato risultati per «{query}».",
            didYouMean: "Forse intendevi",
            clearFilters: "Cancella filtri",
            resultOne: "{count} risultato per «{query}»",
            resultMany: "{count} risultati per «{query}»",
        },
    },
    corpus,
} satisfies SourceHelpText;

export type HelpText = typeof text;
export default text;
