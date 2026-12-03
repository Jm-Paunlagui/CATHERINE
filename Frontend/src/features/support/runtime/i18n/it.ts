/** ⚠ Machine-drafted Italian — needs native review before release. */
import type { RuntimeText } from "./en-US";

const text: RuntimeText = {
    title: "Runtime",
    subtitle: "Come il server pianifica le attività, esegue i backup, si protegge e si arresta — rappresentato anche dalla simulazione del server. Solo per i superamministratori.",
    noun: "mappa del runtime",
    hook: {
        forbidden: "La mappa del runtime è disponibile solo per i superamministratori.",
        loadError: "Impossibile caricare la mappa del runtime.",
    },
    systemMap: {
        header: {
            nodesCount: "{count} nodi",
            edgesCount: "{count} archi",
            flowsCount: "{count} flussi",
            endpointsCount: "{count} endpoint",
            verified: "Verificata il {date}",
            verifiedTitle: "Data dell'ultimo controllo della mappa rispetto al codice",
            downloadJson: "Scarica JSON",
            downloadJsonTitle: "Nodi, archi e flussi in formato JSON — per agenti IA e strumenti",
            loadErrorTitle: "Impossibile caricare {noun}",
            loading: "Caricamento di {noun}…",
            diagram: "Diagramma",
            diagramFallback: "Sistema",
            rail: "Flussi e dettagli",
            flowsTab: "Flussi",
            detailsTab: "Dettagli",
        },
        canvas: {
            searchPlaceholder: "Cerca nodi, file, endpoint…",
            zoomOut: "Riduci zoom",
            zoomIn: "Aumenta zoom",
            fitAll: "Adatta",
            fitAllTitle: "Adatta tutti i nodi al diagramma",
            clear: "Cancella",
            clearTitle: "Cancella la selezione (Esc)",
            layers: "Livelli",
        },
        flow: {
            chooseFlow: "Scegli un flusso per evidenziarne il percorso nel diagramma, poi procedi passo per passo.",
            stepsCount: "{count} passaggi",
            allFlows: "Tutti i flussi",
            refTitle: "Dove viene testato questo flusso",
            previousStep: "Passaggio precedente",
            previousStepTitle: "Passaggio precedente (←)",
            nextStep: "Passaggio successivo",
            nextStepTitle: "Passaggio successivo (→)",
            play: "Avvia",
            pause: "Pausa",
            playPauseTitle: "Avvia / metti in pausa (Spazio)",
            stepPosition: "Passaggio {current} / {total}",
            showPath: "Mostra percorso",
            stepsAria: "{flow} — passaggi",
        },
        details: {
            instructions: "Fai clic su un nodo per visualizzarne il ruolo, i file, gli endpoint, le connessioni e i flussi a cui partecipa.",
            files: "File",
            endpointsCount: "Endpoint ({count})",
            inFlows: "Nei flussi",
            outgoingCount: "In uscita ({count})",
            incomingCount: "In entrata ({count})",
            none: "Nessuno",
        },
    },
};

export default text;
