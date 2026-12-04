/** Machine-drafted Italian error copy; needs native-speaker review before release. */
/** Italian copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-it.md); human native sign-off pending. */
const it = {
    tooManyRequests: {
        countdown: {
            tryAgain: "Puoi riprovare",
            tryAgainIn: "Puoi riprovare tra",
            ready: "Pronto",
            tryAgainAction: "Riprova",
            pleaseWait: "Attendi: {time}",
        },
        waiting: {
            title: "Nel frattempo:",
            avoidRefreshing: "Non aggiornare la pagina: ogni tentativo prolunga l'attesa",
            closeDuplicateTabs: "Chiudi le schede duplicate in cui è aperta l'app",
            reportFrequency: "Se si ripete, comunica al reparto IT con quale frequenza succede",
        },
    },
    serviceUnavailable: {
        kicker: "Il server sta schiacciando un pisolino.",
        availableTitle: "Servizio disponibile",
        availableLead: "Il server è tornato. Non devi fare nient'altro.",
        downLabel: "Errore",
        availableLabel: "Stato",
        checkAgain: "Controlla di nuovo",
        continueLabel: "Riprendi da dove avevi interrotto",
        tryAnyway: "Prova comunque",
        returnsTo: "Ti riporta a {path}",
        incidentNoteTitle: "Se il problema si ripete, annota:",
        incidentDetails: {
            time: "L'ora in cui si è verificato",
            activity: "Che cosa stavi facendo quando si è verificato",
            messages: "Gli eventuali messaggi di errore visualizzati",
        },
        status: {
            checking: {
                cardTitle: "Controllo del server…",
                cardBody: "Stiamo chiedendo al server se è sveglio. Non serve aggiornare la pagina.",
                live: "Verifica della disponibilità del servizio in corso.",
            },
            unavailable: {
                cardTitle: "Nuovo tentativo automatico",
                cardBody: "Continueremo a controllare ogni pochi secondi.",
                live: "Servizio non disponibile. Nuovo tentativo automatico.",
            },
            database: {
                cardTitle: "Il database non risponde",
                cardBody: "Il server è attivo, ma non riesce a raggiungere il database. Continueremo a controllare.",
                live: "Database non disponibile. Nuovo tentativo automatico.",
            },
            databaseDanger: {
                cardTitle: "Il database continua a non rispondere",
                cardBody: "Stiamo riprovando. Se il problema dura più di qualche minuto, contatta l'amministratore di sistema e indica l'ID richiesta riportato qui sotto.",
                live: "Database ancora non disponibile. Nuovo tentativo in corso. Se il problema persiste, contatta l'amministratore di sistema.",
            },
            restarting: {
                cardTitle: "Il server si sta riavviando",
                cardBody: "Di solito richiede meno di un minuto. Ci riconnetteremo automaticamente.",
                live: "Il server si sta riavviando. Nuovo tentativo automatico.",
            },
            danger: {
                cardTitle: "Servizio ancora non disponibile",
                cardBody: "Stiamo riprovando. Se il problema dura più di qualche minuto, contatta l'amministratore di sistema e indica l'ID richiesta riportato qui sotto.",
                live: "Servizio ancora non disponibile. Nuovo tentativo in corso. Se il problema persiste, contatta l'amministratore di sistema.",
            },
            offline: {
                cardTitle: "Sei offline",
                cardBody: "Riproveremo appena la connessione sarà ripristinata.",
                live: "Sei offline. Nuovo tentativo al ripristino della connessione.",
            },
            available: {
                cardTitle: "Di nuovo online alle {time}",
                cardBody: "Interruzione durata {downFor}. Riprendi da dove avevi interrotto.",
                live: "Servizio disponibile. Puoi continuare.",
            },
        },
        cadence: {
            waiting: "In attesa del primo controllo…",
            line: "Ultimo controllo {time} · Tentativo {attempt} · Prossimo controllo tra {seconds} s",
            checkingNow: "Controllo in corso…",
            lineChecking: "Ultimo controllo {time} · Tentativo {attempt} · Controllo in corso…",
            lessThanAMinute: "meno di un minuto",
            minutes: "{minutes} min",
        },
    },
    signatureMismatch: {
        commonCausesTitle: "Cause comuni:",
        payloadModified: "Il payload è stato modificato dopo la firma",
        signingKeyMismatch: "Chiave di firma non corrispondente o sostituita (rotazione)",
        expiredOrReusedToken: "Riutilizzo (replay) di un token scaduto o già usato",
        bodyFieldMismatch: "Campi mancanti o in eccesso nel corpo della richiesta",
    },
} as const;

export default it;
