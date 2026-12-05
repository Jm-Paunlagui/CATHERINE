/** Machine-drafted French error copy; needs native-speaker review before release. */
/** French copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-fr.md); human native sign-off pending. */
const fr = {
    tooManyRequests: {
        countdown: {
            tryAgain: "Vous pouvez réessayer",
            tryAgainIn: "Vous pourrez réessayer dans",
            ready: "Prêt",
            tryAgainAction: "Réessayer",
            pleaseWait: "Veuillez patienter — {time}",
        },
        waiting: {
            title: "En attendant :",
            avoidRefreshing: "Évitez d’actualiser la page : chaque tentative prolonge l’attente",
            closeDuplicateTabs: "Fermez les onglets en double de l’application",
            reportFrequency: "Si cela se reproduit, indiquez au service informatique à quelle fréquence cela arrive",
        },
    },
    serviceUnavailable: {
        kicker: "Le serveur fait la sieste.",
        availableTitle: "Service disponible",
        availableLead: "Le serveur est de nouveau disponible. Vous n’avez rien d’autre à faire.",
        downLabel: "Erreur",
        availableLabel: "État",
        checkAgain: "Vérifier à nouveau",
        continueLabel: "Reprendre là où vous en étiez",
        tryAnyway: "Essayer quand même",
        returnsTo: "Vous reviendrez à {path}",
        incidentNoteTitle: "Si le problème persiste, notez :",
        incidentDetails: {
            time: "L’heure à laquelle cela s’est produit",
            activity: "Ce que vous faisiez à ce moment-là",
            messages: "Les messages d’erreur affichés",
        },
        status: {
            checking: {
                cardTitle: "Vérification du serveur…",
                cardBody: "Nous demandons au serveur s’il est réveillé. Inutile d’actualiser la page.",
                live: "Vérification du rétablissement du service.",
            },
            unavailable: {
                cardTitle: "Nouvelle tentative automatique",
                cardBody: "Nous continuerons à vérifier à quelques secondes d’intervalle.",
                live: "Service indisponible. Nouvelle tentative automatique.",
            },
            database: {
                cardTitle: "La base de données ne répond pas",
                cardBody: "Le serveur fonctionne, mais il ne peut pas joindre sa base de données. Nous continuerons à vérifier.",
                live: "Base de données indisponible. Nouvelle tentative automatique.",
            },
            databaseDanger: {
                cardTitle: "La base de données ne répond toujours pas",
                cardBody: "Les tentatives continuent. Si cela dure plus de quelques minutes, contactez votre administrateur système en lui indiquant l’ID de requête ci-dessous.",
                live: "La base de données est toujours indisponible. Nouvelle tentative en cours. Si le problème persiste, contactez votre administrateur système.",
            },
            restarting: {
                cardTitle: "Le serveur redémarre",
                cardBody: "Cela prend généralement moins d’une minute. La reconnexion se fera automatiquement.",
                live: "Le serveur redémarre. Nouvelle tentative automatique.",
            },
            danger: {
                cardTitle: "Service toujours indisponible",
                cardBody: "Les tentatives continuent. Si cela dure plus de quelques minutes, contactez votre administrateur système en lui indiquant l’ID de requête ci-dessous.",
                live: "Le service est toujours indisponible. Nouvelle tentative en cours. Si le problème persiste, contactez votre administrateur système.",
            },
            offline: {
                cardTitle: "Vous êtes hors ligne",
                cardBody: "Nous réessaierons dès que votre connexion sera rétablie.",
                live: "Vous êtes hors ligne. Nouvelle tentative au rétablissement de la connexion.",
            },
            available: {
                cardTitle: "De nouveau en ligne à {time}",
                cardBody: "Interruption de {downFor}. Reprenez là où vous en étiez.",
                live: "Service disponible. Vous pouvez continuer.",
            },
        },
        cadence: {
            waiting: "En attente de la première vérification…",
            line: "Dernière vérification à {time} · Tentative {attempt} · Prochaine vérification dans {seconds} s",
            checkingNow: "Vérification en cours…",
            lineChecking: "Dernière vérification à {time} · Tentative {attempt} · Vérification en cours…",
            lessThanAMinute: "moins d’une minute",
            minutes: "{minutes} min",
        },
    },
    signatureMismatch: {
        commonCausesTitle: "Causes fréquentes :",
        payloadModified: "La charge utile a été modifiée après la signature",
        signingKeyMismatch: "Clé de signature différente ou rotation de la clé",
        expiredOrReusedToken: "Rejeu avec un jeton expiré ou réutilisé",
        bodyFieldMismatch: "Champs manquants ou supplémentaires dans le corps",
    },
} as const;

export default fr;
