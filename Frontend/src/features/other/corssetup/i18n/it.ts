/** ⚠ Machine-drafted Italian — needs native-speaker review before release. */
/** Italian copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-it.md); human native sign-off pending. */
import type { CORSSetupText } from "./en-US";
import type { AppPath } from "@/lib/navigation/types";

const text: CORSSetupText = {
    sections: {
        overview: "Panoramica",
        lanIp: "Usa il tuo IP LAN",
        findIp: "Trova il tuo IP",
        configure: "Configura CORS",
        howItWorks: "Come viene risolto CORS",
        allowed: "Metodi e intestazioni",
        production: "Protezione per la produzione",
        troubleshooting: "Risoluzione dei problemi",
        next: "Prossimi passi",
    },
    hero: {
        kicker: "Per iniziare",
        title: "Configurazione {product}",
        summary: "Per impostazione predefinita CATHERINE è in ascolto su **tutte le interfacce di rete**: puoi quindi raggiungerla tramite l'**IP LAN** del tuo computer, non tramite `localhost`. Questa pagina spiega come collegare il frontend, l'URL di base dell'API e `CORS_ORIGINS` del backend, per consentire al browser di comunicare con l'API.",
        badges: ["HOST=0.0.0.0", "allowedDevOrigins", "CORS con credenziali", "Protezione CWE-942"],
    },
    lanIp: {
        title: "Usa il tuo IP LAN, non localhost",
        intro: "Entrambi i server ascoltano su tutte le interfacce (backend `HOST=0.0.0.0`; `next dev` viene eseguito senza `-H`), quindi i dispositivi della rete possono raggiungere l'app usando l'IP del computer, ad esempio frontend `http://192.168.0.193:5173`, API `http://192.168.0.193:2108`. `localhost` funziona solo sul computer host.",
        cards: {
            backend: {
                title: "Backend: HOST=0.0.0.0",
                body: "Express ascolta su tutte le interfacce (Backend/.env). È raggiungibile all'indirizzo http://<your-lan-ip>:2108.",
            },
            frontend: {
                title: "Frontend: next dev sulla porta 5173",
                body: "Il server di sviluppo Next.js ascolta su tutte le interfacce e mostra un URL di rete. La pagina si apre all'indirizzo http://<your-lan-ip>:5173, ma le risorse di sviluppo richiedono allowedDevOrigins (vedi sotto).",
            },
        },
        backendEnvTitle: "Backend/.env",
        devOriginsIntro: "Next.js 16 blocca l'accesso cross-origin alle proprie risorse di sviluppo (`/_next/*`, il WebSocket di hot reload) da qualsiasi host diverso da `localhost`: rispondono con `403` e il terminale mostra l'avviso `Blocked cross-origin request to Next.js dev resource`. Se apri il server di sviluppo tramite il tuo IP LAN, aggiungi l'host a `allowedDevOrigins` in `Frontend/next.config.ts` (solo nomi host, senza schema o porta; `*` corrisponde a un solo segmento), quindi riavvia `bun run dev`. L'impostazione riguarda solo `next dev`; non influisce sull'esportazione statica.",
        nextConfigTitle: "Frontend/next.config.ts",
    },
    findIp: {
        title: "Trova l'indirizzo IP del computer",
        intro: "Il modo più semplice: avvia il frontend, perché `next dev` mostra l'URL **Network**. In alternativa, puoi cercarlo direttamente.",
        devOutputTitle: "bun run dev: output di Next.js",
        lookupTitle: "Cerca direttamente",
        calloutTitle: "L'indirizzo IP può cambiare",
        callout: "L'IP LAN assegnato tramite DHCP può cambiare quando ti riconnetti. Per un indirizzo stabile, imposta un IP statico o una prenotazione DHCP sul router, poi usa quell'indirizzo in tutti i passaggi seguenti.",
    },
    configure: {
        title: "Configura CORS per il tuo IP",
        intro: "Due impostazioni devono puntare al tuo IP LAN. Sostituisci `192.168.0.193` con il **tuo** IP trovato nel passaggio precedente.",
        frontendStep: "1 - Indirizza il frontend all'IP dell'API",
        frontendEnvTitle: "Frontend/.env",
        backendStep: "2 - Consenti l'origine del frontend nel backend",
        origins: "`CORS_ORIGINS` è un elenco di **origini del browser** consentite, separate da virgole (schema + host + porta, senza percorso). Aggiungi l'origine IP da cui apri effettivamente l'app.",
        backendEnvTitle: "Backend/.env",
        restartTitle: "Riavvia dopo aver modificato .env",
        restart: "Il backend legge `Backend/.env` all'avvio: riavvialo dopo aver apportato modifiche. I valori `NEXT_PUBLIC_*` vengono incorporati nel bundle quando si avvia `next dev` (e con `next build`), quindi dopo aver modificato `Frontend/.env` riavvia `bun run dev` oppure ricrea la build.",
    },
    resolve: {
        title: "Come viene risolta un'origine",
        intro: "`CorsMiddleware` controlla in ordine l'intestazione `Origin` di ogni richiesta:",
        decisions: ["Nessuna intestazione `Origin` (richieste same-origin, curl, da server a server) → **consentita**.", "L'origine è elencata in `CORS_ORIGINS` → **consentita**.", "L'origine corrisponde a uno schema dinamico (sotto) → **consentita**.", "Altrimenti → **bloccata** e registrata (`CORS: origin blocked — …`)."],
        patternsTitle: "Schemi dinamici",
        patterns: {
            loopback: { name: "localhost · 127.0.0.1", value: "Loopback: sempre consentito su qualsiasi porta e in ogni ambiente." },
            privateRanges: {
                name: "192.168.x.x · 10.x.x.x · 172.16–31.x.x",
                value: "Intervalli privati (RFC-1918): consentiti in sviluppo o quando CORS_ALLOW_BROAD_PATTERNS=true. Ecco perché in sviluppo il tuo IP LAN funziona automaticamente.",
            },
            intranetTlds: {
                name: "*.local · *.lan · *.corp · *.vpn · *.internal",
                value: "Domini di primo livello (TLD) intranet: stessa regola, solo in sviluppo o con attivazione esplicita.",
            },
        },
        developmentTitle: "In sviluppo, il tuo IP LAN funziona subito",
        development: "Con `NODE_ENV=development`, lo schema `192.168.x.x` consente già `http://192.168.0.193:5173` senza modificare `CORS_ORIGINS`. Per la produzione, aggiungilo comunque in modo esplicito (sezione successiva).",
    },
    allowed: {
        title: "Metodi e intestazioni consentiti",
        intro: "Valori predefiniti inclusi in `CorsMiddleware` (sovrascrivibili per istanza tramite le opzioni del costruttore):",
        rows: {
            credentials: { name: "credentials", value: "true: sono consentiti i cookie e l'intestazione Authorization (necessari per il cookie JWT HTTP-only)." },
            methods: { name: "methods", value: "GET, POST, PUT, DELETE, PATCH, OPTIONS, HEAD" },
            allowedHeaders: { name: "allowedHeaders", value: "Content-Type, Authorization, X-CSRF-Token, X-Request-ID, X-Requested-With, X-Client-Username, X-Client-Id, Accept, Accept-Encoding, Accept-Language, Cache-Control" },
            exposedHeaders: { name: "exposedHeaders", value: "X-Request-ID, X-Response-Time, X-CSRF-Token, Content-Disposition, RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset" },
            maxAge: { name: "maxAge", value: "86400 s: i browser memorizzano il risultato del preflight (OPTIONS) per 24 ore." },
            optionsSuccessStatus: { name: "optionsSuccessStatus", value: "200: le risposte preflight restituiscono 200." },
        },
    },
    production: {
        title: "Protezione per la produzione",
        intro: "In produzione, gli schemi ampi per le reti private costituiscono un rischio (**CWE-942: policy cross-domain permissiva**): un attaccante sullo stesso segmento di rete potrebbe altrimenti essere considerato attendibile. Perciò:",
        items: {
            disableBroadPatterns: {
                title: "NODE_ENV=production disattiva gli schemi ampi",
                body: "Vengono considerati solo CORS_ORIGINS (esplicito) e loopback. Ogni origine reale del frontend deve essere elencata.",
            },
            exactOrigins: {
                title: "Elenca le origini esatte",
                body: "Aggiungi ogni schema+host+porta da cui distribuisci l'interfaccia, ad esempio https://app.example.com o http://192.168.0.193:5173.",
            },
            optInPatterns: {
                title: "CORS_ALLOW_BROAD_PATTERNS=true riattiva gli schemi ampi",
                body: "Via d'uscita da attivare esplicitamente, solo per intranet attendibili: mai per distribuzioni esposte a Internet.",
            },
        },
        envTitle: "Backend/.env (produzione)",
        wildcardTitle: "Non usare mai un carattere jolly con le credenziali",
        wildcard: "Poiché `credentials: true`, l'API restituisce l'origine specifica consentita, che non deve mai essere `*`. In produzione inserisci sempre le origini esatte nell'elenco di quelle consentite.",
    },
    troubleshooting: {
        title: "Risoluzione dei problemi",
        items: {
            blockedOrigin: {
                symptom: 'Console del browser: "Origin … not allowed by CORS"',
                fix: "L'origine esatta (schema + host + porta) non è consentita. Aggiungila a CORS_ORIGINS oppure verifica di usare in sviluppo un IP di rete privata.",
            },
            failedApiCalls: {
                symptom: "L'interfaccia si carica ma tutte le chiamate API falliscono",
                fix: "NEXT_PUBLIC_API_BASE_URL in Frontend/.env punta all'host o alla porta sbagliati. Deve essere http://<your-lan-ip>:2108/api/v1/ (con la barra finale).",
            },
            otherDevice: {
                symptom: "Funziona su localhost ma non da un altro dispositivo",
                fix: "Hai aperto l'interfaccia tramite IP LAN ma CORS_ORIGINS contiene solo localhost. Aggiungi l'origine http://<your-lan-ip>:5173.",
            },
            devOriginBlocked: {
                symptom: 'Terminale: "Blocked cross-origin request to Next.js dev resource" (hot reload non disponibile tramite IP LAN)',
                fix: "L'host da cui hai aperto il server di sviluppo non è in allowedDevOrigins. Aggiungi il nome host (ad esempio 192.168.0.193, senza schema né porta) a allowedDevOrigins in Frontend/next.config.ts e riavvia bun run dev.",
            },
            envNotUpdated: {
                symptom: "Ho modificato .env ma non è cambiato nulla",
                fix: "Riavvia il backend dopo aver modificato Backend/.env. I valori NEXT_PUBLIC_* vengono incorporati all'avvio di next dev o durante la build: dopo aver modificato Frontend/.env riavvia bun run dev oppure ricrea la build.",
            },
            missingSession: {
                symptom: "Accesso riuscito ma sessione/cookie mancante",
                fix: "CORS con credenziali richiede un'origine esatta (non *). CATHERINE imposta credentials: true e restituisce l'origine corrispondente: verifica che sia inclusa nell'elenco delle origini consentite e che in produzione non venga ammessa solo tramite uno schema.",
            },
        },
    },
    next: {
        title: "Prossimi passi",
        items: {
            gettingStarted: { label: "Per iniziare", to: "/about/getting-started" as AppPath, desc: "Configurazione completa: prerequisiti, segreti e avvio dell'app." },
            databaseConnection: { label: "Connessione al database", to: "/about/database-connection" as AppPath, desc: "Registro delle connessioni, pool e ORM integrato." },
            envReference: { code: "Backend/.env.example", desc: "Sezione CORS: CORS_ORIGINS e CORS_ALLOW_BROAD_PATTERNS." },
            middlewareReference: { code: "Backend/src/middleware/security/CorsMiddleware.ts", desc: "Implementazione CORS consapevole della rete." },
        },
    },
    footer: "Template CATHERINE · CORS consapevole della rete · protezione contro CWE-942",
};

export default text;
