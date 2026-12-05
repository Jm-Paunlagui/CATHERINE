/** ⚠ Machine-drafted German — needs native speaker review before release. */
/** German copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-de.md); human native sign-off pending. */
const de = {
    tooManyRequests: {
        countdown: {
            tryAgain: "Sie können es erneut versuchen",
            tryAgainIn: "Erneuter Versuch möglich in",
            ready: "Bereit",
            tryAgainAction: "Erneut versuchen",
            pleaseWait: "Bitte warten – {time}",
        },
        waiting: {
            title: "Während Sie warten:",
            avoidRefreshing: "Aktualisieren Sie die Seite nicht – jeder Versuch verlängert die Wartezeit",
            closeDuplicateTabs: "Schließen Sie doppelt geöffnete Tabs der App",
            reportFrequency: "Wenn dies wiederholt auftritt, teilen Sie der IT mit, wie oft es vorkommt",
        },
    },
    serviceUnavailable: {
        kicker: "Der Server macht ein Nickerchen.",
        availableTitle: "Dienst verfügbar",
        availableLead: "Der Server ist wieder da. Sie müssen nichts weiter tun.",
        downLabel: "Fehler",
        availableLabel: "Status",
        checkAgain: "Erneut prüfen",
        continueLabel: "Dort fortfahren, wo Sie aufgehört haben",
        tryAnyway: "Trotzdem versuchen",
        returnsTo: "Führt Sie zurück zu {path}",
        incidentNoteTitle: "Falls dies wiederholt auftritt, notieren Sie:",
        incidentDetails: {
            time: "Den Zeitpunkt des Vorfalls",
            activity: "Was Sie gerade getan haben",
            messages: "Alle angezeigten Fehlermeldungen",
        },
        status: {
            checking: {
                cardTitle: "Server wird geprüft…",
                cardBody: "Wir fragen beim Server nach, ob er wach ist. Sie müssen die Seite nicht aktualisieren.",
                live: "Es wird geprüft, ob der Dienst wieder verfügbar ist.",
            },
            unavailable: {
                cardTitle: "Automatische Wiederholung",
                cardBody: "Wir prüfen alle paar Sekunden erneut.",
                live: "Dienst nicht verfügbar. Automatische Wiederholung.",
            },
            database: {
                cardTitle: "Die Datenbank antwortet nicht",
                cardBody: "Der Server läuft, erreicht aber seine Datenbank nicht. Wir prüfen weiter.",
                live: "Datenbank nicht verfügbar. Automatische Wiederholung.",
            },
            databaseDanger: {
                cardTitle: "Die Datenbank antwortet weiterhin nicht",
                cardBody: "Wir versuchen es weiter. Wenn dies länger als einige Minuten dauert, wenden Sie sich an die Systemadministration und nennen Sie die unten angezeigte Anfrage-ID.",
                live: "Datenbank weiterhin nicht verfügbar. Wir versuchen es erneut. Wenden Sie sich bei anhaltendem Problem an die Systemadministration.",
            },
            restarting: {
                cardTitle: "Der Server wird neu gestartet",
                cardBody: "Das dauert normalerweise weniger als eine Minute. Die Verbindung wird automatisch wiederhergestellt.",
                live: "Der Server wird neu gestartet. Automatische Wiederholung.",
            },
            danger: {
                cardTitle: "Weiterhin nicht verfügbar",
                cardBody: "Wir versuchen es weiter. Wenn dies länger als einige Minuten dauert, wenden Sie sich an die Systemadministration und nennen Sie die unten angezeigte Anfrage-ID.",
                live: "Dienst weiterhin nicht verfügbar. Wir versuchen es erneut. Wenden Sie sich bei anhaltendem Problem an die Systemadministration.",
            },
            offline: {
                cardTitle: "Sie sind offline",
                cardBody: "Sobald Ihre Verbindung wiederhergestellt ist, versuchen wir es erneut.",
                live: "Sie sind offline. Ein erneuter Versuch erfolgt, sobald die Verbindung wiederhergestellt ist.",
            },
            available: {
                cardTitle: "Wieder online um {time}",
                cardBody: "Ausfallzeit: {downFor}. Machen Sie dort weiter, wo Sie aufgehört haben.",
                live: "Dienst verfügbar. Sie können fortfahren.",
            },
        },
        cadence: {
            waiting: "Warten auf die erste Prüfung…",
            line: "Zuletzt geprüft: {time} · Versuch {attempt} · Nächste Prüfung in {seconds} s",
            checkingNow: "Prüfung läuft…",
            lineChecking: "Zuletzt geprüft: {time} · Versuch {attempt} · Prüfung läuft…",
            lessThanAMinute: "weniger als eine Minute",
            minutes: "{minutes} Min.",
        },
    },
    signatureMismatch: {
        commonCausesTitle: "Häufige Ursachen:",
        payloadModified: "Die Nutzdaten wurden nach dem Signieren verändert",
        signingKeyMismatch: "Abweichender oder rotierter Signaturschlüssel",
        expiredOrReusedToken: "Erneute Übermittlung mit einem abgelaufenen oder bereits verwendeten Token",
        bodyFieldMismatch: "Fehlende oder zusätzliche Felder im Anfragetext",
    },
} as const;

export default de;
