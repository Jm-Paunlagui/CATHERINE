/** ⚠ Machine-drafted Spanish — needs native review before release. */
/** Spanish copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-es.md); human native sign-off pending. */
import type { RuntimeText } from "./en-US";

const text: RuntimeText = {
    title: "Tiempo de ejecución",
    subtitle: "Cómo el servidor programa tareas, realiza copias de seguridad, se protege y se apaga, tal como lo reproduce la simulación del servidor. Solo para superadministradores.",
    noun: "mapa del entorno de ejecución",
    hook: {
        forbidden: "El mapa del entorno de ejecución solo está disponible para superadministradores.",
        loadError: "No se pudo cargar el mapa del entorno de ejecución.",
    },
    systemMap: {
        header: {
            nodesCount: "{count} nodos",
            edgesCount: "{count} conexiones",
            flowsCount: "{count} flujos",
            endpointsCount: "{count} puntos de conexión",
            verified: "Verificado el {date}",
            verifiedTitle: "Fecha en que se comprobó por última vez el mapa con el código",
            downloadJson: "Descargar JSON",
            downloadJsonTitle: "Nodos, conexiones y flujos en JSON, para agentes de IA y herramientas",
            loadErrorTitle: "No se pudo cargar el {noun}",
            loading: "Cargando {noun}…",
            diagram: "Diagrama",
            diagramFallback: "Sistema",
            rail: "Flujos y detalles",
            flowsTab: "Flujos",
            detailsTab: "Detalles",
        },
        canvas: {
            searchPlaceholder: "Buscar nodos, archivos, puntos de conexión…",
            zoomOut: "Alejar",
            zoomIn: "Acercar",
            fitAll: "Ajustar",
            fitAllTitle: "Ajustar todos los nodos al diagrama",
            clear: "Borrar",
            clearTitle: "Borrar selección (Esc)",
            layers: "Capas",
        },
        flow: {
            chooseFlow: "Elige un flujo para resaltar su recorrido en el diagrama y luego avanza paso a paso.",
            stepsCount: "{count} pasos",
            allFlows: "Todos los flujos",
            refTitle: "Dónde se prueba este flujo",
            previousStep: "Paso anterior",
            previousStepTitle: "Paso anterior (←)",
            nextStep: "Paso siguiente",
            nextStepTitle: "Paso siguiente (→)",
            play: "Reproducir",
            pause: "Pausar",
            playPauseTitle: "Reproducir / pausar (Espacio)",
            stepPosition: "Paso {current} / {total}",
            showPath: "Mostrar recorrido",
            stepsAria: "{flow} — pasos",
        },
        details: {
            instructions: "Haz clic en cualquier nodo para ver su función, archivos, puntos de conexión, conexiones y los flujos en los que participa.",
            files: "Archivos",
            endpointsCount: "Puntos de conexión ({count})",
            inFlows: "En flujos",
            outgoingCount: "Salientes ({count})",
            incomingCount: "Entrantes ({count})",
            none: "Ninguno",
        },
    },
};

export default text;
