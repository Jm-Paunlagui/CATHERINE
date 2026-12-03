/** ⚠ Machine-drafted German — needs native speaker review before release. */
const de = {
    tooManyRequests: {
        countdown: {
            tryAgain: "Sie können es erneut versuchen",
            tryAgainIn: "Sie können es erneut versuchen in",
            ready: "Bereit",
            tryAgainAction: "Erneut versuchen",
            pleaseWait: "Bitte warten — {time}",
        },
        waiting: {
            title: "Während Sie warten:",
            avoidRefreshing: "Aktualisieren Sie die Seite nicht — jeder Versuch verlängert die Wartezeit",
            closeDuplicateTabs: "Schließen Sie doppelte App-Tabs",
            reportFrequency: "Falls dies erneut auftritt, informieren Sie die IT, wie oft es passiert",
        },
    },
    serviceUnavailable: {
        kicker: "Der Server macht ein Nickerchen.",
        availableTitle: "Dienst verfügbar",
        availableLead: "Der Server ist zurück. Sie müssen nichts weiter tun.",
        downLabel: "Fehler",
        availableLabel: "Status",
        checkAgain: "Erneut prüfen",
        continueLabel: "Dort fortfahren, wo Sie aufgehört haben",
        tryAnyway: "Trotzdem versuchen",
        returnsTo: "Sie kehren zu {path} zurück",
        incidentNoteTitle: "Falls dies weiterhin passiert, notieren Sie:",
        incidentDetails: {
            time: "Den Zeitpunkt des Vorfalls",
            activity: "Was Sie gerade gemacht haben",
            messages: "Angezeigte Fehlermeldungen",
        },
        status: {
            checking: {
                cardTitle: "Server wird geprüft…",
                cardBody: "Der Server wird gefragt, ob er erreichbar ist. Sie müssen die Seite nicht aktualisieren.",
                live: "Es wird geprüft, ob der Dienst wieder verfügbar ist.",
            },
            unavailable: {
                cardTitle: "Automatische Wiederholung",
                cardBody: "Wir prüfen alle paar Sekunden erneut.",
                live: "Dienst nicht verfügbar. Automatische Wiederholung.",
            },
            database: {
                cardTitle: "Die Datenbank antwortet nicht",
                cardBody: "Der Server ist erreichbar, aber die Datenbankverbindung ist nicht verfügbar. Wir prüfen weiter.",
                live: "Datenbank nicht verfügbar. Automatische Wiederholung.",
            },
            databaseDanger: {
                cardTitle: "Die Datenbank antwortet weiterhin nicht",
                cardBody: "Wir versuchen es weiter. Wenn dies länger als einige Minuten dauert, wenden Sie sich an die Systemadministration und nennen Sie die untenstehende Request-ID.",
                live: "Datenbank weiterhin nicht verfügbar. Wir versuchen es erneut. Wenden Sie sich bei anhaltendem Problem an die Systemadministration.",
            },
            restarting: {
                cardTitle: "Der Server wird neu gestartet",
                cardBody: "Das dauert normalerweise weniger als eine Minute. Die Verbindung wird automatisch wiederhergestellt.",
                live: "Der Server wird neu gestartet. Automatische Wiederholung.",
            },
            danger: {
                cardTitle: "Weiterhin nicht verfügbar",
                cardBody: "Wir versuchen es weiter. Wenn dies länger als einige Minuten dauert, wenden Sie sich an die Systemadministration und nennen Sie die untenstehende Request-ID.",
                live: "Dienst weiterhin nicht verfügbar. Wir versuchen es erneut. Wenden Sie sich bei anhaltendem Problem an die Systemadministration.",
            },
            offline: {
                cardTitle: "Sie sind offline",
                cardBody: "Sobald Ihre Verbindung wiederhergestellt ist, versuchen wir es erneut.",
                live: "Sie sind offline. Ein erneuter Versuch erfolgt, sobald die Verbindung wiederhergestellt ist.",
            },
            available: {
                cardTitle: "Wieder online um {time}",
                cardBody: "Ausfallzeit: {downFor}. Sie können fortfahren, wo Sie aufgehört haben.",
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
        payloadModified: "Die Nutzlast wurde nach dem Signieren verändert",
        signingKeyMismatch: "Abweichender oder rotierter Signaturschlüssel",
        expiredOrReusedToken: "Erneute Übermittlung mit einem abgelaufenen oder bereits verwendeten Token",
        bodyFieldMismatch: "Fehlende oder zusätzliche Felder im Body",
    },
} as const;

export default de;
