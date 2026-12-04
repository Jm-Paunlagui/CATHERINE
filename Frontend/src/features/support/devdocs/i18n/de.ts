/** ⚠ Machine-drafted German copy; native-speaker review required. */
/** German copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-de.md); human native sign-off pending. */
import type { DevDocsText } from "./en-US";

const text: DevDocsText = {
    title: "Entwicklerdokumentation",
    subtitle: "Interne Architekturreferenz. Nur für Administratoren.",
    loadError: "Dokumentation konnte nicht geladen werden",
    freshness: {
        current: "Aktuell",
        currentTip: "Aktualisiert am {docDate}, zeitgleich mit oder nach dem beschriebenen Code.",
        suspect: "Mit dem Code abgleichen",
        suspectTip: "Zuletzt am {docDate} aktualisiert, aber der beschriebene Code wurde am {sourceDate} geändert. Das Dokument kann trotzdem korrekt sein – prüfen Sie es, bevor Sie sich darauf verlassen.",
        unknown: "Alter unbekannt",
        unknownTip: "Für dieses Dokument oder den beschriebenen Code ist kein Commit-Verlauf verfügbar.",
        staleAlertTitle: "Dieses Dokument ist möglicherweise nicht auf dem Stand des Codes",
        staleAlert: "Zuletzt am {docDate} aktualisiert; der beschriebene Code wurde am {sourceDate} geändert. Prüfen Sie es anhand des Quellcodes, bevor Sie sich darauf verlassen.",
    },
    loading: "Dokument wird geladen…",
    onThisPage: "Auf dieser Seite",
    selectDocument: "Wählen Sie ein Dokument aus, um zu beginnen.",
    mermaid: {
        renderError: "Dieses Diagramm konnte nicht dargestellt werden. Stattdessen wird sein Quelltext angezeigt.",
        rendering: "Diagramm wird dargestellt…",
        enablePan: "Verschiebemodus aktivieren",
        disablePan: "Verschiebemodus deaktivieren",
        panModeOnTitle: "Verschiebemodus aktiviert – zum Verschieben ziehen",
        panModeOffTitle: "Verschiebemodus deaktiviert",
        zoomOut: "Verkleinern",
        zoomIn: "Vergrößern",
        resetView: "Zoom und Position zurücksetzen",
        resetTitle: "Zurücksetzen",
        diagram: "Diagramm",
    },
    index: {
        ariaLabel: "Index der Entwicklerdokumentation",
        title: "Dokumentation",
        documentOne: "{count} Dokument",
        documentMany: "{count} Dokumente",
        sectionOne: "{count} Abschnitt",
        sectionMany: "{count} Abschnitte",
        tally: "{documents} verteilt auf {sections}",
        searchPlaceholder: "Dokumentation durchsuchen",
        clearSearch: "Suche löschen",
        loading: "Dokumentationsindex wird geladen…",
        noMatches: "Keine Treffer.",
        matchOne: "{count} Treffer",
        matchMany: "{count} Treffer",
        firstResults: "die ersten {count}",
        freshnessTip: "Dieses Dokument ist möglicherweise nicht auf dem Stand des beschriebenen Codes",
    },
};

export default text;
