/**
 * de — German. Machine-drafted for the shell scaffold.
 * ⚠ Needs review by a native speaker before release.
 */
import type { Dictionary } from "./en-US";

const de: Dictionary = {
    meta: {
        title: "CATHERINE",
        description: "CATHERINE — Anwendungsvorlage mit Next.js, Express und Oracle.",
        pages: {
            // ⚠ Machine-drafted page titles — needs native German review before release.
            "/home": "Startseite",
            "/dashboard": "Dashboard",
            "/auth": "Anmelden",
            "/auth/change-password": "Passwort ändern",
            "/user/logout": "Abmeldung",
            "/about/getting-started": "Erste Schritte",
            "/about/help": "Hilfecenter",
            "/about/database-connection": "Datenbankverbindung",
            "/about/mira-orm": "Mira ORM",
            "/about/money": "Geld und Währung",
            "/about/cors-setup": "CORS-Einrichtung",
            "/about/changelog": "Versionsverlauf",
            "/system/admin-management": "Administratorverwaltung",
            "/system/logging-and-observability": "Protokollierung und Beobachtbarkeit",
            "/system/data-integrity": "Datenintegrität",
            "/system/data-purge": "Datenverwaltung",
            "/support/dev-docs": "Entwicklerdoku",
            "/support/architecture": "Architektur",
            "/support/runtime": "Laufzeit",
            "/bad-request": "Ungültige Anfrage",
            "/unauthorized": "Nicht autorisiert",
            "/page-not-found": "Seite nicht gefunden",
            "/login-timeout": "Sitzung abgelaufen",
            "/invalid-token": "Ungültiges Token",
            "/too-many-requests": "Zu viele Anfragen",
            "/service-is-currently-unavailable": "Dienst nicht verfügbar",
            "/signature-mismatch": "Signatur stimmt nicht überein",
        },
    },
    common: {
        loading: "Wird geladen…",
        retry: "Erneut versuchen",
        close: "Schließen",
        cancel: "Abbrechen",
        save: "Speichern",
        signIn: "Anmelden",
        signOut: "Abmelden",
        profile: "Profil",
        yourProfile: "Ihr Profil",
    },
    localeSwitcher: {
        label: "Sprache",
    },
    // ⚠ Machine-drafted — needs native German review before release.
    helpAssistant: {
        title: "Hilfeassistent",
        subtitle: "Stellen Sie eine Frage — der passende Artikel erscheint hier.",
        searchPlaceholder: "Hilfe durchsuchen — z. B. „Sitzung“, „Protokollierung“, „Dashboard“…",
        tryAsking: "Fragen Sie zum Beispiel",
        starterPrompts: {
            lockouts: "Warum ist mein Konto gesperrt?",
            session: "Sitzung abgelaufen?",
            metrics: "Wie lese ich das Metrik-Dashboard?",
            audit: "Wie funktionieren Audit und Protokollierung?",
        },
        resultOne: "{count} Artikel gefunden",
        resultMany: "{count} Artikel gefunden",
        cappedResults: "Die ersten {shown} von {total} werden angezeigt. Öffnen Sie das vollständige Hilfecenter, um alle zu sehen.",
        noResults: "Leider konnte ich nichts für „{query}“ finden",
        suggestion: "Meinten Sie {suggestion}?",
        noResultsHint: "Versuchen Sie ein kürzeres Stichwort oder durchsuchen Sie das vollständige Hilfecenter.",
        clearSearch: "Suche löschen",
        browseHelpCenter: "Hilfecenter durchsuchen",
        toggleHint: "zum Umschalten",
        openHelpCenter: "Vollständiges Hilfecenter öffnen",
        loading: "Hilfeartikel werden geladen…",
        loadError: "Die Hilfeartikel konnten nicht geladen werden. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.",
    },
    nav: {
        groups: {
            Reference: "Referenz",
            System: "System",
            Support: "Support",
        },
        items: {
            "/home": { name: "Startseite" },
            "/dashboard": { name: "Dashboard" },
            "/auth": { name: "Anmelden" },
            "/about/getting-started": { name: "Erste Schritte", description: "Einrichtungsanleitung und nächste Schritte" },
            "/about/help": { name: "Hilfecenter", description: "Durchsuchbare Antworten zu Konten, Sitzungen, Protokollierung und mehr" },
            "/about/database-connection": { name: "Datenbankverbindung", description: "Wie die App sich mit Oracle verbindet und Verbindungspools verwaltet" },
            "/about/mira-orm": { name: "Mira ORM", description: "Die Abfrageschicht oracle-mongo-wrapper und die Abbildung von Modellen auf Tabellen" },
            "/about/money": { name: "Geld und Währung", description: "Exakte Dezimalbeträge, ISO-4217-Währungen und die Buchhaltungsregeln, die nicht gebrochen werden dürfen" },
            "/about/cors-setup": { name: "CORS-Einrichtung", description: "Cross-Origin-Konfiguration für API und Frontend" },
            "/about/changelog": { name: "Versionsverlauf", description: "Was sich in jeder Version geändert hat" },
            "/system/admin-management": { name: "Administratorverwaltung", description: "Administratorkonten anlegen und Rollen zuweisen" },
            "/system/logging-and-observability": { name: "Protokollierung und Beobachtbarkeit", description: "Four Golden Signals, detaillierte Trace-Analyse und Log-Aufbewahrung" },
            "/system/data-integrity": { name: "Datenintegrität", description: "HMAC-Manipulationsüberwachung pro Tabelle mit Live-Änderungsströmen" },
            "/system/data-purge": { name: "Datenverwaltung", description: "Geplante Backups, backup-gesicherte Bereinigung und Archiv-Wiederherstellung" },
            "/support/dev-docs": { name: "Entwicklerdoku", description: "Interne Architekturreferenz" },
            "/support/architecture": { name: "Architektur", description: "Interaktive Systemkarte und Anfrageabläufe" },
            "/support/runtime": { name: "Laufzeit", description: "Zeitplanung, Backup, Resilienz und Herunterfahren — wie die Serversimulation sie ausführt" },
        },
    },
    // Machine-drafted German — needs native review.
    docs: {
        onThisPage: "Auf dieser Seite",
        copy: "Kopieren",
        copied: "Kopiert!",
    },
    errors: {
        caption: "Fehler",
        400: { title: "Wie bitte?", subtitle: "Die Anfrage kam völlig unverständlich an. Selbst der Server hat zweimal hingesehen.", cta: "Neu starten" },
        401: { title: "Zugriff verweigert.", subtitle: "Sie haben keine Berechtigung für diesen Bereich. Bitte melden Sie sich an.", cta: "Zurück in Sicherheit" },
        404: { title: "Im Nirgendwo verloren.", subtitle: "Diese Seite hat ihre Koffer gepackt und ist auf Entdeckungsreise gegangen.", cta: "Bring mich nach Hause" },
        422: {
            title: "Das Siegel wurde gebrochen.",
            subtitle: "Ihre Anfrage kam unversehrt an, aber die Signatur stimmt nicht. Die Nutzdaten wurden möglicherweise unterwegs verändert oder mit dem falschen Schlüssel signiert.",
            cta: "Erneut versuchen",
        },
        429: {
            title: "Ganz ruhig — zu viele Anfragen.",
            subtitle: "Sie haben in kurzer Zeit mehr Anfragen gesendet als erlaubt. Es ist nichts kaputt und nichts verloren. Warten Sie auf den Timer und fahren Sie dann fort.",
            cta: "Zurück zur Startseite",
        },
        440: { title: "Die Zeit hat Ihre Sitzung gestohlen.", subtitle: "Sie waren etwas zu lange weg. Ihre Sitzung ist inzwischen abgelaufen.", cta: "Erneut anmelden" },
        498: {
            title: "Token beschädigt.",
            subtitle: "Ihr Zugriffstoken ist nur noch in Teilen angekommen. Vielleicht wurde es manipuliert — oder die Zeit ist abgelaufen.",
            cta: "Neues Token anfordern",
        },
        523: {
            title: "Dienst nicht verfügbar",
            subtitle: "Meist liegt eine vorübergehende Netzwerkstörung, ein Serverneustart oder ein Ausfall des Anwendungsdienstes vor.",
            cta: "Zur Startseite",
        },
    },
};

export default de;
