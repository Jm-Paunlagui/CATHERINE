/** ⚠ Machine-drafted German — needs native review before release. */
import type { MoneyText } from "./en-US";

const de: MoneyText = {
    sections: {
        overview: "Überblick",
        whyNotNumber: "Warum keine Number?",
        currencyModel: "Das Währungsmodell",
        moneyTable: "Eine Geldtabelle definieren",
        signing: "Eine Geldzeile signieren",
        idempotency: "Idempotente Geldrouten",
        streaming: "Einen Kontostand streamen",
        export: "Geldbeträge exportieren",
        accounting: "Buchungsregeln",
        next: "Wie geht es weiter?",
    },
    hero: {
        kicker: "Referenz",
        titleSuffix: " und Währung",
        summary:
            "CATHERINE bietet eine Geld-**Funktion**, keine Geldfunktionalität als fertiges Produkt. Enthalten sind exakte Dezimalarithmetik, ein Währungsregister, geldbewusste Zeilensignaturen, idempotente Routen, Live-Streaming und geldsicherer Export — aber keine Wallet und keine Finanzgruppe. Diese Seite zeigt, wie Sie von Anfang an korrekt eine eigene Gelddomäne darauf aufbauen.",
        badges: {
            decimals: "Exakte Dezimalwerte (BigInt)",
            iso: "ISO 4217",
            column: "Keine Währungsspalte",
            ledgers: "Nur-Ergänzen-Ledger",
            idempotent: "Idempotent",
            license: "Apache 2.0",
        },
        calloutTitle: "Dies sind Buchungsregeln, keine Stilfragen",
        callout:
            "Jede Regel auf dieser Seite hat bei einem Verstoß **Prüfungsfolgen**. Ein Rundungsfehler ist keine Formatierungsfrage — er verletzt die Buchungsidentität. Lesen Sie diese Seite, bevor Sie eine Geldspalte hinzufügen.",
    },
    why: {
        title: "Warum keine `Number`?",
        intro:
            "Eine JavaScript-`Number` ist eine IEEE-754-Gleitkommazahl mit doppelter Genauigkeit. Für Geld versagt sie aus zwei Gründen, die sich mit echten Werten zeigen:",
        cards: {
            fractions: {
                title: "Brüche sind nicht exakt darstellbar",
                body:
                    "0.1 + 0.2 === 0.30000000000000004. Bei einer Summe über viele Werte weicht das Ergebnis ab. Money.from(\"0.1\").add(Money.from(\"0.2\")).toStorage() === \"0.3000\" — exakt.",
            },
            scale: {
                title: "Skalenüberlauf bleibt unbemerkt",
                body:
                    "Als skalierte Ganzzahl überschreitet ein Betrag über 9.0e11 bei Skala 4 MAX_SAFE_INTEGER und wird ohne Fehler gerundet. Ein BigInt-Koeffizient hat keine Obergrenze — der Wert bleibt erhalten.",
            },
        },
        codeTitle: "Money — ein BigInt-Koeffizient und eine Ganzzahlskala",
        precisionTitle: "Es wird nicht gerundet — zu hohe Präzision wird abgewiesen",
        precisionBody:
            "`toStorage()` wirft **400**, wenn ein Wert mehr als vier von null verschiedene Dezimalstellen hat, statt ihn still in `NUMBER(19,4)` abzuschneiden. Stilles Abschneiden kostet einen Cent; ein Fehler wird am Aufrufort entdeckt.",
    },
    currency: {
        title: "Das Währungsmodell",
        intro:
            "Die Basiswährung ist eine **Systemvorgabe** in der Konfiguration (`MONEY_BASE_CURRENCY`) — niemals eine Spalte in einer Transaktionszeile. Gespeichert wird ausschließlich der dreistellige ISO-4217-Code; Symbole sind Darstellung und werden aus dem Register aufgelöst.",
        codeTitle: "Das Register — Code, Anzeigeskala, Symbol, Gebietsschema",
        definitions: {
            storageScale: {
                name: "Speicherskala",
                value:
                    "Für jede Währung immer 4 (NUMBER(19,4)) — so lassen sich zwei Geldspalten ohne Kenntnis einer währungsspezifischen Skala summieren.",
            },
            displayScale: {
                name: "Anzeigeskala",
                value:
                    "Je Währung 0–3. Nur Darstellung — formatiert, rundet aber niemals den gespeicherten Wert.",
            },
            persisted: {
                name: "Gespeichert",
                value:
                    "Nur der dreistellige Code und nur dort, wo er tatsächlich benötigt wird (z. B. in einem Kurssatz). Niemals ein Symbol.",
            },
        },
        invariantTitle: "Diese Invariante darf nicht verletzt werden",
        invariant:
            "Ein Betrag in Fremdwährung gelangt niemals unverändert in eine Geldspalte. Die Umrechnung erfolgt an der **Lesekante** mit dem am Datum der Zeile gültigen Kurs — ein neuerer Kurs ändert daher keinen historischen Betrag.",
    },
    table: {
        title: "Eine Geldtabelle definieren",
        intro:
            "Zwei Spaltenklassen, niemals eine. Ein gebuchter Betrag und ein Wechselkurs sind unterschiedliche Werttypen mit unterschiedlichen Skalen — vermischen Sie sie nicht.",
        ddlTitle: "Spaltenvertrag (Referenz-DDL — die Vorlage enthält keines)",
        bindTitle: "Den fest skalierten STRING binden — niemals eine Gleitkommazahl",
        calloutTitle: "Das vollständige Referenz-DDL steht in der Schema-README",
        callout:
            "`Backend/sql/README.md` enthält kommentiertes DDL für `T_FX_RATE_DEV`, die Basiswährungsepochen und ein Single-Entry-Ledger — kopieren Sie es erst, wenn Sie eine Gelddomäne erstellen.",
    },
    signing: {
        title: "Eine Geldzeile signieren",
        intro:
            "Ein HMAC ist nur gültig, wenn Signierer und Prüfer ein **byte-identisches** Feldobjekt erstellen. Geldwerte müssen zuerst kanonisiert werden, sonst ergeben vier Schreibweisen desselben Betrags vier Prüfsummen.",
        spellingsTitle: "Vier Schreibweisen, vier Prüfsummen — das gilt es zu vermeiden",
        projectionTitle: "Eine kanonisierte Projektion für Signierer und Prüfer",
        calloutTitle: "Ein Builder, niemals vier",
        callout:
            "In einem früheren Projekt entstanden vier Kopien der Projektion — zwei verwendeten `parseFloat`, zwei `Number()` — und eine korrigierte Zeile wurde dauerhaft als manipuliert gelesen. Es darf genau eine Projektionsfunktion geben. Zeilen-Hashes bieten zusätzliche Absicherung; **Nur-Anfügen** ist die primäre Kontrolle.",
    },
    idempotency: {
        title: "Eine Geldroute idempotent machen",
        intro:
            "Eine doppelte geldbewegende Anfrage lässt sich nachträglich nicht rückgängig machen. Der Client sendet einen `Idempotency-Key`; bei einer Wiederholung wird das gespeicherte Ergebnis zurückgegeben, statt doppelt zu buchen.",
        codeTitle: "Nach RateLimiter und vor dem Handler einbinden",
        definitions: {
            methods: {
                name: "Geschützte Methoden",
                value: "POST, PUT, PATCH. GET/DELETE werden unverändert durchgereicht.",
            },
            bodyHash: {
                name: "Body-Hash",
                value:
                    "SHA-256 eines stabilen JSON mit sortierten Schlüsseln — ein umsortierter Body ist dieselbe Anfrage, kein Konflikt.",
            },
            caller: {
                name: "Aufruferbereich",
                value:
                    "Benutzer-ID → IP → 'anonymous'. Der Schlüssel eines Aufrufers kann niemals die Antwort eines anderen wiedergeben (CWE-639).",
            },
            storage: {
                name: "Speicher",
                value:
                    "Ein dedizierter Cache-Registry-Speicher mit eigener TTL. Gespeichert werden nur 2xx-Ergebnisse.",
            },
        },
    },
    streaming: {
        title: "Einen Kontostand streamen",
        intro:
            "`ScopedSsePoller` teilt eine Abfrage zwischen allen Clients eines Bereichs; `useLiveStream` verwaltet den Verbindungslebenszyklus auf dem Client.",
        codeTitle: "Server + Client",
        calloutTitle: "Die entscheidende Reihenfolgeregel",
        callout:
            "Leeren Sie den Cache **vor** dem Senden des `update`-Ereignisses. Ein Client, der daraufhin erneut abfragt, darf niemals veraltete Zeilen erhalten, deren Änderung gerade gemeldet wurde.",
    },
    export: {
        title: "Geldbeträge exportieren",
        intro:
            "Ein exportierter Betrag ohne angegebene Umrechnungsgrundlage ist nicht prüfbar. Jede Arbeitsmappe enthält Währung und Grundlage; jede Geldzelle nutzt das aus dem Register abgeleitete Format.",
        codeTitle: "Registerbasiertes Format und erforderlicher Grundlagenkopf",
        calloutTitle: "Zwei unbemerkte Fehler werden damit vermieden",
        callout:
            "Ein fest codiertes `\"#,##0.00\"` schneidet eine Währung mit drei Dezimalstellen ab; `moneyFmtFor` liest die Anzeigeskala aus dem Register. `toExcelDate` verschiebt außerdem um den Zeitzonenversatz des Werts und behebt so die UTC-/Lokalzeitabweichung, durch die `06:01 AM` als `10:01 PM` des Vortags gespeichert wurde.",
    },
    accounting: {
        title: "Buchungsregeln",
        intro:
            "Die Darstellung legt fest, wie Geld gespeichert wird; diese Regeln bestimmen, wie es verwendet werden darf. Jede hat Prüfungsfolgen.",
        cards: {
            postedDerived: {
                title: "Gebucht oder abgeleitet",
                body:
                    "allocate() wird gebucht — die Teile ergeben exakt die Summe, mit größtem Rest und deterministischem Gleichstand anhand einer stabilen ID. divide() wird abgeleitet — Präzision ist erforderlich, der Rest wird als Beleg zurückgegeben.",
            },
            allocation: {
                title: "allocate() geht immer auf",
                body:
                    "Teilen Sie ₱100 auf drei Teile und erhalten Sie 33.3334 / 33.3333 / 33.3333 — niemals 33/33/33 und niemals eine Ablehnung. Ein Rundungsdifferenzkonto ist für eine Aufteilung das falsche Mittel.",
            },
            ledger: {
                title: "Ledger sind unveränderlich",
                body:
                    "Eine gebuchte Zeile wird niemals aktualisiert. Korrigieren Sie sie mit einer Umkehrbuchung (gleicher Betrag mit umgekehrtem Vorzeichen) und der richtigen Buchung; beide bleiben sichtbar. Zeilen-Hashes sind zusätzliche Absicherung.",
            },
            entry: {
                title: "Single-Entry hat eine klare Grenze",
                body:
                    "Das Demo-Ledger speichert DIRECTION + AMOUNT: einen korrekten Kontostand, aber keine Summen- und Saldenliste und keine Erkennung fehlender Gegenbuchungen. Double-Entry ergänzt paarweise Buchungen mit Summe null.",
            },
            rates: {
                title: "Auch Kurse werden nur ergänzt",
                body:
                    "Ein Kurs wird niemals bearbeitet; eine Korrektur schließt den Zeitraum und eröffnet einen neuen. Die Umrechnung eines historischen Datensatzes ergibt dauerhaft denselben Betrag (Regel 4).",
            },
            base: {
                title: "Die Basiswährung ist eine Epoche",
                body:
                    "Nach IAS 21 gilt ein Wechsel der Basiswährung nur für die Zukunft — vergangene Werte werden nicht neu berechnet. Die Basis ist zeitabhängig; eine Zeile verwendet die bei ihrem CREATED_AT gültige Basis. bootGuard verhindert Änderungen an Ort und Stelle.",
            },
            duties: {
                title: "Funktionstrennung",
                body:
                    "Eine Route für Geldbewegungen unterstützt Maker/Checker über requireAccess(predicate): Die initiierende Person darf nicht zugleich prüfen.",
            },
            close: {
                title: "Periodenabschluss und Stichtag",
                body:
                    "Nach Abschluss einer Periode darf darin nichts mehr gebucht werden. Nachträgliche Buchungen in geschlossene Perioden sind ein häufiger Geldfehler und bleiben bis zum Abgleich unsichtbar.",
            },
            retention: {
                title: "Aufbewahrung",
                body:
                    "Geldunterlagen: BIR RR 17-2013 = 10 Jahre, SOX = 7 Jahre. Legen Sie die Aufbewahrung bewusst fest und übernehmen Sie keinen Standardwert.",
            },
        },
        calloutTitle: "Exakte Arithmetik kostet praktisch nichts",
        callout:
            "BigInt ist nativ, benötigt keine Abhängigkeit und der Geldpfad ist nicht zeitkritisch — es gibt keinen Zielkonflikt. Kosten verursacht nur die Entscheidung zum `fetchTypeHandler` des Treibers: Die Auswahl anhand von `scale > 0` hält die Auswirkungen auf null, bis eine Geldspalte existiert.",
    },
    next: {
        title: "Wie geht es weiter?",
        items: {
            mira: {
                label: "Mira ORM",
                desc: "Die Abfrageschicht — Transaktionen, bind-sichere Schreibvorgänge und $lookup-Joins für eine Gelddomäne.",
            },
            database: {
                label: "Datenbankverbindung",
                desc: "Pools und Verbindungsregister für den Geldpfad.",
            },
            backend: {
                code: "Backend/CLAUDE.md → Money",
                desc: "Der verbindliche Backend-Vertrag: Werttyp, Spaltenklassen, Transaktionsdisziplin und Buchungsregeln.",
            },
            schema: {
                code: "Backend/sql/README.md",
                desc: "Kommentiertes Referenz-DDL für Kurstabelle, Basiswährungsepochen und ein Single-Entry-Ledger.",
            },
        },
    },
    footer:
        "Geldfunktion · exakte Dezimalwerte, ISO 4217 © 2026 John Moises Paunlagui (Apache 2.0)",
};

export default de;
