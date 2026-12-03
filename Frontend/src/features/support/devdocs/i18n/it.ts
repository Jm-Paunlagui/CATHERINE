/** ⚠ Machine-drafted Italian — needs native review before release. */
import type { DevDocsText } from "./en-US";

const text: DevDocsText = {
    title: "Documentazione per sviluppatori",
    subtitle: "Riferimento interno sull'architettura. Solo per gli amministratori.",
    loadError: "Impossibile caricare la documentazione",
    freshness: {
        current: "Aggiornato",
        currentTip: "Aggiornato il {docDate}, nello stesso momento o dopo il codice descritto.",
        suspect: "Verificare con il codice",
        suspectTip: "Ultimo aggiornamento: {docDate}; il codice descritto è stato modificato il {sourceDate}. Il documento potrebbe essere ancora corretto: verificalo prima di farci affidamento.",
        unknown: "Datazione sconosciuta",
        unknownTip: "Non è disponibile la cronologia dei commit per questo documento o per il codice descritto.",
        staleAlertTitle: "Questo documento potrebbe non essere aggiornato rispetto al codice",
        staleAlert: "Ultimo aggiornamento: {docDate}; il codice descritto è stato modificato il {sourceDate}. Verifica il documento rispetto al codice sorgente prima di farci affidamento.",
    },
    loading: "Caricamento del documento…",
    onThisPage: "In questa pagina",
    selectDocument: "Seleziona un documento per iniziare.",
    mermaid: {
        renderError: "Impossibile visualizzare il diagramma. Ne viene mostrato il codice sorgente.",
        rendering: "Visualizzazione del diagramma…",
        enablePan: "Attiva la modalità panoramica",
        disablePan: "Disattiva la modalità panoramica",
        panModeOnTitle: "Modalità panoramica attiva — trascina per spostarti",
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
