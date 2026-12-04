/** ⚠ Machine-drafted German — needs native review before release. */
/** German copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-de.md); human native sign-off pending. */
import type { AuthText } from "./en-US";

const de: AuthText = {
    login: {
        title: "Anmelden bei {app}",
        // Every entry is exactly 44 characters so the card never reflows.
        subtitles: ["Willkommen zurück! Bitte melden Sie sich an.", "Willkommen zurück! Melden Sie sich jetzt an.", "Gut, Sie zu sehen! Bitte melden Sie sich an.", "Wieder hier? Bitte melden Sie sich jetzt an."],
        username: { label: "Benutzername", placeholder: "Benutzername oder USER-ID", required: "Benutzername ist erforderlich" },
        password: { label: "Passwort", placeholder: "Passwort", required: "Passwort ist erforderlich" },
        rateLimit: { title: "Zu viele Anmeldeversuche", body: "Bitte warten Sie {time}, bevor Sie es erneut versuchen." },
        locked: {
            title: "Konto dauerhaft gesperrt",
            body: "Ihr Konto wurde nach zu vielen fehlgeschlagenen Anmeldeversuchen gesperrt. Bitte wenden Sie sich an die Administration, um Ihr Passwort zurücksetzen zu lassen.",
        },
        integrityTitle: "Kontoproblem erkannt",
        credentialsHint: "Melden Sie sich mit den Zugangsdaten Ihres {app}-Kontos an.",
        submit: { idle: "Anmelden", busy: "Anmeldung läuft…", lockedOut: "Gesperrt – {time}", accountLocked: "Konto gesperrt" },
    },
    logout: { signingOut: "Abmeldung läuft…" },
    hook: {
        passwordChangeRequired: "Bitte ändern Sie Ihr Passwort, bevor Sie fortfahren.",
        loginSuccess: "Willkommen!",
        loginFailed: "Wir konnten Sie nicht anmelden. Bitte versuchen Sie es erneut.",
        logoutSuccess: "Abgemeldet",
    },
    changePassword: {
        title: "Ändern Sie Ihr Passwort",
        temporarySubtitle: "Sie haben sich mit dem temporären Passwort angemeldet, das wir Ihnen per E-Mail geschickt haben. Legen Sie Ihr eigenes Passwort fest, um fortzufahren{expirySuffix}.",
        temporaryExpirySuffix: " – das temporäre Passwort ist ab {expiresAt} ungültig",
        defaultSubtitle: "Sie verwenden ein temporäres Standardpasswort. Legen Sie ein sicheres Passwort fest, um Ihr Konto zu schützen.",
        standardSubtitle: "Erstellen Sie ein neues Passwort. Es muss alle unten aufgeführten Anforderungen erfüllen.",
        currentPassword: "Aktuelles Passwort",
        temporaryPasswordPlaceholder: "Ihr temporäres Passwort",
        currentPasswordPlaceholder: "Aktuelles Passwort",
        newPassword: "Neues Passwort",
        newPasswordPlaceholder: "Wählen Sie ein sicheres Passwort",
        confirmNewPassword: "Neues Passwort bestätigen",
        confirmPasswordPlaceholder: "Neues Passwort wiederholen",
        submit: "Passwort ändern",
        submitting: "Passwort wird geändert…",
        validation: {
            currentRequired: "Das aktuelle Passwort ist erforderlich.",
            newRequired: "Das neue Passwort ist erforderlich.",
            confirmRequired: "Bitte bestätigen Sie Ihr neues Passwort.",
            mismatch: "Die Passwörter stimmen nicht überein.",
            requirements: "Stellen Sie sicher, dass Ihr neues Passwort alle Anforderungen erfüllt.",
            mustDiffer: "Das neue Passwort muss sich vom aktuellen Passwort unterscheiden.",
        },
        updated: "Ihr Passwort wurde aktualisiert.",
        updateFailed: "Das Passwort konnte nicht geändert werden.",
    },
};

export default de;
