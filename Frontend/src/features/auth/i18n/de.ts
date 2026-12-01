/** ⚠ Machine-drafted German — needs native review before release. */
import type { AuthText } from "./en-US";

const de: AuthText = {
    login: {
        title: "Anmelden bei {app}",
        // Every entry is exactly 44 characters so the card never reflows.
        subtitles: [
            "Willkommen zurück! Bitte melden Sie sich an.",
            "Willkommen zurück! Melden Sie sich jetzt an.",
            "Hallo wieder! Bitte melden Sie sich jetzt an",
            "Schön, dass Sie da sind! Bitte hier anmelden",
        ],
        username: { label: "Benutzername", placeholder: "Benutzername oder USER-ID", required: "Benutzername ist erforderlich" },
        password: { label: "Passwort", placeholder: "Passwort", required: "Passwort ist erforderlich" },
        rateLimit: { title: "Zu viele Anmeldeversuche", body: "Bitte warten Sie {time}, bevor Sie es erneut versuchen." },
        locked: {
            title: "Konto dauerhaft gesperrt",
            body: "Ihr Konto wurde nach zu vielen fehlgeschlagenen Anmeldeversuchen gesperrt. Bitte wenden Sie sich an eine Administration, um Ihr Passwort zurückzusetzen.",
        },
        integrityTitle: "Kontoproblem erkannt",
        credentialsHint: "Melden Sie sich mit den Zugangsdaten Ihres {app}-Kontos an.",
        submit: { idle: "Anmelden", busy: "Anmeldung läuft…", lockedOut: "Gesperrt — {time}", accountLocked: "Konto gesperrt" },
    },
    logout: { signingOut: "Abmeldung läuft…" },
    hook: {
        passwordChangeRequired: "Bitte ändern Sie Ihr Passwort, bevor Sie fortfahren.",
        loginSuccess: "Willkommen!",
        loginFailed: "Wir konnten Sie nicht anmelden. Bitte versuchen Sie es erneut.",
        logoutSuccess: "Abgemeldet",
    },
};

export default de;
