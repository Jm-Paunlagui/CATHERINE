/** ⚠ Machine-drafted German — needs native review before release. */
/** German copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-de.md); human native sign-off pending. */
import type { MiraOrmText } from "./en-US";
import enUS from "./en-US";

const de: MiraOrmText = {
    sections: {
        overview: "Überblick",
        why: "Warum Mira",
        capabilities: "Funktionen",
        crud: "CRUD-Grundlagen",
        query: "Abfragen und Filter",
        aggregation: "Aggregation und Joins",
        transactions: "Transaktionen",
        advanced: "Erweitert",
        schema: "Schema und DCL",
        ormVsSql: "ORM oder rohes SQL",
        bestPractices: "Bewährte Vorgehensweisen",
        debugging: "Debugging",
        testing: "Tests",
        next: "Wie geht es weiter?",
    },
    hero: {
        kicker: "Erste Schritte",
        summary: "Mira ist das integrierte **Oracle-ORM im MongoDB-Stil** von CATHERINE – der `oracle-mongo-wrapper`. Sie schreiben vertrautes JavaScript; Mira erzeugt parametrisierte Oracle-SQL-Abfragen. Dasselbe Abfragemodell reicht von einem einzeiligen `findOne` bis hin zu rekursiven CTEs und Window-Funktionen.",
        badges: {
            mongo: "MongoDB-Stil",
            bind: "Standardmäßig bind-sicher",
            cursors: "Lazy-Cursor",
            pipeline: "Aggregations-Pipeline",
            transactions: "Transaktionen",
            license: "Apache 2.0",
        },
        codeTitle: "Die Idee in vier Zeilen",
    },
    why: {
        title: "Warum ich Mira verwende",
        intro: "Ein kurzes Plädoyer von Entwickler zu Entwickler – warum dies für den Großteil der Anwendung besser ist als handgeschriebenes SQL:",
        cards: {
            injection: { title: "Standardmäßig sicher vor Injection", body: "Jeder Wert wird über parseFilter / parseUpdate als Bind-Variable verarbeitet. Sie können die Parametrisierung nicht vergessen – der Wrapper übernimmt das für Sie (CWE-89)." },
            intent: { title: "Weniger Code, klarere Absicht", body: "findOne({ USERNAME }) liest sich wie die Anforderung. Kein Zusammenbauen von Zeichenketten, keine manuelle Bind-Verwaltung und keine Ergebnis-Aufbereitung." },
            model: { title: "Ein Modell für alle Ebenen", body: "Dieselbe verkettbare API wächst von CRUD bis zu Aggregations-Pipelines, Joins, Window-Funktionen und rekursiven CTEs." },
            escape: { title: "Ein Ausweg bleibt immer", body: "Sie benötigen eine speziell optimierte Abfrage? Wechseln Sie jederzeit über dieselben Verbindungspools zu rohem SQL – Mira sperrt Sie nicht ein." },
        },
    },
    capabilities: {
        title: "Was Mira kann",
        intro: "Die Funktionen basieren auf `OracleCollection`, `OracleSchema`, `OracleDCL`, `Transaction` sowie den Pipeline-, CTE- und Unterabfrage-Buildern:",
        cards: {
            crud: { title: "CRUD", body: "insertOne / insertMany, find / findOne, updateOne / updateMany, deleteOne / deleteMany, countDocuments, distinct und Indizes." },
            operators: { title: "Abfrageoperatoren", body: "$gt $gte $lt $lte $ne $in $nin $between $like $regex $exists sowie die logischen Gruppen $and / $or / $nor / $not." },
            aggregation: { title: "Aggregation", body: "$match $group $project $addFields $sort $limit $skip $count $having $bucket $out $merge – als Pipeline verkettet." },
            joins: { title: "Joins und Mengenoperationen", body: "$lookup (left/right/inner/full/self/natural), Joins mit mehreren Bedingungen, UNION / INTERSECT / MINUS." },
            analytics: { title: "Analysen", body: "Window-Funktionen (RANK, LAG, laufende SUM…), CTEs, rekursive CTEs, CONNECT BY, PIVOT / UNPIVOT, ROLLUP / CUBE." },
            schema: { title: "Schema und Berechtigungen", body: "OracleSchema für DDL (Tabellen, Spalten, Einschränkungen, Sequenzen, Views) und OracleDCL für GRANT / REVOKE." },
            transactions: { title: "Transaktionen", body: "Transaction mit Savepoints, bulkWrite, MERGE / UPSERT – vollständig oder gar nicht, mit automatischem Commit/Rollback." },
            performance: { title: "Performance-Werkzeuge", body: "createPerformance(): explainPlan, Tabellenstatistiken und materialisierte Views; .explain() zeigt das erzeugte SQL." },
        },
        calloutTitle: "Diese Seite bietet einen Überblick, keine vollständige Referenz",
        callout: "Die vollständige Operatorreferenz finden Sie in der README von `@paunlagui/mira` (`Backend/node_modules/@paunlagui/mira/README.md`). Im Folgenden sehen Sie repräsentative, ausführbare Beispiele zu den einzelnen Bereichen.",
    },
    crud: {
        title: "CRUD-Grundlagen",
        intro: "Eine Collection verweist auf eine Tabelle; ausgeführt wird nichts, bis eine abschließende Methode aufgerufen wird.",
        codeTitle: "Erstellen · Lesen · Aktualisieren · Löschen",
        lazyTitle: "find() wird verzögert ausgeführt",
        lazyBody: "`find()` erstellt eine Abfrage – SQL wird erst bei einer abschließenden Methode ausgeführt: `.toArray()`, `.next()`, `.count()`, `.forEach()` oder `.explain()`. Verketten Sie keine Aufrufe nach einer solchen Methode.",
    },
    query: {
        title: "Abfragen und Filter",
        codeTitle: "Operatoren und Verkettung",
        terminalTitle: "Abschließende Methoden",
        methods: {
            toArray: "Alle passenden Zeilen als Array.",
            next: "Erste Zeile / ob eine Zeile vorhanden ist.",
            count: "Anzahl der passenden Zeilen.",
            forEach: "Zeilen einzeln streamen – O(1) Speicherbedarf auch bei sehr großen Ergebnismengen.",
            explain: "Gibt die erzeugte SQL-Zeichenfolge zurück, ohne sie auszuführen (Debugging).",
        },
    },
    aggregation: {
        title: "Aggregation und Joins",
        intro: "Eine Aggregation ist ein geordnetes Stufen-Array – die Daten fließen wie auf einem Förderband hindurch.",
        topSalesTitle: "Die fünf umsatzstärksten Regionen mit abgeschlossenen Verkäufen",
        lookupTitle: "$lookup – Join (und ORA-00918 vermeiden)",
        errorTitle: "ORA-00918: Spalte nicht eindeutig definiert",
        errorBody: "Wenn die verbundene Tabelle denselben Spaltennamen wie die linke Tabelle enthält, ergänzen Sie `select: [...]` in `$lookup`, damit das Ergebnis keine doppelten Spalten enthält.",
    },
    transactions: {
        title: "Transaktionen",
        intro: "Alle Arbeitsschritte teilen sich eine Verbindung. Ein return löst den Commit aus, ein throw das Rollback – optionale Savepoints ermöglichen ein teilweises Rollback.",
        codeTitle: "Atomarer Schreibvorgang in mehreren Schritten",
    },
    advanced: {
        title: "Erweitert",
        intro: "Mit demselben Modell nutzen Sie die analytischen Möglichkeiten von Oracle.",
        tabs: {
            window: "Window-Funktionen",
            rcte: "Rekursive CTE",
            pivot: "PIVOT",
            sets: "Mengenoperationen",
        },
        codeTitles: {
            window: "Rang innerhalb einer Partition, laufende Summe",
            rcte: "Organigramm (Baum durchlaufen)",
            pivot: "Zeilen → Spalten",
            sets: "UNION / INTERSECT / MINUS",
        },
    },
    schema: {
        title: "Schema und Berechtigungen",
        codeTitle: "DDL mit OracleSchema, DCL mit OracleDCL",
    },
    comparison: {
        title: "ORM oder rohes SQL",
        intro: "Beides ist in CATHERINE gleichwertig und nutzt dieselben Pools. Ein ehrlicher Vergleich:",
        groups: {
            miraPro: {
                title: "Mira ORM – Vorteile",
                points: {
                    bind: "Automatische Bind-Variablen – ohne zusätzlichen Aufwand vor Injection geschützt",
                    boilerplate: "Deutlich weniger Boilerplate für CRUD und Aggregation",
                    composable: "Lesbarer, kombinierbarer und verzögert aufgebauter Abfragecode",
                    model: "Ein Denkmodell von einfachen bis zu analytischen Abfragen",
                    features: "Integrierte Transaktionen, Joins, Paginierung und MERGE",
                },
            },
            miraCon: {
                title: "Mira ORM – Nachteile",
                points: {
                    vocabulary: "Ein neues Operatorvokabular muss gelernt werden",
                    vendorSql: "Ungewöhnliches oder herstellerspezifisches SQL lässt sich mitunter schwer ausdrücken",
                    tuning: "Für die Optimierung müssen Sie das erzeugte SQL trotzdem verstehen",
                    layer: "Eine zusätzliche Schicht zwischen Ihnen und der Datenbank",
                },
            },
            sqlPro: {
                title: "Rohes SQL – Vorteile",
                points: {
                    control: "Volle Kontrolle – exaktes SQL und alle Oracle-Funktionen",
                    performance: "Ideal für manuell optimierte, performancekritische Abfragen",
                    familiar: "Nichts Neues zu lernen, wenn Sie SQL bereits beherrschen",
                    client: "Abfragen lassen sich einfach aus einem SQL-Client übernehmen und anpassen",
                },
            },
            sqlCon: {
                title: "Rohes SQL – Nachteile",
                points: {
                    bind: "Sie müssen jeden Wert selbst binden – bei Nachlässigkeit besteht Injection-Risiko",
                    boilerplate: "Wiederkehrender Boilerplate-Code für alltägliche CRUD-Aufgaben",
                    plumbing: "Zeichenketten und Ergebnisstrukturen müssen manuell verarbeitet werden",
                    consistency: "Ein einheitlicher Stil im Team kann leicht verloren gehen",
                },
            },
        },
        ruleTitle: "Meine Faustregel",
        rule: "Verwenden Sie **Mira** für etwa 90 % der Anwendung – CRUD, Filter, Paginierung, Aggregation und Transaktionen. Greifen Sie nur für wenige, tatsächlich durch Profiling erforderliche, speziell optimierte oder herstellerspezifische Abfragen auf **rohes SQL** zurück. Beide binden ihre Werte; fügen Sie niemals Benutzereingaben in Zeichenketten ein (CWE-89).",
    },
    bestPractices: {
        title: "Bewährte Vorgehensweisen",
        items: {
            bind: { title: "Mira binden lassen – niemals interpolieren", body: "Werte werden über parseFilter / parseUpdate als Bind-Variablen verarbeitet. Die einzige dokumentierte Ausnahme für rohes SQL ist PIVOT IN, das Anführungszeichen bereinigt – verwenden Sie dort niemals Benutzereingaben." },
            lookup: { title: "select bei gleichnamigen Spalten in $lookup ergänzen", body: "Wenn die verbundene Tabelle denselben Spaltennamen enthält, listen Sie die Spalten der rechten Tabelle auf, um ORA-00918 zu vermeiden." },
            lazy: { title: "Verzögerte Ausführung beachten", body: "Erstellen Sie die Abfrage mit find() und rufen Sie dann genau eine abschließende Methode auf. Verketten Sie nichts nach .toArray() / .next()." },
            project: { title: "Nur benötigte Spalten auswählen", body: "Verwenden Sie .project({...}) / $project, um nur benötigte Spalten abzurufen – kleinere Ergebnismengen und schnellere Abfragen." },
            batch: { title: "N+1-Abfragen durch Bündelung vermeiden", body: "Verwenden Sie $in, insertMany oder bulkUpdateByKeys statt einzelner Aufrufe in einer Schleife." },
            transaction: { title: "Mehrstufige Schreibvorgänge in eine Transaction einschließen", body: "Atomarität mit Savepoints für teilweises Rollback – besonders bei Vorgängen mit Geldbezug." },
        },
    },
    debugging: {
        title: "Debugging",
        intro: "Sehen Sie genau, was Mira erzeugt – ohne zu raten.",
        codeTitle: "SQL und Ausführungsplan prüfen",
        errors: {
            ora00918: "Mehrdeutige Spalte aus einem $lookup – ergänzen Sie select: [...] im Join.",
            ora00001: "Eindeutigkeitseinschränkung verletzt – verwenden Sie bei insertMany { batchErrors: true }, um die fehlerhafte Zeile zu isolieren.",
            ora01789: "Spaltenabweichung in der rekursiven CTE – withRecursiveCTE leitet Spaltenlisten automatisch ab; prüfen Sie die Form von Anchor und rekursivem Teil.",
        },
    },
    testing: {
        title: "Tests",
        intro: "Die Backend-Testsuite verwendet **Vitest + Supertest** mit Vitest-Globals (siehe `Backend/test/server/`). Für Code mit Mira gibt es zwei typische Muster (die folgenden Dateinamen sind Beispiele):",
        tabs: {
            unit: "Unit-Test (Collection simulieren)",
            integration: "Integrationstest (Hilfstabelle)",
        },
        unitIntro: "Testen Sie die Service-Logik ohne Datenbank, indem Sie die Collection mit `vi.fn()` simulieren.",
        integrationIntro: "Führen Sie den Test mit einer echten Tabelle innerhalb einer Transaction aus und committen Sie niemals – so werden Testdaten automatisch verworfen.",
        unitCodeTitle: "test/server/unit/services/userService.test.ts",
        integrationCodeTitle: "test/server/integration/users.test.ts",
        calloutTitle: "SQL prüfen, nicht nur das Ergebnis",
        callout: "Bei Code mit vielen Buildern kann ein Unit-Test mit `.explain()` die Form des erzeugten SQL prüfen (z. B. ob ein Prädikat zu einer Bind-Variablen wurde), ohne auf die Datenbank zuzugreifen.",
    },
    next: {
        title: "Wie geht es weiter?",
        items: {
            database: { label: "Datenbankverbindung", desc: "Pools, Verbindungsregister und ORM im Vergleich zu reinem SQL." },
            gettingStarted: { label: "Erste Schritte", desc: "Voraussetzungen, Geheimnisse und Anwendungsstart." },
            readme: { desc: "Die vollständige Operatorreferenz mit allen Stufen, Buildern und Hilfsfunktionen." },
            tests: { desc: "Die Vitest- und Supertest-Suite als Vorlage für Ihre Tests." },
        },
    },
    footer: enUS.footer,
};

export default de;
