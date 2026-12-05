const enUS = {
    tooManyRequests: {
        countdown: {
            tryAgain: "You can try again",
            tryAgainIn: "You can try again in",
            ready: "Ready",
            tryAgainAction: "Try again",
            pleaseWait: "Please wait — {time}",
        },
        waiting: {
            title: "While you wait:",
            avoidRefreshing: "Avoid refreshing — each attempt extends the wait",
            closeDuplicateTabs: "Close duplicate tabs running the app",
            reportFrequency: "If this repeats, tell IT how often it happens",
        },
    },
    serviceUnavailable: {
        kicker: "The server is napping.",
        availableTitle: "Service Available",
        availableLead: "The server is back. Nothing else to do.",
        downLabel: "Error",
        availableLabel: "Status",
        checkAgain: "Check again",
        continueLabel: "Continue where you left off",
        tryAnyway: "Try anyway",
        returnsTo: "Returns you to {path}",
        incidentNoteTitle: "If this keeps happening, note:",
        incidentDetails: {
            time: "The time it occurred",
            activity: "What you were doing when it happened",
            messages: "Any error messages you saw",
        },
        status: {
            checking: {
                cardTitle: "Checking the server…",
                cardBody: "Asking the server if it's awake. You don't need to refresh.",
                live: "Checking whether the service is back.",
            },
            unavailable: {
                cardTitle: "Retrying automatically",
                cardBody: "We'll keep checking every few seconds.",
                live: "Service unavailable. Retrying automatically.",
            },
            database: {
                cardTitle: "The database isn't responding",
                cardBody: "The server is up, but it can't reach its database. We'll keep checking.",
                live: "Database unavailable. Retrying automatically.",
            },
            databaseDanger: {
                cardTitle: "The database still isn't responding",
                cardBody: "Still retrying. If this lasts more than a few minutes, contact your system administrator and quote the Request ID below.",
                live: "Database still unavailable. Retrying. Contact your system administrator if this continues.",
            },
            restarting: {
                cardTitle: "The server is restarting",
                cardBody: "This usually takes under a minute. We'll reconnect on our own.",
                live: "The server is restarting. Retrying automatically.",
            },
            danger: {
                cardTitle: "Still unavailable",
                cardBody: "Still retrying. If this lasts more than a few minutes, contact your system administrator and quote the Request ID below.",
                live: "Service still unavailable. Retrying. Contact your system administrator if this continues.",
            },
            offline: {
                cardTitle: "You're offline",
                cardBody: "We'll retry as soon as your connection is back.",
                live: "You are offline. Retrying when your connection returns.",
            },
            available: {
                cardTitle: "Back online at {time}",
                cardBody: "Down for {downFor}. Pick up where you left off.",
                live: "Service available. You can continue.",
            },
        },
        cadence: {
            waiting: "Waiting for the first check…",
            line: "Last checked {time} · Attempt {attempt} · Next check in {seconds} s",
            checkingNow: "Checking now…",
            lineChecking: "Last checked {time} · Attempt {attempt} · Checking now…",
            lessThanAMinute: "less than a minute",
            minutes: "{minutes} min",
        },
    },
    signatureMismatch: {
        commonCausesTitle: "Common causes:",
        payloadModified: "Payload was modified after signing",
        signingKeyMismatch: "Signing key mismatch or rotation",
        expiredOrReusedToken: "Replay with an expired or reused token",
        bodyFieldMismatch: "Missing or extra fields in the body",
    },
} as const;

export default enUS;
