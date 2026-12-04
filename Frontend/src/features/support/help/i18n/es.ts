/** ⚠ Machine-drafted Spanish — needs native-speaker review before release. */
/** Spanish copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-es.md); human native sign-off pending. */
import type { HelpCorpusCopy } from "@/features/support/help/help.types";
import type { HelpText } from "./en-US";

const corpus: HelpCorpusCopy = [
    {
        id: "account-login",
        label: "Cuenta e inicio de sesión",
        description: "Contraseñas, inicio de sesión, sesiones y seguridad de la cuenta",
        articles: [
            {
                id: "lockout-policy",
                question: "¿Qué ocurre si escribo mal la contraseña demasiadas veces?",
                answer: "Después de varios intentos fallidos de inicio de sesión, tu cuenta se bloquea temporalmente. El bloqueo es progresivo: en cada ciclo posterior se reduce la cantidad de intentos permitidos y aumenta la espera antes de que puedas volver a intentarlo. Si agotas todos los ciclos de bloqueo, la cuenta deja de aceptar inicios de sesión y permanece así hasta que un administrador restablezca tu contraseña.",
                highlight: [
                    { phrase: "tu cuenta se bloquea temporalmente", tone: "key" },
                    { phrase: "en cada ciclo posterior se reduce la cantidad de intentos permitidos y aumenta la espera", tone: "key" },
                    { phrase: "hasta que un administrador restablezca tu contraseña", tone: "bad" },
                ],
                tags: ["contraseña", "bloqueo", "inicio de sesión", "cuenta bloqueada", "intentos fallidos", "bloqueado", "restablecer"],
            },
            {
                id: "lockout-escalation",
                question: "¿Cuánto dura el bloqueo de inicio de sesión y se vuelve más estricto cada vez?",
                answer: "Sí, se intensifica a propósito. El primer bloqueo es breve: esperas un poco y luego puedes intentarlo de nuevo. Pero cada vez que vuelves a quedar bloqueado, se endurecen dos cosas: tienes menos intentos antes del siguiente bloqueo y la espera antes de volver a intentarlo es más larga. Esto está diseñado para frenar a quien intenta adivinar tu contraseña y apenas incomodarte si solo te equivocaste al escribir una o dos veces. Si fallas en todas las etapas, la cuenta deja de aceptar inicios de sesión y solo un administrador puede reabrirla restableciendo tu contraseña; a partir de ese momento, esperar ya no sirve.",
                highlight: [
                    { phrase: "El primer bloqueo es breve", tone: "good" },
                    { phrase: "se endurecen dos cosas", tone: "key" },
                    { phrase: "la cuenta deja de aceptar inicios de sesión", tone: "bad" },
                ],
                tags: ["bloqueo", "escalada", "progresivo", "tiempo de espera", "reintento", "intentos"],
            },
            {
                id: "session-timeout",
                question: "¿Por qué se cerró mi sesión después de estar inactivo?",
                answer: "Tu sesión usa una credencial de acceso de corta duración que caduca después de unos treinta minutos. Cuando caduca, el servidor responde con una señal de sesión caducada y la aplicación te devuelve a la pantalla de inicio de sesión para que nadie pueda usar una sesión desatendida. Mientras estás activo, una credencial de mayor duración renueva discretamente la credencial corta en segundo plano, de modo que una sesión de trabajo normal continúa sin pedirte que vuelvas a iniciar sesión.",
                highlight: [
                    { phrase: "caduca después de unos treinta minutos", tone: "key" },
                    { phrase: "te devuelve a la pantalla de inicio de sesión", tone: "key" },
                    { phrase: "renueva discretamente la credencial corta en segundo plano", tone: "good" },
                ],
                tags: ["sesión", "tiempo de espera", "inactividad", "sesión cerrada", "caducidad", "token"],
            },
            {
                id: "credentials-safe",
                question: "¿Dónde se guarda mi contraseña y puede la página leer mi token de inicio de sesión?",
                answer: "Tu contraseña nunca se guarda en texto sin cifrar: solo se conserva un hash criptográfico unidireccional, así que ni siquiera un administrador puede recuperarla. Cuando inicias sesión correctamente, el servidor establece tu sesión en una cookie segura administrada por el navegador que el JavaScript de la página no puede leer. Por eso, un script que se ejecute en el navegador no puede extraer tu token de sesión, y la credencial se envía automáticamente con cada solicitud sin que la página la almacene.",
                highlight: [
                    { phrase: "nunca se guarda en texto sin cifrar", tone: "good" },
                    { phrase: "cookie segura administrada por el navegador que el JavaScript de la página no puede leer", tone: "good" },
                ],
                tags: ["contraseña", "hash", "cookie", "token", "seguridad", "credenciales", "httponly"],
            },
            {
                id: "wrong-password-message",
                question: "¿Por qué un nombre de usuario incorrecto muestra el mismo error que una contraseña incorrecta?",
                answer: "Es intencional. Un nombre de usuario desconocido y uno correcto con una contraseña incorrecta devuelven exactamente el mismo mensaje. Si la aplicación dijera «ese usuario no existe» en un caso y «contraseña incorrecta» en el otro, alguien podría probar el formulario de inicio de sesión para averiguar qué nombres de usuario existen. Devolver la misma respuesta en ambos casos mantiene privada esa información.",
                highlight: [{ phrase: "devuelven exactamente el mismo mensaje", tone: "key" }],
                tags: ["error", "credenciales no válidas", "nombre de usuario", "enumeración", "seguridad", "inicio de sesión"],
            },
        ],
    },
    {
        id: "getting-started",
        label: "Primeros pasos",
        description: "Una orientación rápida sobre la aplicación y dónde encontrar cada cosa",
        articles: [
            {
                id: "what-is-this",
                question: "¿Qué es esta aplicación?",
                answer: "Es una plantilla inicial: la estructura funcional de una aplicación web sobre la que puedes crear un producto real. Incluye los componentes que necesita toda aplicación seria y que nadie quiere reconstruir: inicio de sesión seguro, acceso basado en roles, un sistema de diseño adaptable a temas, registro de solicitudes, métricas en vivo, gestión de errores y una capa de base de datos. Las pantallas de ejemplo muestran cómo funciona cada componente.",
                highlight: [
                    { phrase: "una plantilla inicial", tone: "key" },
                    { phrase: "inicio de sesión seguro, acceso basado en roles, un sistema de diseño adaptable a temas, registro de solicitudes, métricas en vivo", tone: "key" },
                ],
                tags: ["primeros pasos", "plantilla", "descripción general", "introducción", "qué es"],
            },
            {
                id: "landing-pages",
                question: "¿Adónde llego al abrir la aplicación o después de iniciar sesión?",
                answer: "Al abrir la aplicación, llegas a la página pública de inicio, que presenta la plantilla e incluye una demostración de seguridad en vivo. Después de iniciar sesión, vas a tu Panel: una página de inicio personalizada que te saluda por tu nombre y muestra solo los accesos directos que tu rol puede utilizar. Si tu rol no tiene accesos directos disponibles, verás un estado vacío claro en lugar de marcadores de posición en blanco.",
                highlight: [
                    { phrase: "la página pública de inicio", tone: "key" },
                    { phrase: "tu Panel", tone: "key" },
                    { phrase: "muestra solo los accesos directos que tu rol puede utilizar", tone: "good" },
                ],
                tags: ["inicio", "panel", "página de destino", "primeros pasos", "navegación"],
            },
            {
                id: "find-help",
                question: "¿Cómo encuentro respuestas a preguntas como estas?",
                answer: "Hay dos formas. Este Centro de ayuda es la biblioteca completa: explora las categorías a la derecha o busca en el cuadro de arriba para ir directamente a una respuesta. En el resto de la aplicación hay un botón de ayuda flotante en la esquina inferior derecha: haz clic en él (o pulsa Ctrl+K) para buscar las mismas respuestas sin salir de la página actual.",
                highlight: [
                    { phrase: "busca en el cuadro de arriba", tone: "key" },
                    { phrase: "un botón de ayuda flotante en la esquina inferior derecha", tone: "key" },
                ],
                tags: ["ayuda", "búsqueda", "asistente", "primeros pasos", "soporte", "ctrl+k"],
            },
        ],
    },
    {
        id: "appearance",
        label: "Apariencia y personalización",
        description: "Modo claro u oscuro, paletas de acento, diseño y transparencia",
        articles: [
            {
                id: "dark-mode",
                question: "¿Cómo cambio entre el modo claro y el oscuro?",
                answer: "Abre el panel de personalización y elige un modo de esquema de color: Claro, Oscuro o Sistema. Sistema sigue las preferencias de tu sistema operativo y se actualiza al instante si cambias el sistema entre claro y oscuro. Tu elección se guarda en este dispositivo y se mantiene la próxima vez que vuelvas.",
                highlight: [
                    { phrase: "Claro, Oscuro o Sistema", tone: "key" },
                    { phrase: "Sistema sigue las preferencias de tu sistema operativo", tone: "good" },
                ],
                tags: ["modo oscuro", "modo claro", "tema", "apariencia", "sistema", "esquema de color"],
            },
            {
                id: "accent-palette",
                question: "¿Puedo cambiar los colores de acento de la aplicación?",
                answer: "Sí. Elige una de las paletas con nombre o un único color personalizado; la aplicación creará a partir de él un esquema completo a juego. En cuanto lo elijas, cambiarán todos los acentos de la aplicación —botones, enlaces, resaltados y gráficos— porque todos usan las mismas variables de color. El texto y los iconos seguirán siendo legibles con cualquier paleta, ya que la aplicación recalcula automáticamente el contraste tanto en modo claro como oscuro.",
                highlight: [
                    { phrase: "un único color personalizado; la aplicación creará a partir de él un esquema completo a juego", tone: "key" },
                    { phrase: "recalcula automáticamente el contraste", tone: "good" },
                ],
                tags: ["paleta", "acento", "color", "color personalizado", "apariencia", "tema"],
            },
            {
                id: "layout-transparency",
                question: "¿Para qué sirven las opciones de diseño y transparencia?",
                answer: "El diseño cambia la estructura de la aplicación entre una barra lateral a la izquierda y una barra de navegación superior; elige la que prefieras. La transparencia activa o desactiva los fondos esmerilados y desenfocados detrás de paneles y ventanas; al desactivarla, obtienes superficies lisas y opacas, que a algunas personas les resultan más tranquilas o rápidas en equipos antiguos. Ambas preferencias se guardan en este dispositivo.",
                highlight: [
                    { phrase: "una barra lateral a la izquierda y una barra de navegación superior", tone: "key" },
                    { phrase: "La transparencia activa o desactiva los fondos esmerilados y desenfocados", tone: "key" },
                ],
                tags: ["diseño", "barra lateral", "barra superior", "transparencia", "desenfoque", "apariencia"],
            },
            {
                id: "personalize-stored",
                question: "¿Se sincronizan mis ajustes de apariencia entre dispositivos?",
                answer: "No: la personalización es totalmente local. El modo, la paleta, el diseño y las opciones de transparencia se guardan solo en este navegador y nunca se envían al servidor. Por eso se cargan al instante y funcionan incluso antes de iniciar sesión, pero tendrás que volver a configurarlos en otro dispositivo o navegador.",
                highlight: [
                    { phrase: "se guardan solo en este navegador", tone: "key" },
                    { phrase: "nunca se envían al servidor", tone: "good" },
                ],
                tags: ["personalización", "sincronización", "local", "almacenamiento", "dispositivo", "ajustes"],
            },
        ],
    },
    {
        id: "version-history",
        label: "Historial de versiones",
        description: "Notas de versión, distintivo de versión y ciclo de publicación",
        articles: [
            {
                id: "where-changelog",
                question: "¿Dónde puedo ver los cambios entre versiones?",
                answer: "La página Historial de versiones muestra cada entrada de versión: fecha, número de versión, título y lista con viñetas de los cambios. Es pública, así que puedes leerla antes de iniciar sesión; el distintivo de versión que aparece en la aplicación procede de la entrada más reciente.",
                highlight: [
                    { phrase: "fecha, número de versión, título y lista con viñetas de los cambios", tone: "key" },
                    { phrase: "Es pública", tone: "good" },
                ],
                tags: ["registro de cambios", "versión", "notas de versión", "historial", "actualizaciones"],
            },
            {
                id: "version-badge",
                question: "¿Qué significa el distintivo de versión junto al nombre de la aplicación?",
                answer: "Muestra la versión actual y su etapa de publicación. Una versión avanza por una secuencia: desarrollo, alfa, beta, versión candidata y, finalmente, estable. El distintivo indica la etapa de la entrada publicada más reciente. Un distintivo anterior a estable indica que la compilación aún está madurando; uno estable significa que es una versión finalizada.",
                highlight: [
                    { phrase: "desarrollo, alfa, beta, versión candidata y, finalmente, estable", tone: "key" },
                    { phrase: "uno estable significa que es una versión finalizada", tone: "good" },
                ],
                tags: ["versión", "distintivo", "etapa", "estable", "beta", "ciclo de publicación", "semver"],
            },
        ],
    },
    {
        id: "money-currency",
        label: "Dinero y monedas",
        description: "Cómo se almacenan y presentan los importes y cómo mantener su exactitud",
        articles: [
            {
                id: "money-exact",
                question: "¿Por qué la aplicación trata el dinero con tanto cuidado?",
                answer: "Los números que usan habitualmente los equipos informáticos no pueden almacenar con exactitud muchos valores decimales; el ejemplo clásico es que 0.1 más 0.2 no es exactamente 0.3. Eso no es aceptable para el dinero, así que la aplicación conserva cada importe como un valor decimal exacto que nunca se redondea durante los cálculos. Los importes solo reciben formato al mostrarse; el valor exacto siempre se conserva internamente.",
                highlight: [
                    { phrase: "un valor decimal exacto que nunca se redondea durante los cálculos", tone: "good" },
                    { phrase: "el valor exacto siempre se conserva internamente", tone: "good" },
                ],
                tags: ["dinero", "moneda", "decimal", "redondeo", "exacto", "precisión"],
            },
            {
                id: "display-vs-stored",
                question: "¿Por qué un importe mostrado puede tener menos decimales que los que introduje?",
                answer: "Cada moneda tiene una escala de visualización: la cantidad de decimales que muestra en pantalla. La mayoría muestra dos; algunas no muestran ninguno (como el yen japonés) y unas pocas muestran tres. Esto solo afecta a la presentación. El valor almacenado mantiene toda su precisión, así que un importe que aparece con dos decimales recibe formato, no se redondea: el valor exacto permanece intacto.",
                highlight: [
                    { phrase: "la cantidad de decimales que muestra en pantalla", tone: "key" },
                    { phrase: "recibe formato, no se redondea", tone: "good" },
                ],
                tags: ["visualización", "decimales", "escala", "moneda", "formato", "redondeo"],
                detail: {
                    formula: {
                        label: "Importe mostrado",
                        text: "valor almacenado → formato según la escala de visualización de la moneda (el valor no cambia)",
                    },
                    defList: {
                        label: "Términos",
                        items: [
                            { name: "Valor almacenado", desc: "El importe exacto que se conserva internamente, con toda su precisión.", color: "purple" },
                            { name: "Escala de visualización", desc: "La cantidad de decimales que una moneda muestra en pantalla (0, 2 o 3).", color: "blue" },
                        ],
                    },
                    example: {
                        title: "Un importe que almacena más decimales de los que muestra",
                        variant: "info",
                        steps: [
                            { label: "Valor almacenado", value: "1500.5000" },
                            { label: "Escala de visualización de la moneda", value: "2 decimales" },
                        ],
                        result: "Se muestra como 1,500.50; el valor exacto no cambia",
                        exampleLabel: "Ejemplo",
                        resultLabel: "Resultado",
                    },
                    callout: {
                        variant: "info",
                        text: "{mark} Una moneda que muestra menos decimales solo recibe formato para facilitar la lectura.",
                        mark: "La visualización nunca redondea el valor almacenado.",
                    },
                },
            },
            {
                id: "money-inert",
                question: "¿Esta aplicación cobra dinero o tiene una billetera?",
                answer: "No. La capacidad monetaria es un conjunto de herramientas, no un producto. No hay billetera, libro mayor ni pantalla de pagos: solo los fundamentos decimales exactos sobre los que un proyecto podría crear una función monetaria. La maquinaria monetaria permanece completamente inactiva hasta que se configura una moneda base.",
                highlight: [
                    { phrase: "un conjunto de herramientas, no un producto", tone: "key" },
                    { phrase: "permanece completamente inactiva", tone: "good" },
                ],
                tags: ["dinero", "billetera", "pago", "capacidad", "moneda", "herramientas"],
            },
        ],
    },
    {
        id: "dashboard-home",
        label: "Panel e inicio",
        description: "La página pública de inicio y tu Panel después de iniciar sesión",
        articles: [
            {
                id: "home-vs-dashboard",
                question: "¿Cuál es la diferencia entre Inicio y el Panel?",
                answer: "Inicio es la página pública: cualquiera puede verla y presenta la plantilla mediante una demostración de seguridad en vivo. El Panel es la página a la que llega cada usuario después de iniciar sesión. Te saluda personalmente y muestra los accesos directos disponibles para tu rol, así que dos roles distintos ven dos paneles distintos.",
                highlight: [
                    { phrase: "Inicio es la página pública", tone: "key" },
                    { phrase: "El Panel es la página a la que llega cada usuario después de iniciar sesión", tone: "key" },
                ],
                tags: ["inicio", "panel", "destino", "público", "accesos directos"],
            },
            {
                id: "security-demo",
                question: "¿Qué es la demostración de seguridad en vivo de la página Inicio?",
                answer: "Es un panel que envía solicitudes maliciosas representativas al backend en ejecución y muestra si cada una se bloqueó. Es una demostración real, no una simulación: una prueba de que las capas de seguridad de la aplicación interceptan realmente los tipos de ataque que están diseñadas para detener.",
                highlight: [
                    { phrase: "envía solicitudes maliciosas representativas al backend en ejecución", tone: "key" },
                    { phrase: "Es una demostración real, no una simulación", tone: "good" },
                ],
                tags: ["demostración de seguridad", "inicio", "ataque", "bloqueo", "defensa", "en vivo"],
            },
            {
                id: "dashboard-shortcuts",
                question: "¿Por qué veo accesos directos distintos a los de mis colegas en el Panel?",
                answer: "Cada acceso directo declara qué roles pueden usarlo, y el Panel solo te muestra los que corresponden a tu rol. Un rol con más privilegios ve más accesos; uno básico ve menos. Este filtro es una comodidad además de las comprobaciones de acceso reales: el servidor sigue aplicando los permisos en cada solicitud, independientemente de lo que muestre el Panel.",
                highlight: [
                    { phrase: "solo te muestra los que corresponden a tu rol", tone: "key" },
                    { phrase: "el servidor sigue aplicando los permisos en cada solicitud", tone: "good" },
                ],
                tags: ["panel", "accesos directos", "rol", "permisos", "acceso"],
            },
        ],
    },
    {
        id: "errors-troubleshooting",
        label: "Errores y solución de problemas",
        description: "Qué significan las pantallas de error y cuándo se recarga toda la página",
        articles: [
            {
                id: "full-page-vs-inline",
                question: "¿Por qué algunos errores ocupan toda la pantalla y otros aparecen en su sitio?",
                answer: "La aplicación distingue dos tipos de fallo. Solo se muestra una pantalla completa cuando la vista actual realmente no puede continuar: tu sesión terminó, toda la aplicación está limitada por frecuencia o el servidor no responde. Los demás casos —un mensaje de validación, una denegación de permisos o un conflicto de registro— aparecen en línea donde estás trabajando, para que no pierdas un formulario a medio completar por un mensaje de validación.",
                highlight: [
                    { phrase: "Solo se muestra una pantalla completa cuando la vista actual realmente no puede continuar", tone: "key" },
                    { phrase: "aparecen en línea donde estás trabajando", tone: "good" },
                    { phrase: "no pierdas un formulario a medio completar", tone: "good" },
                ],
                tags: ["error", "página completa", "en línea", "pantalla", "validación", "solución de problemas"],
            },
            {
                id: "error-envelope",
                question: "¿Por qué los mensajes de error son coherentes y no muestran detalles técnicos sin procesar?",
                answer: "Todos los fallos del servidor pasan por un clasificador y vuelven con una forma única y predecible: estado, código estable, título y mensaje claro. El texto de la base de datos, la consulta y la traza de pila sin procesar permanecen en el registro del servidor, donde el personal operador puede consultarlos; tú solo ves la versión saneada y segura. Así se mantiene la información interna fuera del navegador y se proporciona al soporte un ID de solicitud para localizar el fallo exacto.",
                highlight: [
                    { phrase: "un clasificador", tone: "key" },
                    { phrase: "El texto de la base de datos, la consulta y la traza de pila sin procesar permanecen en el registro del servidor", tone: "good" },
                    { phrase: "un ID de solicitud para localizar el fallo exacto", tone: "key" },
                ],
                tags: ["error", "mensaje", "envoltorio", "ID de solicitud", "solución de problemas", "registro"],
            },
            {
                id: "what-to-do",
                question: "Me apareció un error, ¿qué hago?",
                answer: "Primero, lee el mensaje: la mayoría son avisos de validación o permisos que te indican exactamente qué corregir. Si la aplicación te devolvió a la pantalla de inicio de sesión, simplemente caducó tu sesión; vuelve a iniciar sesión y continúa. Si aparece una pantalla de servicio no disponible, espera un momento y vuelve a intentarlo; normalmente se resuelve sola. Si el problema persiste, anota el ID de solicitud que muestra el error y compártelo con tu administrador para que encuentre la línea correspondiente en el registro del servidor.",
                highlight: [
                    { phrase: "lee el mensaje", tone: "key" },
                    { phrase: "vuelve a iniciar sesión y continúa", tone: "good" },
                    { phrase: "anota el ID de solicitud", tone: "key" },
                ],
                tags: ["error", "solución de problemas", "qué hacer", "reintentar", "ID de solicitud", "soporte"],
            },
            {
                id: "server-outage-lock",
                question: "¿Por qué la página se atenúa, muestra «Redirigiendo en» y luego me redirige cuando el servidor no está disponible?",
                answer: "Es intencional. Mientras el mensaje superior indica que el servidor se está reiniciando o no se puede alcanzar, los botones, enlaces y campos de la página quedan en pausa: se ven atenuados y al hacer clic no ocurre nada, para que no rellenes un formulario que luego no se pueda guardar. Aún puedes leer y desplazarte; el mensaje superior, los avisos emergentes, el botón de modo claro/oscuro y la × para cerrar una ventana abierta siguen funcionando. Junto al mensaje, una cuenta regresiva («Redirigiendo en 57 s») llega hasta un minuto después de que comenzó el problema; al llegar a cero, aparece la pantalla «Servicio no disponible», que recuerda la página en la que estabas para que Continuar te devuelva a ella cuando se recupere el servidor. Si el servidor responde antes de que termine la cuenta regresiva, el mensaje indica «Conexión restablecida.» y todo vuelve a funcionar sin actualizar la página. La pausa es solo una ayuda visual: el servidor sigue comprobando cada solicitud por su cuenta.",
                highlight: [
                    { phrase: "Es intencional.", tone: "key" },
                    { phrase: "Aún puedes leer y desplazarte", tone: "good" },
                    { phrase: "hasta un minuto después de que comenzó el problema", tone: "key" },
                    { phrase: "Continuar te devuelva a ella cuando se recupere el servidor", tone: "good" },
                    { phrase: "todo vuelve a funcionar sin actualizar la página", tone: "good" },
                ],
                tags: ["atenuado", "desvanecido", "no se puede hacer clic", "en pausa", "bloqueado", "caída", "servidor no disponible", "redirección", "cuenta regresiva", "servicio no disponible", "en línea otra vez"],
            },
        ],
    },
    {
        id: "database-connection",
        label: "Base de datos y conexiones",
        description: "Cómo se conecta la aplicación a Oracle y administra los grupos de conexiones",
        articles: [
            {
                id: "how-db-works",
                question: "¿Cómo se conecta la aplicación a la base de datos?",
                answer: "La aplicación se comunica con Oracle mediante conexiones agrupadas: un conjunto administrado de conexiones listas para usar que las solicitudes toman prestadas y devuelven, en lugar de abrir una nueva cada vez. Los grupos de conexiones se crean de forma diferida al usarse por primera vez y se reconstruyen automáticamente con retroceso si la base de datos no está disponible temporalmente. Un supervisor de estado vigila cada grupo para detectar y recuperar fallos en vez de permitir que el servicio se degrade silenciosamente.",
                highlight: [
                    { phrase: "conexiones agrupadas", tone: "key" },
                    { phrase: "se crean de forma diferida al usarse por primera vez", tone: "key" },
                    { phrase: "Un supervisor de estado vigila cada grupo", tone: "good" },
                ],
                tags: ["base de datos", "oracle", "conexión", "grupo de conexiones", "estado", "retroceso"],
            },
            {
                id: "no-raw-sql",
                question: "¿Los desarrolladores escriben SQL sin procesar y está protegido frente a inyecciones?",
                answer: "Para el acceso normal a los datos no se escribe SQL sin procesar. La aplicación usa una capa de consultas que recibe solicitudes sencillas y estructuradas y las convierte en sentencias seguras; cada valor que pasas se envía como parámetro enlazado y cada nombre de tabla o columna se cita. Como no hay forma de concatenar un valor en una consulta, el ataque de inyección habitual no tiene una superficie que pueda aprovechar.",
                highlight: [
                    { phrase: "cada valor que pasas se envía como parámetro enlazado", tone: "good" },
                    { phrase: "el ataque de inyección habitual no tiene una superficie que pueda aprovechar", tone: "good" },
                ],
                tags: ["sql", "inyección", "seguro", "variable de enlace", "consulta", "base de datos", "seguridad"],
            },
            {
                id: "demo-mode",
                question: "¿La aplicación puede funcionar sin ninguna base de datos?",
                answer: "Sí. Hay un modo de demostración que sustituye la base de datos real por un almacén de datos de prueba en memoria. El mismo inicio de sesión, las mismas comprobaciones de contraseña y el mismo comportamiento funcionan sin cambios; solo se usan datos de prueba en lugar de Oracle. Es ideal para evaluar o mostrar la aplicación sin aprovisionar una base de datos.",
                highlight: [
                    { phrase: "sustituye la base de datos real por un almacén de datos de prueba en memoria", tone: "key" },
                    { phrase: "funcionan sin cambios", tone: "good" },
                ],
                tags: ["modo de demostración", "base de datos", "datos de prueba", "sin base de datos", "en memoria", "sin conexión"],
            },
        ],
    },
    {
        id: "mira-orm",
        label: "Mira ORM",
        description: "La capa de consultas de estilo documental sobre SQL de Oracle",
        articles: [
            {
                id: "what-is-mira",
                question: "¿Qué es la capa de consultas de estilo documental?",
                answer: "Es una capa de datos que permite que el código trabaje con la base de datos mediante comandos conocidos con forma de documento —buscar uno, actualizar uno, insertar uno— en lugar de escribir SQL a mano. En segundo plano, traduce cada comando a una sentencia de Oracle correcta y parametrizada. Los desarrolladores obtienen una interfaz cómoda y legible; la base de datos sigue recibiendo SQL correcto y seguro.",
                highlight: [
                    { phrase: "comandos conocidos con forma de documento", tone: "key" },
                    { phrase: "traduce cada comando a una sentencia de Oracle correcta y parametrizada", tone: "good" },
                ],
                tags: ["orm", "mira", "consulta", "documento", "estilo MongoDB", "base de datos"],
            },
            {
                id: "lazy-cursor",
                question: "¿Cuándo se ejecuta realmente una consulta?",
                answer: "Las consultas son diferidas. Describir una consulta —qué registros buscar, cómo ordenarlos y cuántos obtener— no hace nada por sí solo. La base de datos solo se consulta cuando solicitas el resultado, en el paso terminal que realmente lo obtiene. Así puedes componer una consulta por etapas sin realizar una solicitud a la base de datos hasta que realmente necesitas los datos.",
                highlight: [
                    { phrase: "Las consultas son diferidas", tone: "key" },
                    { phrase: "La base de datos solo se consulta cuando solicitas el resultado", tone: "good" },
                ],
                tags: ["consulta", "diferido", "cursor", "orm", "mira", "rendimiento"],
            },
            {
                id: "advanced-unused",
                question: "¿La aplicación aprovecha todas las capacidades de esta capa de datos?",
                answer: "Solo una parte. Las propias pantallas de la plantilla usan operaciones sencillas de lectura y escritura en un único grupo de conexiones. Las capacidades más avanzadas —canalizaciones de agregación, combinaciones entre tablas, funciones de ventana y consultas jerárquicas— están incluidas y listas, aunque todavía no se usan; están disponibles cuando un proyecto las necesite.",
                highlight: [
                    { phrase: "Solo una parte", tone: "key" },
                    { phrase: "están incluidas y listas, aunque todavía no se usan", tone: "good" },
                ],
                tags: ["orm", "mira", "agregación", "combinaciones", "avanzado", "sin usar", "capacidad"],
            },
        ],
    },
    {
        id: "caching",
        label: "Caché",
        description: "Cómo se guardan las lecturas en caché y se mantienen actualizadas",
        articles: [
            {
                id: "how-cache-works",
                question: "¿Cómo funciona la caché en esta aplicación?",
                answer: "El backend mantiene una caché en el proceso: algunas solicitudes de lectura se guardan durante poco tiempo, de modo que una solicitud repetida puede responderse desde la memoria en lugar de consultar otra vez la base de datos. Cada área en caché pertenece a un almacén con nombre y sus propios ajustes. No hay un servidor de caché externo: la caché está dentro de la aplicación en ejecución.",
                highlight: [
                    { phrase: "una caché en el proceso", tone: "key" },
                    { phrase: "responderse desde la memoria en lugar de consultar otra vez la base de datos", tone: "good" },
                ],
                tags: ["caché", "almacenamiento en caché", "rendimiento", "lectura", "almacén", "memoria"],
            },
            {
                id: "cache-invalidation",
                question: "¿Cómo evita la aplicación servir datos obsoletos de la caché después de un cambio?",
                answer: "La parte difícil de la caché no es guardar datos, sino saber cuándo descartarlos. Cuando una solicitud cambia datos, la aplicación borra las entradas de caché afectadas para que la siguiente lectura las vuelva a crear desde el origen. Si la aplicación se ejecuta en varios procesos de trabajo, la invalidación de un proceso se retransmite a los demás, así que ninguno sigue sirviendo una copia antigua después de un cambio.",
                highlight: [
                    { phrase: "borra las entradas de caché afectadas", tone: "key" },
                    { phrase: "se retransmite a los demás", tone: "good" },
                    { phrase: "ninguno sigue sirviendo una copia antigua", tone: "good" },
                ],
                tags: ["caché", "invalidación", "obsoleto", "actualizado", "procesos de trabajo", "clúster"],
            },
            {
                id: "cache-stampede",
                question: "¿Qué pasa si muchas solicitudes no encuentran el dato en caché al mismo tiempo?",
                answer: "La aplicación las agrupa. Si varias solicitudes piden a la vez los mismos datos que no están en caché, solo una realiza el trabajo costoso; las demás esperan y comparten ese único resultado. Así se evita que una ráfaga de solicitudes idénticas golpee a la vez la base de datos para obtener el mismo valor.",
                highlight: [
                    { phrase: "solo una realiza el trabajo costoso", tone: "good" },
                    { phrase: "las demás esperan y comparten ese único resultado", tone: "good" },
                ],
                tags: ["caché", "avalancha", "vuelo único", "agrupar", "concurrencia", "rendimiento"],
            },
        ],
    },
    {
        id: "cors-setup",
        label: "Configuración de CORS",
        description: "Qué orígenes pueden llamar a la API y por qué",
        articles: [
            {
                id: "what-is-cors",
                question: "¿Qué es CORS y por qué lo aplica la aplicación?",
                answer: "CORS controla qué sitios web pueden enviar solicitudes a esta API desde un navegador. De forma predeterminada, el navegador bloquea que una página de un sitio llame a una API de otro; la aplicación declara una lista explícita de orígenes de confianza para que solo tu propio frontend pueda comunicarse con la API. Una solicitud de un origen no incluido se rechaza antes de llegar a la lógica de la aplicación.",
                highlight: [
                    { phrase: "qué sitios web pueden enviar solicitudes", tone: "key" },
                    { phrase: "una lista explícita de orígenes de confianza", tone: "good" },
                    { phrase: "se rechaza antes de llegar a la lógica de la aplicación", tone: "good" },
                ],
                tags: ["cors", "origen", "lista permitida", "entre orígenes", "navegador", "seguridad"],
            },
            {
                id: "configure-cors",
                question: "¿Dónde configuro los orígenes permitidos?",
                answer: "Los orígenes permitidos se configuran, no se codifican en el programa, así que añadir una nueva dirección del frontend es un cambio de entorno y no de código. Si despliegas el frontend en un dominio nuevo y se bloquean las solicitudes, casi siempre se soluciona añadiendo ese dominio al ajuste de orígenes permitidos.",
                highlight: [
                    { phrase: "se configuran, no se codifican en el programa", tone: "key" },
                    { phrase: "se soluciona añadiendo ese dominio al ajuste de orígenes permitidos", tone: "good" },
                ],
                tags: ["cors", "configuración", "origen", "dominio", "bloqueado", "inicio", "entorno"],
            },
        ],
    },
    {
        id: "request-lifecycle",
        label: "Ciclo de vida de las solicitudes",
        description: "Las comprobaciones ordenadas que atraviesa cada solicitud",
        articles: [
            {
                id: "middleware-chain",
                question: "¿Qué ocurre con una solicitud desde que llega hasta que se procesa?",
                answer: "Cada solicitud atraviesa una secuencia fija y ordenada de comprobaciones antes de que cualquier función la vea. En orden, pasa por encabezados de seguridad, un filtro de seguridad, la asignación de un ID de solicitud, el análisis del cuerpo, la medición del tiempo de respuesta, la compresión, las comprobaciones entre orígenes, el análisis de cookies, la protección frente a solicitudes entre sitios y la limitación de frecuencia. Solo una solicitud que supera todas llega a la ruta que realiza el trabajo.",
                highlight: [
                    { phrase: "una secuencia fija y ordenada de comprobaciones", tone: "key" },
                    { phrase: "Solo una solicitud que supera todas llega a la ruta", tone: "good" },
                ],
                tags: ["middleware", "solicitud", "ciclo de vida", "cadena", "orden", "canalización"],
            },
            {
                id: "order-matters",
                question: "¿Por qué importa el orden de esas comprobaciones?",
                answer: "Porque cada paso depende de los anteriores. Los encabezados de seguridad van primero para aplicarse a todo. El ID de solicitud se asigna pronto para que cada paso posterior y cada línea del registro puedan vincularse con esa solicitud. El cuerpo debe analizarse antes de que algo intente leerlo. El orden es deliberado y fijo: cambiarlo rompería las garantías en las que se basa cada paso.",
                highlight: [
                    { phrase: "cada paso depende de los anteriores", tone: "key" },
                    { phrase: "El orden es deliberado y fijo", tone: "good" },
                ],
                tags: ["middleware", "orden", "secuencia", "ID de solicitud", "ciclo de vida", "dependencia"],
            },
            {
                id: "error-catch-all",
                question: "¿Qué captura una solicitud que no coincide con ninguna ruta o que produce un error?",
                answer: "Al final de la cadena hay dos controladores. Lo que no coincide con ninguna ruta llega a un controlador de «no encontrado»; lo que lanza un error o falla llega a un único controlador global de errores, que lo convierte en la respuesta de error estándar de la aplicación. Se montan al final deliberadamente, porque un controlador de errores solo puede capturar lo que se registró antes que él.",
                highlight: [
                    { phrase: "un controlador de «no encontrado»", tone: "key" },
                    { phrase: "un único controlador global de errores", tone: "key" },
                    { phrase: "Se montan al final deliberadamente", tone: "good" },
                ],
                tags: ["error", "404", "no encontrado", "controlador", "middleware", "ciclo de vida"],
            },
        ],
    },
    {
        id: "boot-config-build",
        label: "Inicio, configuración y compilación",
        description: "Cómo se inicia el servidor, valida la configuración y se empaqueta",
        articles: [
            {
                id: "boot-guard",
                question: "¿Qué es la protección de inicio que se ejecuta al arrancar?",
                answer: "Cuando se inicia el servidor, valida su configuración antes de hacer cualquier otra cosa. La protección de inicio comprueba que todos los secretos obligatorios estén presentes, tengan la longitud suficiente y no sigan siendo valores de marcador de posición de plantilla. En producción, si falta algo o no es seguro, el proceso se niega a iniciarse en vez de arrancar en un estado inseguro: es una comprobación de fallo cerrado que convierte una configuración incorrecta en un error de inicio visible y no en una vulnerabilidad silenciosa.",
                highlight: [
                    { phrase: "valida su configuración antes de hacer cualquier otra cosa", tone: "key" },
                    { phrase: "el proceso se niega a iniciarse en vez de arrancar en un estado inseguro", tone: "good" },
                    { phrase: "fallo cerrado", tone: "key" },
                ],
                tags: ["inicio", "arranque", "configuración", "secretos", "validación", "fallo cerrado"],
            },
            {
                id: "clustering",
                question: "¿El servidor se ejecuta en uno o varios procesos?",
                answer: "Puede ejecutarse como un clúster de procesos de trabajo para aprovechar más de un núcleo de CPU o como un único proceso de trabajo. En un clúster, se elige un proceso de trabajo como líder de las tareas programadas para que una tarea periódica no se ejecute varias veces. Si un proceso de trabajo falla, se reemplaza; el cierre es ordenado y permite que terminen las solicitudes en curso antes de salir.",
                highlight: [
                    { phrase: "un clúster de procesos de trabajo", tone: "key" },
                    { phrase: "se elige un proceso de trabajo como líder de las tareas programadas", tone: "good" },
                    { phrase: "el cierre es ordenado", tone: "good" },
                ],
                tags: ["clúster", "procesos de trabajo", "proceso", "líder", "cierre", "inicio"],
            },
            {
                id: "pkg-build",
                question: "¿Cómo se empaqueta el backend para desplegarlo?",
                answer: "El backend puede compilarse en un único ejecutable autónomo, de modo que se ejecute en el equipo de destino sin instalar un entorno de ejecución aparte. Durante la compilación, algunos componentes nativos que no se pueden incluir en ese paquete se copian junto al ejecutable para que este los encuentre en tiempo de ejecución. La configuración se lee desde un archivo junto al ejecutable, así que la aplicación funciona independientemente de la carpeta desde la que se inicie.",
                highlight: [
                    { phrase: "un único ejecutable autónomo", tone: "key" },
                    { phrase: "se lee desde un archivo junto al ejecutable", tone: "good" },
                ],
                tags: ["compilación", "bun", "ejecutable", "despliegue", "paquete", "nativo"],
            },
        ],
    },
    {
        id: "logging-audit",
        label: "Registro y auditoría",
        description: "Los dos registros que genera cada solicitud y cómo consultarlos",
        roleGroup: "Sistema",
        articles: [
            {
                id: "two-records",
                question: "¿Qué registra la aplicación sobre cada solicitud?",
                answer: "Cada solicitud genera dos registros independientes. El primero es un conjunto de líneas de registro de texto sin formato en el disco, agrupadas por nivel de gravedad y marcadas con fecha y hora, equipo, proceso e ID de correlación de la solicitud. El segundo es una fila estructurada en una tabla de auditoría con el método, el punto de conexión, el estado, la duración, la dirección del cliente y quién la realizó. La fila de auditoría se escribe después de enviar la respuesta, así que el registro no ralentiza al usuario.",
                highlight: [
                    { phrase: "dos registros independientes", tone: "key" },
                    { phrase: "líneas de registro de texto sin formato en el disco", tone: "key" },
                    { phrase: "una fila estructurada en una tabla de auditoría", tone: "key" },
                ],
                tags: ["registro", "auditoría", "log", "registro de actividad", "solicitud", "traza"],
            },
            {
                id: "request-id-trace",
                question: "¿Cómo puedo rastrear todo lo que hizo una sola solicitud?",
                answer: "Mediante su ID de solicitud. Cada solicitud recibe un ID único al llegar; se añade a la respuesta, se incluye en cada línea de registro que genera y se guarda en su fila de auditoría. Con una fila de auditoría puedes recuperar todas las líneas de registro de esa solicitud: un solo ID reúne toda la historia, que es precisamente el objetivo del diseño.",
                highlight: [
                    { phrase: "Mediante su ID de solicitud", tone: "key" },
                    { phrase: "un solo ID reúne toda la historia", tone: "good" },
                ],
                tags: ["ID de solicitud", "traza", "correlación", "registro", "auditoría", "depuración"],
            },
            {
                id: "redaction",
                question: "¿Se excluyen de los registros los valores sensibles?",
                answer: "Sí: las credenciales y los datos personales se ocultan antes de escribir cualquier cosa. Hay deliberadamente dos listas de ocultación: las líneas de registro eliminan tanto las credenciales como los datos personales, mientras que el registro de auditoría usa una lista más acotada que solo elimina credenciales, porque esa columna de auditoría es una prueba forense y ocultar demasiado en ella destruiría silenciosamente detalles necesarios para una investigación posterior.",
                highlight: [
                    { phrase: "las credenciales y los datos personales se ocultan antes de escribir cualquier cosa", tone: "good" },
                    { phrase: "dos listas de ocultación", tone: "key" },
                ],
                tags: ["ocultación", "sensible", "credenciales", "privacidad", "registro", "auditoría"],
            },
            {
                id: "browse-logs",
                question: "¿Dónde puedo consultar los registros y las entradas de auditoría?",
                answer: "En la página Registros y observabilidad, cuyo acceso está restringido al rol más alto. Su sección Registros de auditoría tiene dos vistas: una consulta el historial de auditoría respaldado por la base de datos, con estadísticas, una tabla filtrable y una traza por solicitud; la otra consulta los archivos de registro del disco por nivel de gravedad y ofrece una vista en vivo que transmite nuevas líneas a medida que se escriben.",
                highlight: [
                    { phrase: "la página Registros y observabilidad", tone: "key" },
                    { phrase: "una vista en vivo que transmite nuevas líneas a medida que se escriben", tone: "good" },
                ],
                tags: ["registros", "consulta", "historial de auditoría", "vista en vivo", "observabilidad", "registro"],
            },
        ],
    },
    {
        id: "metrics-observability",
        label: "Métricas y observabilidad",
        description: "Panel de métricas en vivo, señales doradas y alertas",
        roleGroup: "Sistema",
        articles: [
            {
                id: "how-metrics-work",
                question: "¿Cómo mide la aplicación su propio rendimiento?",
                answer: "Se mide sin herramientas de supervisión externas. La aplicación mantiene un registro continuo de cuánto tarda cada ruta, cuántas solicitudes atiende y con qué frecuencia fallan, además de comprobaciones de estado en segundo plano. Registrar una solicitud tiene un costo bajo: las cifras solo se ordenan y resumen cuando abres el panel para consultarlas.",
                highlight: [
                    { phrase: "sin herramientas de supervisión externas", tone: "key" },
                    { phrase: "cuánto tarda cada ruta, cuántas solicitudes atiende y con qué frecuencia fallan", tone: "key" },
                ],
                tags: ["métricas", "observabilidad", "rendimiento", "supervisión", "panel", "telemetría"],
            },
            {
                id: "golden-signals",
                question: "¿Cómo interpreto el panel de métricas?",
                answer: "Los indicadores de la vista general muestran las cuatro señales doradas de un servicio en buen estado. Latencia es cuánto tardan las solicitudes, medida en percentiles altos para que los casos atípicamente lentos no queden ocultos por el promedio. Tráfico es la cantidad de solicitudes atendidas. Errores es la proporción que falla. Saturación indica el grado de ocupación del sistema: memoria, retraso del bucle de eventos y uso del grupo de conexiones de la base de datos. El desglose por ruta de abajo permite localizar exactamente qué punto de conexión va lento o genera errores.",
                highlight: [
                    { phrase: "las cuatro señales doradas", tone: "key" },
                    { phrase: "Latencia", tone: "key" },
                    { phrase: "Tráfico", tone: "key" },
                    { phrase: "Errores", tone: "key" },
                    { phrase: "Saturación", tone: "key" },
                ],
                tags: ["métricas", "panel", "señales doradas", "latencia", "tráfico", "errores", "saturación"],
                detail: {
                    defList: {
                        label: "Las cuatro señales doradas",
                        items: [
                            { name: "Latencia", desc: "Cuánto tardan las solicitudes, medida en percentiles altos para mostrar los casos atípicamente lentos.", color: "blue" },
                            { name: "Tráfico", desc: "Cuántas solicitudes está atendiendo actualmente la aplicación.", color: "purple" },
                            { name: "Errores", desc: "La proporción de solicitudes que fallan con un error del servidor.", color: "red" },
                            { name: "Saturación", desc: "El grado de ocupación del sistema: memoria, retraso del bucle de eventos y uso del grupo de conexiones de la base de datos.", color: "orange" },
                        ],
                    },
                    callout: {
                        variant: "info",
                        text: "Empieza por los indicadores para obtener una visión general del estado y luego usa {mark} para localizar el punto de conexión concreto detrás de una señal deficiente.",
                        mark: "el desglose por ruta",
                    },
                },
            },
            {
                id: "alerts",
                question: "¿Cómo funcionan las alertas de métricas y por qué no envían avisos en exceso?",
                answer: "Se evalúa un conjunto de reglas frente a las mediciones más recientes para determinar si algo no está bien. Las notificaciones se envían solo cuando hay transiciones —cuando una alerta se activa, aumenta de nivel o se resuelve—, no en cada comprobación. De lo contrario, un problema persistente que se consulta cada minuto generaría la misma alerta una y otra vez; registrar solo los cambios mantiene útiles las notificaciones.",
                highlight: [
                    { phrase: "Las notificaciones se envían solo cuando hay transiciones", tone: "good" },
                    { phrase: "registrar solo los cambios mantiene útiles las notificaciones", tone: "good" },
                ],
                tags: ["alertas", "métricas", "notificación", "transición", "reglas", "observabilidad"],
            },
            {
                id: "frontend-telemetry",
                question: "¿La aplicación también mide la experiencia en el navegador?",
                answer: "Sí. El frontend recopila mediciones del rendimiento web —cuánto tarda la página en poder usarse y cuán estable es— junto con los errores no capturados, y las envía a la aplicación. Estos informes se permiten deliberadamente incluso antes de iniciar sesión, porque el objetivo es medir también la página de inicio de sesión, que todos ven primero.",
                highlight: [
                    { phrase: "mediciones del rendimiento web", tone: "key" },
                    { phrase: "se permiten deliberadamente incluso antes de iniciar sesión", tone: "good" },
                ],
                tags: ["frontend", "telemetría", "métricas web esenciales", "rendimiento", "navegador", "métricas"],
            },
        ],
    },
    {
        id: "admin-management",
        label: "Gestión de administradores y RBAC",
        description: "Cuentas privilegiadas, roles y control de acceso",
        roleGroup: "Sistema",
        articles: [
            {
                id: "roles",
                question: "¿Qué roles existen y qué puede hacer cada uno?",
                answer: "Las cuentas privilegiadas tienen uno de tres roles: básico, administrador y superadministrador. El acceso no se define en una tabla fija de permisos; cada acción protegida especifica su propia regla según el rol. En general, los administradores pueden gestionar las funciones del día a día y los superadministradores también pueden acceder a áreas sensibles como los registros, las métricas y la administración de cuentas.",
                highlight: [
                    { phrase: "uno de tres roles", tone: "key" },
                    { phrase: "cada acción protegida especifica su propia regla según el rol", tone: "key" },
                ],
                tags: ["rbac", "roles", "administrador", "superadministrador", "control de acceso", "permisos"],
            },
            {
                id: "tamper-evident",
                question: "¿Cómo sabe la aplicación que una fila de cuenta no se editó directamente en la base de datos?",
                answer: "Cada cuenta privilegiada lleva una firma criptográfica de sus campos clave. Antes de cambiar una cuenta, la aplicación vuelve a calcular esa firma y rechaza la operación si no coincide; por eso, una fila editada directamente en la base de datos no se puede actualizar, eliminar ni desactivar hasta reparar su firma. Después de cada cambio legítimo, se vuelve a firmar la fila para mantener la protección.",
                highlight: [
                    { phrase: "una firma criptográfica de sus campos clave", tone: "key" },
                    { phrase: "rechaza la operación si no coincide", tone: "good" },
                    { phrase: "una fila editada directamente en la base de datos no se puede actualizar, eliminar ni desactivar", tone: "good" },
                ],
                tags: ["firma", "manipulación", "integridad", "cuenta", "rbac", "seguridad"],
            },
            {
                id: "safety-guards",
                question: "¿Qué impide que un administrador deje a todos sin acceso?",
                answer: "Hay dos protecciones. Antes de eliminar o desactivar una cuenta, la aplicación cuenta los superadministradores activos restantes y rechaza la acción si con ella no quedaría ninguno: nunca se puede eliminar al último superadministrador. Además, nunca se puede establecer una contraseña nueva como la contraseña predeterminada conocida de restablecimiento, así que el marcador de posición no puede convertirse silenciosamente en una credencial válida.",
                highlight: [
                    { phrase: "nunca se puede eliminar al último superadministrador", tone: "good" },
                    { phrase: "nunca se puede establecer una contraseña nueva como la contraseña predeterminada conocida de restablecimiento", tone: "good" },
                ],
                tags: ["protección", "último administrador", "salvaguarda", "contraseña predeterminada", "rbac", "bloqueo"],
            },
            {
                id: "provisioning",
                question: "¿Cómo se crean nuevas cuentas privilegiadas?",
                answer: "Solo desde la pantalla de administración de cuentas: no hay registro público. Un administrador existente aprovisiona cada cuenta, asigna su rol y puede restablecer contraseñas, reparar una firma dañada o desactivar una cuenta desde la misma lista, donde se muestran de un vistazo el rol, el estado activo y la integridad de cada fila.",
                highlight: [
                    { phrase: "no hay registro público", tone: "good" },
                    { phrase: "Un administrador existente aprovisiona cada cuenta", tone: "key" },
                ],
                tags: ["aprovisionamiento", "crear cuenta", "administrador", "registro", "lista", "rbac"],
            },
        ],
    },
];

const es: HelpText = {
    header: {
        titleLead: "Centro de ",
        titleAccent: "ayuda",
        subtitle: "Encuentra respuestas a preguntas frecuentes sobre CATHERINE",
    },
    footer: {
        prompt: "¿No encuentras lo que buscas?",
        contact: "Ponte en contacto con el administrador del sistema para obtener más ayuda.",
    },
    body: {
        nav: {
            landmark: "Categorías de ayuda",
            heading: "Categorías",
            searchPlaceholder: "Buscar en la ayuda…",
            allCategories: "Todas las categorías",
            articleOne: "{count} artículo",
            articleMany: "{count} artículos",
            categoryOne: "{count} categoría",
            categoryMany: "{count} categorías",
            tierAdmin: "Administrador",
            tierSuperAdmin: "Superadministrador",
            roleScoped: "Según el rol",
        },
        panel: {
            empty: "No hay artículos disponibles.",
            noResults: "No encontramos nada para «{query}».",
            didYouMean: "¿Quisiste decir",
            clearFilters: "Borrar filtros",
            resultOne: "{count} resultado para «{query}»",
            resultMany: "{count} resultados para «{query}»",
        },
    },
    corpus,
};

export default es;
