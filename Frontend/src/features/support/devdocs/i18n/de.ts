/** ⚠ Machine-drafted German copy; native-speaker review required. */
import type { DevDocsText } from "./en-US";

const text: DevDocsText = {
    title: "Entwicklerdokumentation",
    subtitle: "Interne Architekturreferenz. Nur für Administratoren.",
    loadError: "Dokumentation konnte nicht geladen werden",
    freshness: {
        current: "Aktuell",
        currentTip: "Aktualisiert am {docDate}, zum Zeitpunkt oder nach dem beschriebenen Code.",
        suspect: "Mit dem Code abgleichen",
        suspectTip: "Zuletzt am {docDate} aktualisiert, aber der beschriebene Code wurde am {sourceDate} geändert. Das Dokument kann weiterhin korrekt sein — prüfen Sie es, bevor Sie sich darauf verlassen.",
        unknown: "Alter unbekannt",
        unknownTip: "Für dieses Dokument oder den beschriebenen Code ist kein Commit-Verlauf verfügbar.",
        staleAlertTitle: "Dieses Dokument könnte nicht mehr zum Code passen",
        staleAlert: "Zuletzt am {docDate} aktualisiert; der beschriebene Code wurde am {sourceDate} geändert. Prüfen Sie die Quelle, bevor Sie sich darauf verlassen.",
    },
    loading: "Dokument wird geladen…",
    onThisPage: "Auf dieser Seite",
    selectDocument: "Wählen Sie ein Dokument aus.",
    mermaid: {
        renderError: "Dieses Diagramm konnte nicht dargestellt werden. Stattdessen wird sein Quelltext angezeigt.",
        rendering: "Diagramm wird dargestellt…",
        enablePan: "Verschiebemodus aktivieren",
        disablePan: "Verschiebemodus deaktivieren",
        panModeOnTitle: "Verschiebemodus aktiviert — zum Verschieben ziehen",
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
        tally: "{documents} in {sections}",
        searchPlaceholder: "Dokumentation durchsuchen",
        clearSearch: "Suche löschen",
        loading: "Dokumentationsindex wird geladen…",
        noMatches: "Keine Treffer.",
        matchOne: "{count} Treffer",
        matchMany: "{count} Treffer",
        firstResults: "erste {count}",
        freshnessTip: "Dieses Dokument könnte nicht mehr zum beschriebenen Code passen",
    },
};

export default text;
