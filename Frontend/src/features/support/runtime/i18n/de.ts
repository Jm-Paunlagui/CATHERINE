/** ⚠ Machine-drafted German copy; native-speaker review required. */
/** German copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-de.md); human native sign-off pending. */
import type { RuntimeText } from "./en-US";

const text: RuntimeText = {
    title: "Laufzeit",
    subtitle: "Wie der Server Aufgaben plant, Sicherungen erstellt, sich schützt und herunterfährt – nachgebildet durch die Serversimulation. Nur für Superadmins.",
    noun: "Laufzeitkarte",
    hook: {
        forbidden: "Die Laufzeitkarte ist nur für Superadmins verfügbar.",
        loadError: "Die Laufzeitkarte konnte nicht geladen werden.",
    },
    systemMap: {
        header: {
            nodesCount: "{count} Knoten",
            edgesCount: "{count} Kanten",
            flowsCount: "{count} Abläufe",
            endpointsCount: "{count} Endpunkte",
            verified: "Geprüft am {date}",
            verifiedTitle: "Datum der letzten Prüfung der Karte anhand des Codes",
            downloadJson: "JSON herunterladen",
            downloadJsonTitle: "Knoten, Kanten und Abläufe als JSON – für KI-Agenten und Tools",
            loadErrorTitle: "Die {noun} konnte nicht geladen werden",
            loading: "Die {noun} wird geladen…",
            diagram: "Diagramm",
            diagramFallback: "System",
            rail: "Abläufe und Details",
            flowsTab: "Abläufe",
            detailsTab: "Details",
        },
        canvas: {
            searchPlaceholder: "Knoten, Dateien, Endpunkte durchsuchen…",
            zoomOut: "Verkleinern",
            zoomIn: "Vergrößern",
            fitAll: "Einpassen",
            fitAllTitle: "Alle Knoten im Diagramm einpassen",
            clear: "Aufheben",
            clearTitle: "Auswahl aufheben (Esc)",
            layers: "Ebenen",
        },
        flow: {
            chooseFlow: "Wählen Sie einen Ablauf aus, um seinen Pfad im Diagramm hervorzuheben und seine Schritte durchzugehen.",
            stepsCount: "{count} Schritte",
            allFlows: "Alle Abläufe",
            refTitle: "Wo dieser Ablauf ausgeführt wird",
            previousStep: "Vorheriger Schritt",
            previousStepTitle: "Vorheriger Schritt (←)",
            nextStep: "Nächster Schritt",
            nextStepTitle: "Nächster Schritt (→)",
            play: "Abspielen",
            pause: "Pausieren",
            playPauseTitle: "Abspielen / pausieren (Leertaste)",
            stepPosition: "Schritt {current} / {total}",
            showPath: "Pfad anzeigen",
            stepsAria: "{flow} – Schritte",
        },
        details: {
            instructions: "Klicken Sie auf einen Knoten, um seine Rolle, Dateien, Endpunkte, Verbindungen und zugehörigen Abläufe anzuzeigen.",
            files: "Dateien",
            endpointsCount: "Endpunkte ({count})",
            inFlows: "In Abläufen",
            outgoingCount: "Ausgehend ({count})",
            incomingCount: "Eingehend ({count})",
            none: "Keine",
        },
    },
};

export default text;
