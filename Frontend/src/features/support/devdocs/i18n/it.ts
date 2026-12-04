/** ⚠ Machine-drafted Italian — needs native review before release. */
/** Italian copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-it.md); human native sign-off pending. */
import type { DevDocsText } from "./en-US";

const text: DevDocsText = {
    title: "Documentazione per sviluppatori",
    subtitle: "Riferimento interno sull'architettura. Solo per amministratori.",
    loadError: "Non è possibile caricare la documentazione",
    freshness: {
        current: "Aggiornato",
        currentTip: "Aggiornato il {docDate}, contemporaneamente al codice descritto o in seguito.",
        suspect: "Da verificare con il codice",
        suspectTip: "Ultimo aggiornamento: {docDate}; il codice descritto è stato modificato il {sourceDate}. Il documento potrebbe essere ancora corretto: verificalo prima di farci affidamento.",
        unknown: "Data sconosciuta",
        unknownTip: "Non è disponibile la cronologia dei commit per questo documento o per il codice descritto.",
        staleAlertTitle: "Questo documento potrebbe non essere aggiornato rispetto al codice",
        staleAlert: "Ultimo aggiornamento: {docDate}; il codice descritto è stato modificato il {sourceDate}. Verifica il documento rispetto al codice sorgente prima di farci affidamento.",
    },
    loading: "Caricamento del documento…",
    onThisPage: "In questa pagina",
    selectDocument: "Seleziona un documento per iniziare.",
    mermaid: {
        renderError: "Non è possibile eseguire il rendering del diagramma. Al suo posto viene mostrato il codice sorgente.",
        rendering: "Rendering del diagramma in corso…",
        enablePan: "Attiva la modalità panoramica",
        disablePan: "Disattiva la modalità panoramica",
        panModeOnTitle: "Modalità panoramica attiva: trascina per spostare la vista",
        panModeOffTitle: "Modalità panoramica disattivata",
        zoomOut: "Riduci zoom",
        zoomIn: "Aumenta zoom",
        resetView: "Reimposta zoom e posizione",
        resetTitle: "Reimposta",
        diagram: "Diagramma",
    },
    index: {
        ariaLabel: "Indice della documentazione per sviluppatori",
        title: "Documentazione",
        documentOne: "{count} documento",
        documentMany: "{count} documenti",
        sectionOne: "{count} sezione",
        sectionMany: "{count} sezioni",
        tally: "{documents} in {sections}",
        searchPlaceholder: "Cerca nella documentazione",
        clearSearch: "Cancella la ricerca",
        loading: "Caricamento dell'indice della documentazione…",
        noMatches: "Nessun risultato.",
        matchOne: "{count} risultato",
        matchMany: "{count} risultati",
        firstResults: "primi {count}",
        freshnessTip: "Questo documento potrebbe non essere aggiornato rispetto al codice descritto",
    },
};

export default text;
