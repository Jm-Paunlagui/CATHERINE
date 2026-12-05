/** ⚠ Machine-drafted Spanish — needs native-speaker review before release. */
/** Spanish copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-es.md); human native sign-off pending. */
import type { MoneyText } from "./en-US";

const es: MoneyText = {
    sections: {
        overview: "Descripción general",
        whyNotNumber: "Por qué no usar Number",
        currencyModel: "Modelo de moneda",
        moneyTable: "Definir una tabla monetaria",
        signing: "Firmar una fila monetaria",
        idempotency: "Rutas monetarias idempotentes",
        streaming: "Transmitir un saldo",
        export: "Exportar importes",
        accounting: "Reglas contables",
        next: "Siguientes pasos",
    },
    hero: {
        kicker: "Referencia",
        titleHighlight: "Dinero",
        title: "{highlight} y monedas",
        summary: "CATHERINE incluye una **capacidad** monetaria, no una función de gestión de dinero. Ofrece aritmética decimal exacta, un registro de monedas, firma de filas con tratamiento monetario, rutas idempotentes, transmisión en vivo y exportación segura de importes; pero no incluye una billetera ni un grupo de Finanzas. Esta página explica cómo crear correctamente tu propio dominio monetario desde el primer día.",
        badges: {
            decimals: "Decimales exactos (BigInt)",
            iso: "ISO 4217",
            column: "Sin columna de moneda",
            ledgers: "Libros mayores de solo anexión",
            idempotent: "Idempotente",
            license: "Apache 2.0",
        },
        calloutTitle: "Son reglas de registro, no preferencias de estilo",
        callout: "Incumplir cualquiera de estas reglas tiene **consecuencias de auditoría**. Un error de redondeo no es un detalle de formato: rompe la identidad contable. Lee esta página antes de añadir una sola columna monetaria.",
    },
    why: {
        title: "Por qué no usar `Number`",
        intro: "Un `Number` de JavaScript es un valor de coma flotante de doble precisión IEEE-754. Falla al representar dinero de dos maneras distintas, ambas con valores reales:",
        cards: {
            fractions: {
                title: "No representa las fracciones con exactitud",
                body: '0.1 + 0.2 === 0.30000000000000004. Si sumas una columna con estos valores, el total se desvía. Money.from("0.1").add(Money.from("0.2")).toStorage() === "0.3000": exacto.',
            },
            scale: {
                title: "El desbordamiento de escala es silencioso",
                body: "Al representar un importe como entero escalado, un valor superior a 9.0e11 con escala 4 supera MAX_SAFE_INTEGER y se redondea sin error. Un coeficiente BigInt no tiene límite: el valor se conserva intacto.",
            },
        },
        codeTitle: "Money — coeficiente BigInt más escala entera",
        precisionTitle: "No se redondea: se rechaza la precisión excesiva, no se trunca",
        precisionBody: "`toStorage()` lanza **400** si un valor tiene más de cuatro decimales distintos de cero, en vez de truncarlo silenciosamente a `NUMBER(19,4)`. Un truncamiento silencioso pierde un céntimo; un error lanzado permite encontrar el defecto en el lugar de la llamada.",
    },
    currency: {
        title: "Modelo de moneda",
        intro: "La moneda base es un **dato del sistema**, guardado en la configuración (`MONEY_BASE_CURRENCY`); nunca es una columna de una fila de transacción. Solo se persiste el código ISO 4217 de tres letras; los símbolos son de presentación y se resuelven desde el registro.",
        codeTitle: "El registro: código, escala de visualización, símbolo y configuración regional",
        definitions: {
            storageScale: {
                name: "Escala de almacenamiento",
                value: "Siempre es 4 (NUMBER(19,4)) para todas las monedas, de modo que siempre se pueden sumar dos columnas monetarias sin conocer una escala por moneda.",
            },
            displayScale: {
                name: "Escala de visualización",
                value: "De 0 a 3 por moneda. Solo afecta a la presentación: da formato, pero nunca redondea el valor almacenado.",
            },
            persisted: {
                name: "Dato persistido",
                value: "Solo el código de tres letras, y únicamente donde se necesita de verdad (p. ej., una fila de tipo de cambio). Nunca el símbolo.",
            },
        },
        invariantTitle: "La invariante que no debes romper al copiar",
        invariant: "Un importe en moneda distinta de la base nunca llega sin convertir a una columna monetaria. La conversión ocurre en el **límite de lectura** usando el tipo de cambio vigente en la fecha de la propia fila; así, insertar un tipo más reciente nunca cambia una cifra histórica.",
    },
    table: {
        title: "Definir una tabla monetaria",
        intro: "Dos clases de columna, nunca una sola. Un importe contabilizado y un tipo de cambio son tipos de valor distintos con escalas distintas: no los mezcles.",
        ddlTitle: "Contrato de columnas (DDL de referencia; la plantilla no incluye tablas monetarias)",
        bindTitle: "Enlaza la STRING de escala fija; nunca un valor de coma flotante",
        calloutTitle: "El DDL completo de referencia está en el README del esquema",
        callout: "`Backend/sql/README.md` contiene DDL comentado para `T_FX_RATE_DEV`, la tabla de épocas de moneda base y un libro mayor de entrada única. Cópialos al crear un dominio monetario, no antes.",
    },
    signing: {
        title: "Firmar una fila monetaria",
        intro: "Un HMAC solo verifica si quien firma y quien verifica crean un objeto de campos **idéntico byte por byte**. Primero hay que normalizar el dinero; de lo contrario, cuatro formas de escribir un importe producen cuatro resúmenes distintos.",
        spellingsTitle: "Cuatro representaciones, cuatro resúmenes: el fallo que debes evitar",
        projectionTitle: "Una sola proyección con valores monetarios normalizados, compartida por quien firma y quien verifica",
        calloutTitle: "Un solo constructor, nunca cuatro",
        callout: "En un proyecto anterior, una proyección se desvió en cuatro copias; dos usaban `parseFloat` y dos `Number()`. Como resultado, una fila corregida se leyó como TAMPERED para siempre. Debe existir exactamente una función de proyección. Los hashes de fila son defensa en profundidad; el control principal es que los datos sean **de solo anexión**.",
    },
    idempotency: {
        title: "Hacer idempotente una ruta monetaria",
        intro: "No se puede recuperar a posteriori una solicitud duplicada que mueve dinero. El cliente envía `Idempotency-Key`; una repetición devuelve el resultado almacenado en lugar de contabilizar dos veces.",
        codeTitle: "Montar después de RateLimiter y antes del controlador",
        definitions: {
            methods: {
                name: "Métodos protegidos",
                value: "POST, PUT, PATCH. GET/DELETE pasan sin cambios.",
            },
            bodyHash: {
                name: "Hash del cuerpo",
                value: "SHA-256 de JSON estable con claves ordenadas: un cuerpo reordenado es la MISMA solicitud, no un conflicto.",
            },
            caller: {
                name: "Ámbito del solicitante",
                value: "ID de usuario → IP → 'anonymous'. La clave de un solicitante nunca reproduce la respuesta de otra persona (CWE-639).",
            },
            storage: {
                name: "Almacenamiento",
                value: "Almacén dedicado del registro de caché, con su propio TTL. Solo se almacenan resultados 2xx.",
            },
        },
    },
    streaming: {
        title: "Transmitir un saldo",
        intro: "`ScopedSsePoller` comparte una consulta entre todos los clientes que observan un ámbito; `useLiveStream` administra el ciclo de vida de la conexión del lado del cliente.",
        codeTitle: "Servidor y cliente",
        calloutTitle: "La regla de orden imprescindible",
        callout: "Vacía la caché **antes** de difundir el evento `update`. Si un cliente vuelve a consultar a raíz del evento, nunca debe recibir las filas obsoletas que se le notificó que habían cambiado.",
    },
    export: {
        title: "Exportar importes",
        intro: "Una cifra exportada sin una base de conversión declarada no se puede auditar. Cada libro de trabajo incluye la moneda y la base; cada celda monetaria usa el formato derivado del registro.",
        codeTitle: "Formato basado en el registro y encabezado obligatorio de base",
        calloutTitle: "Se corrigen dos defectos silenciosos",
        callout: "Un `\"#,##0.00\"` codificado de forma fija trunca una moneda con 3 decimales; `moneyFmtFor` lee la escala de visualización del registro. Además, `toExcelDate` ajusta previamente la fecha según el propio desplazamiento de zona horaria del valor y corrige el desfase entre UTC y hora local que guardaba `06:01 AM` como las `10:01 PM` del día anterior.",
    },
    accounting: {
        title: "Reglas contables",
        intro: "La representación define cómo se almacena el dinero; estas reglas establecen cómo puede comportarse. Cada una tiene consecuencias de auditoría.",
        cards: {
            postedDerived: {
                title: "Contabilizado frente a derivado",
                body: "allocate() es una operación contabilizada: las partes suman EXACTAMENTE el total, con el método del mayor resto y desempate determinista mediante un ID estable. divide() es una operación derivada: exige precisión y devuelve el resto como prueba.",
            },
            allocation: {
                title: "allocate() siempre cuadra",
                body: "Divide ₱100 en tres partes y obtendrás 33.3334 / 33.3333 / 33.3333: nunca 33/33/33 ni un rechazo. Una cuenta para diferencias de redondeo no es el instrumento adecuado para repartir importes.",
            },
            ledger: {
                title: "Los libros mayores son de solo anexión",
                body: "Una fila contabilizada nunca se actualiza con UPDATE. Corrígela con un asiento de reversión (igual y opuesto) y el asiento correcto; ambos deben quedar visibles. Los hashes de fila son defensa en profundidad.",
            },
            entry: {
                title: "La entrada única es una limitación explícita",
                body: "El libro de demostración registra DIRECCIÓN + IMPORTE: el saldo es correcto, pero no hay balance de comprobación ni detección de contrapartidas faltantes. La partida doble añadiría asientos emparejados cuya suma es cero.",
            },
            rates: {
                title: "Los tipos de cambio también son de solo anexión",
                body: "Un tipo de cambio nunca se edita: una corrección cierra el período y abre uno nuevo. Convertir una fila histórica vuelve a producir siempre la misma cifra (regla 4).",
            },
            base: {
                title: "La moneda base es una época",
                body: "Según la NIC 21 (IAS 21), un cambio de moneda base se aplica prospectivamente y nunca reexpresa los datos anteriores. La moneda base es una época indexada en el tiempo; cada fila usa la que estaba vigente en su propio CREATED_AT. bootGuard rechaza un cambio in situ.",
            },
            duties: {
                title: "Separación de funciones",
                body: "Una ruta que mueve dinero admite el doble control (maker/checker) mediante requireAccess(predicate): quien inicia la operación no puede verificarla también.",
            },
            close: {
                title: "Cierre del período y fecha límite",
                body: "Una vez cerrado un período, no se contabilizan asientos en él. La contabilización retroactiva en un período cerrado es el defecto monetario más común y pasa inadvertida hasta la conciliación.",
            },
            retention: {
                title: "Retención",
                body: "Registros monetarios: BIR RR 17-2013 = 10 años y SOX = 7 años. Define la retención deliberadamente; no heredes un valor predeterminado.",
            },
        },
        calloutTitle: "La aritmética exacta cuesta prácticamente nada",
        callout: "BigInt es nativo, no requiere dependencias y la ruta monetaria no es crítica para el rendimiento: no hay ninguna contrapartida que sopesar. La única decisión con costo es el `fetchTypeHandler` del controlador: seleccionar según `scale > 0` mantiene el impacto en cero hasta que exista una columna monetaria.",
    },
    next: {
        title: "Siguientes pasos",
        items: {
            mira: {
                label: "Mira ORM",
                desc: "La capa de consultas: transacciones, escrituras seguras con variables de enlace y combinaciones $lookup para un dominio monetario.",
            },
            database: {
                label: "Conexión a la base de datos",
                desc: "Grupos de conexiones y registro de conexiones que usa la ruta monetaria.",
            },
            backend: {
                code: "Backend/CLAUDE.md → Money",
                desc: "Contrato obligatorio del backend: tipo de valor, clases de columna, disciplina transaccional y reglas contables.",
            },
            schema: {
                code: "Backend/sql/README.md",
                desc: "DDL de referencia comentado para la tabla de tipos de cambio, épocas de moneda base y un libro mayor de entrada única.",
            },
        },
    },
    footer: "Capacidad monetaria · Decimales exactos, ISO 4217 © 2026 John Moises Paunlagui (Apache 2.0)",
};

export default es;
