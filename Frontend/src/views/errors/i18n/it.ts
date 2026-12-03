/** Machine-drafted Italian error copy; needs native-speaker review before release. */
const it = {
    tooManyRequests: {
        countdown: {
            tryAgain: "Puoi riprovare",
            tryAgainIn: "Puoi riprovare tra",
            ready: "Pronto",
            tryAgainAction: "Riprova",
            pleaseWait: "Attendi — {time}",
        },
        waiting: {
            title: "Nel frattempo:",
            avoidRefreshing: "Non aggiornare la pagina: ogni tentativo prolunga l'attesa",
            closeDuplicateTabs: "Chiudi le schede duplicate dell'app",
            reportFrequency: "Se succede di nuovo, comunica all'IT con quale frequenza",
        },
    },
    serviceUnavailable: {
        kicker: "Il server si sta riposando.",
        availableTitle: "Servizio disponibile",
        availableLead: "Il server è di nuovo disponibile. Non devi fare altro.",
        downLabel: "Errore",
        availableLabel: "Stato",
        checkAgain: "Controlla di nuovo",
        continueLabel: "Riprendi da dove eri rimasto",
        tryAnyway: "Prova comunque",
        returnsTo: "Tornerai a {path}",
        incidentNoteTitle: "Se il problema continua, annota:",
        incidentDetails: {
            time: "L'ora in cui si è verificato",
            activity: "Che cosa stavi facendo",
            messages: "Gli eventuali messaggi di errore",
        },
        status: {
            checking: {
                cardTitle: "Controllo del server…",
                cardBody: "Stiamo verificando se il server è attivo. Non serve aggiornare la pagina.",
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
                cardBody: "Stiamo riprovando. Se il problema dura più di qualche minuto, contatta l'amministratore di sistema e indica il Request ID qui sotto.",
                live: "Database ancora non disponibile. Nuovo tentativo in corso. Se il problema persiste, contatta l'amministratore di sistema.",
            },
            restarting: {
                cardTitle: "Il server si sta riavviando",
                cardBody: "Di solito occorre meno di un minuto. La connessione verrà ripristinata automaticamente.",
                live: "Il server si sta riavviando. Nuovo tentativo automatico.",
            },
            danger: {
                cardTitle: "Servizio ancora non disponibile",
                cardBody: "Stiamo riprovando. Se il problema dura più di qualche minuto, contatta l'amministratore di sistema e indica il Request ID qui sotto.",
                live: "Servizio ancora non disponibile. Nuovo tentativo in corso. Se il problema persiste, contatta l'amministratore di sistema.",
            },
            offline: {
                cardTitle: "Non sei connesso",
                cardBody: "Riproveremo appena la connessione sarà ripristinata.",
                live: "Connessione assente. Nuovo tentativo al ripristino della connessione.",
            },
            available: {
                cardTitle: "Di nuovo online alle {time}",
                cardBody: "Interruzione durata {downFor}. Puoi riprendere da dove eri rimasto.",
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
        signingKeyMismatch: "Chiave di firma non corrispondente o ruotata",
        expiredOrReusedToken: "Replay con un token scaduto o riutilizzato",
        bodyFieldMismatch: "Campi mancanti o in eccesso nel body",
    },
} as const;

export default it;
