/** ⚠ Machine-drafted German — needs native review before release. */
import enUS, { type DatabaseConnectionText } from "./en-US";

const de: DatabaseConnectionText = {
    ...enUS,
    sections: {
        overview: "Überblick",
        envSetup: ".env einrichten",
        databaseJs: "In database.js registrieren",
        adapter: "Der Oracle-Adapter",
        querying: "Zwei Arten von Abfragen",
        transactions: "Transaktionen",
        ormOptional: "Ist das ORM erforderlich?",
        roadmap: "Weitere Datenbank-Engines",
        next: "Wie geht es weiter?",
    },
    hero: {
        ...enUS.hero,
        kicker: "Datenbankverbindung",
        titleLead: "Verbinden Sie",
        titleSuffix: "mit Ihrer Datenbank",
        summary:
            "Das Backend verfügt über eine kleine, austauschbare Datenschicht: eine **Verbindungsregistrierung**, einen verzögert initialisierten **Pool-Adapter** und ein optionales **MongoDB-ähnliches ORM** (den Oracle-Mongo-Wrapper). Die Vorlage enthält **eine** Verbindung — Sie können jedoch beliebig viele registrieren.",
        badges: ["OracleDB", "node-oracledb (Thick)", "Verbindungspooling", "Sichere Bind-Variablen", "Optionales ORM"],
    },
    pieces: {
        env: { file: ".env", desc: "Engine (DB_TYPE), Zugangsdaten pro Verbindung und Pool-Größe. Wird bei DEMO_MODE=true vollständig übersprungen." },
        registry: { file: "src/config/database.js", desc: "Verbindungsregistrierung. Ordnet einen Namen (z. B. appDb) { user, password, connectString } über buildSimpleConnectString / buildTNSConnectString zu." },
        oracleAdapter: { file: "src/config/adapters/oracle.js", desc: "Verzögert initialisierte Verbindungspools, Wiederholungen mit Backoff, Hintergrund-Überwachung und die Hilfsfunktionen withConnection / withTransaction." },
        adapterFactory: { file: "src/config/index.js", desc: "Adapter-Factory. Wählt anhand von DB_TYPE den Adapter aus und exportiert ihn zusammen mit database.js als einheitlichen Import." },
    },
    envSetup: {
        title: ".env einrichten",
        introBeforeEnv:
            "Die Beispieldatei enthält eine **einzelne** Verbindung namens `appDb` (das eigenständige Vorlagenschema). Jede Verbindung benötigt eigene Zugangsdaten in ",
        introAfterEnv: " und anschließend einen Eintrag in `database.js`. Sie können beliebig viele hinzufügen.",
        backendEnv: "Backend/.env",
        codeTitle: "Backend/.env",
        demoTitle: "Der Demo-Modus überspringt die Datenbank",
        demo: "Mit `DEMO_MODE=true` wird kein Oracle-Pool geöffnet — Authentifizierung, Audit-Protokolle, Admin-Verwaltung und Änderungsprotokoll werden aus In-Memory-Fixtures bereitgestellt. Der folgende Datenbankabschnitt gilt nur beim Betrieb mit einem echten Schema.",
    },
    registry: {
        ...enUS.registry,
        title: "Verbindungen in database.js registrieren",
        intro:
            "Verbindungen werden **manuell** in `src/config/database.js` registriert. Passwörter werden niemals fest codiert — verwendet werden nur `process.env`-Referenzen. Zwei integrierte Hilfsfunktionen erstellen die Verbindungszeichenfolge:",
        simpleValue: 'Gibt "host:port/service" zurück — Oracle EZConnect. Die einfachste Variante; geeignet für lokale Entwicklung und Datenbanken mit einer Instanz.',
        tnsValue:
            "Gibt eine vollständige Zeichenfolge (DESCRIPTION=(ADDRESS=…)…) mit LOAD_BALANCE und FAILOVER_MODE (SELECT/BASIC) zurück. Für RAC- und Hochverfügbarkeitsziele. Dies verwendet appDb.",
        shippedTitle: "Der mitgelieferte appDb-Eintrag",
        secondTitle: "Eine zweite Verbindung hinzufügen",
        secondIntro: "Fügen Sie die Umgebungsvariablen (oben) und anschließend einen weiteren Eintrag hinzu. Sonst ändert sich nichts — Pools werden bei der ersten Verwendung erstellt.",
        useConnection: "Verwenden Sie sie überall mit `withConnection(\"reportingDb\", …)` oder `createDb(\"reportingDb\")`.",
        oracleTitle: "Vorerst nur Oracle",
        oracleBefore: "Beide Hilfsfunktionen und die Registrierung sind derzeit auf **Oracle** ausgerichtet (`DB_TYPE=oracle` ist der einzige in `config/index.js` eingebundene Adapter). Ein **MySQL-Adapter ist für ein zukünftiges Update geplant** — siehe ",
        oracleLink: "Weitere Datenbank-Engines",
        oracleAfter: ".",
    },
    adapter: {
        ...enUS.adapter,
        title: "Aufgaben des Oracle-Adapters",
        intro:
            "Zum Hinzufügen einer Verbindung müssen Sie `src/config/adapters/oracle.js` nicht bearbeiten — der Adapter liest die Registrierung und übernimmt alles automatisch:",
        items: {
            lazyPools: { name: "Verzögerte Pools", value: "Ein Pool wird bei der ersten Verwendung eines Verbindungsnamens erstellt und danach wiederverwendet." },
            thickThinMode: { name: "Thick- / Thin-Modus", value: "Wenn ORACLE_INSTANT_CLIENT auf einen gültigen Client (oci.dll, oraociei23.dll) verweist, wird der Thick-Modus ausgeführt (unterstützt alle Passwort-Verifier). Andernfalls gilt der Thin-Modus." },
            retryBackoff: { name: "Wiederholungen mit Backoff", value: "Die Pool-Erstellung wird bis zu dreimal mit exponentiellem Backoff wiederholt — min(1000 · 2ⁿ, 10000) ms." },
            healthMonitoring: { name: "Zustandsüberwachung", value: "Ein Hintergrundprozess prüft jeden Pool alle 30 Sekunden und markiert ihn nach drei aufeinanderfolgenden Fehlern als fehlerhaft (und protokolliert die Wiederherstellung). Die aktuelle Pool-Auslastung wird im Observability-Dashboard angezeigt." },
            releaseTimeouts: { name: "Automatische Freigabe und Timeouts", value: "Verbindungen werden nach jedem Vorgang freigegeben; langsame Vorgänge (>5s) werden protokolliert; der Verbindungsaufbau läuft nach 15s ab." },
            gracefulShutdown: { name: "Geordnetes Herunterfahren", value: "closeAll() leert beim Beenden des Prozesses alle Pools." },
        },
        publicApiTitle: "Öffentliche API",
        apiRows: {
            withConnection: { name: "withConnection(name, cb)", value: "Verbindung beziehen → async (conn) => result ausführen → Verbindung freigeben." },
            withTransaction: { name: "withTransaction(name, cb)", value: "Wie withConnection, umschlossen von BEGIN / COMMIT / ROLLBACK." },
            withBatchConnection: { name: "withBatchConnection(name, ops[])", value: "Führt ein Array von Vorgängen auf einer gemeinsamen Verbindung aus; gibt je Vorgang { success, result/error, index } zurück." },
            getPoolStats: { name: "getPoolStats()", value: "Überwachungs-Snapshot — offene/verwendete Verbindungen, Warteschlangenlänge, Auslastung und Empfehlung." },
            poolHealth: { name: "isPoolHealthy(name) / getHealthMetrics()", value: "Zustandsprüfung für die /health-Route und das Observability-Dashboard." },
            executeOptions: { name: "oracledb · OUT_FORMAT_OBJECT · EXECUTE_OPTIONS", value: "Der rohe Treiber und die Ausführungs-Voreinstellungen für reine SQL-Abfragen (siehe unten)." },
        },
        poolTitle: "Pool-Standardwerte",
        poolIntro: "Gelten für jeden Pool, sofern sie nicht pro Verbindung in `database.js` überschrieben werden (appDb setzt poolMin/poolMax auf 2 / 10).",
        poolRows: {
            poolSizing: { name: "poolMin / poolMax / poolIncrement", value: "10 / 50 / 5" },
            poolPing: { name: "poolTimeout / poolPingInterval", value: "30s / 30s" },
            connectionTimeouts: { name: "connectTimeout / queueTimeout", value: "15s / 15s" },
            callTimeout: { name: "callTimeout", value: "60s (maximale Wartezeit für eine einzelne Abfrage)" },
            statementCache: { name: "stmtCacheSize", value: "50 zwischengespeicherte Anweisungen pro Verbindung" },
        },
    },
    querying: {
        ...enUS.querying,
        title: "Zwei Arten von Abfragen",
        intro:
            "CATHERINE enthält ein integriertes ORM — den **Oracle-Mongo-Wrapper** — mit dem Sie JavaScript im MongoDB-Stil schreiben und bind-sicheres Oracle-SQL erhalten. Es ist **optional**: Sie können jederzeit über dieselben Verbindungspools reines SQL ausführen. Beide Wege verwenden Bind-Variablen.",
        ormTab: "Mit Oracle-Mongo-Wrapper",
        ormIntro:
            "`createDb(name)` bindet an einen registrierten Pool; `OracleCollection` bietet CRUD im MongoDB-Stil, das in SQL mit Bind-Variablen übersetzt wird.",
        sqlTab: "Reines SQL (ohne ORM)",
        sqlIntro:
            "Importieren Sie die Konfiguration und führen Sie SQL über `withConnection` aus. Übergeben Sie Werte als **Bind-Variablen** — Eingaben niemals durch Zeichenkettenverkettung einfügen.",
        bindTitle: "Immer binden, niemals verketten (CWE-89)",
        bindText:
            "Beide Varianten parametrisieren Werte. Erstellen Sie SQL niemals durch Zeichenkettenverkettung mit Benutzereingaben — der Wrapper übernimmt dies; bei reinem SQL müssen Sie wie gezeigt ein Bind-Objekt übergeben.",
    },
    transactions: {
        ...enUS.transactions,
        title: "Transaktionen",
        intro: "Arbeit wird vollständig übernommen oder vollständig zurückgerollt:",
        wrapperTab: "Mit dem Wrapper",
        sqlTab: "Reines SQL",
        autoCommitTitle: "In withTransaction autoCommit: false setzen",
        autoCommitBefore:
            "`EXECUTE_OPTIONS` enthält `autoCommit: true` — für einzelne Anweisungen geeignet, würde aber jeden Schritt einer Transaktion bestätigen. Innerhalb von ",
        autoCommitMiddle: " übergeben Sie ",
        autoCommitAfter: ", damit der Wrapper Commit und Rollback steuert.",
    },
    orm: {
        ...enUS.orm,
        title: "Ist das ORM erforderlich?",
        introBefore: "Nein. Der Oracle-Mongo-Wrapper ist eine Komfortschicht über die ",
        same: "gleichen",
        introAfter:
            " Verbindungspools — `createDb(name)` und `withConnection(name, …)` verwenden dieselbe Registrierung. Kombinieren Sie beide Ansätze:",
        wrapperTitle: "Verwenden Sie den Wrapper",
        wrapperDesc: "Alltägliches CRUD, Filterung, Seitennummerierung, Aggregations-Pipelines, Joins und Transaktionen — mit automatischer Bind-Sicherheit und weniger Boilerplate.",
        sqlTitle: "Verwenden Sie reines SQL",
        sqlDesc: "Optimierte Abfragen, herstellerspezifische Syntax oder alles, was der Wrapper nicht ausdrücken kann — direkt über withConnection, weiterhin gepoolt und bind-sicher.",
    },
    roadmap: {
        ...enUS.roadmap,
        title: "Weitere Datenbank-Engines",
        intro:
            "Die Datenschicht ist bewusst engine-unabhängig — `config/index.js` wählt anhand von `DB_TYPE` einen Adapter aus. Derzeit ist nur der **Oracle**-Adapter eingebunden; ein **MySQL-Adapter ist für ein zukünftiges Update geplant**.",
        nextIntro:
            "Sobald der MySQL-Adapter verfügbar ist: Erstellen Sie `src/config/adapters/mysql.js` mit derselben API (`withConnection`, `withTransaction`, …), fügen Sie `case \"mysql\"` hinzu und setzen Sie `DB_TYPE=mysql`. Änderungen am Feature-Code sind nicht nötig.",
    },
    next: {
        ...enUS.next,
        title: "Wie geht es weiter?",
        items: {
            corsSetup: { label: "CORS-Einrichtung", to: "/about/cors-setup", desc: "Zugriff über die LAN-IP und die CORS_ORIGINS-Zulassungsliste." },
            gettingStarted: { label: "Erste Schritte", to: "/about/getting-started", desc: "Voraussetzungen, Geheimnisse und Start der Anwendung." },
            wrapperReadme: { code: "Backend/src/utils/oracle-mongo-wrapper/README.md", desc: "Die vollständige Oracle-API im MongoDB-Stil — Operatoren, Pipelines, Joins und CTEs." },
            databaseRegistry: { code: "Backend/src/config/database.js", desc: "Die Verbindungsregistrierung, in der Sie Verbindungen hinzufügen." },
            envExample: { code: "Backend/.env.example", desc: "Alle dokumentierten Umgebungsvariablen mit sicheren Standardwerten." },
            backendGuide: { code: "Backend/CLAUDE.md", desc: "Backend-Architektur, Dual-Pool-Muster und Konventionen." },
        },
    },
    footer: "CATHERINE Template · Oracle-Mongo-Wrapper © 2026 John Moises Paunlagui (Apache 2.0)",
};

export default de;
