/**
 * de — German. Machine-drafted for the shell scaffold.
 * ⚠ Needs review by a native speaker before release.
 */
import type { Dictionary } from "./en-US";

const de: Dictionary = {
    meta: {
        title: "CATHERINE",
        description: "CATHERINE — Anwendungsvorlage mit Next.js, Express und Oracle.",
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
    errors: {
        400: { title: "Wie bitte?", subtitle: "Die Anfrage kam völlig unverständlich an. Selbst der Server hat zweimal hingesehen." },
        401: { title: "Zugriff verweigert.", subtitle: "Sie haben keine Berechtigung für diesen Bereich. Bitte melden Sie sich an." },
        404: { title: "Im Nirgendwo verloren.", subtitle: "Diese Seite hat ihre Koffer gepackt und ist auf Entdeckungsreise gegangen." },
        440: { title: "Die Zeit hat Ihre Sitzung gestohlen.", subtitle: "Sie waren etwas zu lange weg. Ihre Sitzung ist inzwischen abgelaufen." },
    },
};

export default de;
