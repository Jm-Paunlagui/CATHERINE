/** ⚠ Machine-drafted Spanish — needs native-speaker review before release. */
/** Spanish copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-es.md); human native sign-off pending. */
import type { MiraOrmText } from "./en-US";

const es: MiraOrmText = {
    sections: {
        overview: "Descripción general",
        why: "Por qué Mira",
        capabilities: "Capacidades",
        crud: "Fundamentos de CRUD",
        query: "Consultas y filtros",
        aggregation: "Agregaciones y combinaciones",
        transactions: "Transacciones",
        advanced: "Avanzado",
        schema: "Esquema y DCL",
        ormVsSql: "ORM frente a SQL sin procesar",
        bestPractices: "Prácticas recomendadas",
        debugging: "Depuración",
        testing: "Pruebas",
        next: "Siguientes pasos",
    },
    hero: {
        kicker: "Primeros pasos",
        summary: "Mira es el **ORM de Oracle al estilo de MongoDB** integrado en CATHERINE: `oracle-mongo-wrapper`. Escribes JavaScript conocido y Mira genera SQL de Oracle parametrizado. El mismo modelo de consultas abarca desde un `findOne` de una línea hasta CTE recursivas y funciones de ventana.",
        badges: {
            mongo: "Al estilo de MongoDB",
            bind: "Variables de enlace de forma predeterminada",
            cursors: "Cursores diferidos",
            pipeline: "Canalización de agregación",
            transactions: "Transacciones",
            license: "Apache 2.0",
        },
        codeTitle: "La idea completa en cuatro líneas",
    },
    why: {
        title: "Por qué uso Mira",
        intro: "Una explicación breve, de desarrollador a desarrollador: por qué supera a escribir SQL a mano en la mayor parte de la aplicación:",
        cards: {
            injection: { title: "Seguro frente a inyecciones de forma predeterminada", body: "Cada valor pasa por parseFilter / parseUpdate como variable de enlace. No puedes olvidar parametrizarlo: el wrapper lo hace por ti (CWE-89)." },
            intent: { title: "Menos código, más intención", body: "findOne({ USERNAME }) expresa el requisito con claridad. Sin construir cadenas, sin administrar variables de enlace manualmente ni preparar la forma del resultado." },
            model: { title: "Un modelo de principio a fin", body: "La misma API encadenable se amplía de CRUD a canalizaciones de agregación, combinaciones, funciones de ventana y CTE recursivas." },
            escape: { title: "Siempre hay una salida", body: "¿Necesitas una consulta optimizada a mano? Puedes pasar a SQL sin procesar mediante los mismos grupos de conexiones cuando quieras: Mira no te limita." },
        },
    },
    capabilities: {
        title: "Qué puede hacer",
        intro: "Se apoya en `OracleCollection`, `OracleSchema`, `OracleDCL`, `Transaction` y los constructores de canalizaciones, CTE y subconsultas:",
        cards: {
            crud: { title: "CRUD", body: "insertOne / insertMany, find / findOne, updateOne / updateMany, deleteOne / deleteMany, countDocuments, distinct e índices." },
            operators: { title: "Operadores de consulta", body: "$gt $gte $lt $lte $ne $in $nin $between $like $regex $exists y grupos lógicos $and / $or / $nor / $not." },
            aggregation: { title: "Agregación", body: "$match $group $project $addFields $sort $limit $skip $count $having $bucket $out $merge, encadenados como canalización." },
            joins: { title: "Combinaciones y conjuntos", body: "$lookup (left/right/inner/full/self/natural), combinaciones con varias condiciones, UNION / INTERSECT / MINUS." },
            analytics: { title: "Análisis", body: "Funciones de ventana (RANK, LAG, SUM acumulada…), CTE, CTE recursivas, CONNECT BY, PIVOT / UNPIVOT, ROLLUP / CUBE." },
            schema: { title: "Esquema y permisos", body: "OracleSchema para DDL (tablas, columnas, restricciones, secuencias y vistas) y OracleDCL para GRANT / REVOKE." },
            transactions: { title: "Transacciones", body: "Transaction con puntos de guardado, bulkWrite, MERGE / UPSERT: todo o nada, con confirmación o reversión automática." },
            performance: { title: "Herramientas de rendimiento", body: "createPerformance(): explainPlan, estadísticas de tablas y vistas materializadas; .explain() muestra el SQL generado." },
        },
        calloutTitle: "Esta página es un recorrido, no la referencia completa",
        callout: "La referencia completa de operadores está en el README de `@paunlagui/mira` (`Backend/node_modules/@paunlagui/mira/README.md`). A continuación encontrarás ejemplos representativos y ejecutables de cada área.",
    },
    crud: {
        title: "Fundamentos de CRUD",
        intro: "Una colección hace referencia a una tabla; no se ejecuta nada hasta que llamas a un método terminal.",
        codeTitle: "Crear · Leer · Actualizar · Eliminar",
        lazyTitle: "find() es diferido",
        lazyBody: "`find()` construye una consulta: no se ejecuta SQL hasta llamar a un método terminal: `.toArray()`, `.next()`, `.count()`, `.forEach()` o `.explain()`. No encadenes métodos después de uno terminal.",
    },
    query: {
        title: "Consultas y filtros",
        codeTitle: "Operadores y encadenamiento",
        terminalTitle: "Métodos terminales",
        methods: {
            toArray: "Todas las filas coincidentes en una matriz.",
            next: "Primera fila / indica si existe alguna fila.",
            count: "Cantidad de filas coincidentes.",
            forEach: "Transmite filas de una en una: memoria O(1) incluso para conjuntos de resultados enormes.",
            explain: "Devuelve la cadena SQL generada sin ejecutarla (depuración).",
        },
    },
    aggregation: {
        title: "Agregaciones y combinaciones",
        intro: "Una agregación es una matriz ordenada de etapas: los datos pasan por ellas como en una cinta transportadora.",
        topSalesTitle: "Las 5 regiones principales por ventas completadas",
        lookupTitle: "$lookup: combinación (y cómo evitar ORA-00918)",
        errorTitle: "ORA-00918: columna definida de forma ambigua",
        errorBody: "Si la tabla combinada comparte un nombre de columna con la tabla de la izquierda, añade `select: [...]` a `$lookup` para que el conjunto de resultados no tenga columnas duplicadas.",
    },
    transactions: {
        title: "Transacciones",
        intro: "Todo el trabajo comparte una conexión. Devuelve un valor para confirmar; lanza un error para revertir. Puedes usar puntos de guardado para una reversión parcial.",
        codeTitle: "Escritura atómica de varios pasos",
    },
    advanced: {
        title: "Avanzado",
        intro: "El mismo modelo permite aprovechar las capacidades analíticas de Oracle.",
        tabs: { window: "Funciones de ventana", rcte: "CTE recursiva", pivot: "PIVOT", sets: "Operaciones de conjuntos" },
        codeTitles: {
            window: "Clasificación por partición y total acumulado",
            rcte: "Organigrama (recorrido de árbol)",
            pivot: "Filas → columnas",
            sets: "UNION / INTERSECT / MINUS",
        },
    },
    schema: {
        title: "Esquema y permisos",
        codeTitle: "DDL con OracleSchema y DCL con OracleDCL",
    },
    comparison: {
        title: "ORM frente a SQL sin procesar",
        intro: "Ambos son opciones de primera clase en CATHERINE y comparten los mismos grupos de conexiones. Una comparación sincera:",
        groups: {
            miraPro: {
                title: "ORM Mira — ventajas",
                points: {
                    bind: "Variables de enlace automáticas: protección frente a inyecciones sin esfuerzo",
                    boilerplate: "Mucho menos código repetitivo para CRUD y agregaciones",
                    composable: "Construcción de consultas legible, componible y diferida",
                    model: "Un modelo mental para consultas sencillas y analíticas",
                    features: "Transacciones, combinaciones, paginación y MERGE integrados",
                },
            },
            miraCon: {
                title: "ORM Mira — desventajas",
                points: {
                    vocabulary: "Hay que aprender el vocabulario de operadores",
                    vendorSql: "El SQL exótico o específico del proveedor puede ser difícil de expresar",
                    tuning: "Aun así, debes entender el SQL generado para optimizarlo",
                    layer: "Añade una capa entre tú y la base de datos",
                },
            },
            sqlPro: {
                title: "SQL sin procesar — ventajas",
                points: {
                    control: "Control total: SQL exacto y todas las funciones de Oracle",
                    performance: "Ideal para consultas optimizadas a mano y críticas para el rendimiento",
                    familiar: "No hay nada nuevo que aprender si ya dominas SQL",
                    client: "Es fácil copiar y probar una consulta desde un cliente SQL",
                },
            },
            sqlCon: {
                title: "SQL sin procesar — desventajas",
                points: {
                    bind: "Debes enlazar todos los valores manualmente: si no tienes cuidado, hay riesgo de inyección",
                    boilerplate: "Código repetitivo para las operaciones CRUD cotidianas",
                    plumbing: "Construcción manual de cadenas y preparación de resultados",
                    consistency: "Es fácil perder coherencia de estilo entre los miembros del equipo",
                },
            },
        },
        ruleTitle: "Mi regla práctica",
        rule: "Usa **Mira** en aproximadamente el 90 % de la aplicación: CRUD, filtros, paginación, agregaciones y transacciones. Recurre a **SQL sin procesar** para las pocas consultas optimizadas a mano o específicas del proveedor que realmente exija el perfilado. Ambas opciones enlazan sus valores; nunca concatenes entradas de usuario (CWE-89).",
    },
    bestPractices: {
        title: "Prácticas recomendadas",
        items: {
            bind: { title: "Deja que Mira enlace los valores; nunca los interpoles", body: "Los valores pasan por parseFilter / parseUpdate como variables de enlace. La única excepción documentada en SQL sin procesar es PIVOT IN, que sanea las comillas: nunca le pases entradas de usuario." },
            lookup: { title: "Añade select a $lookup cuando se repitan columnas", body: "Si la tabla combinada comparte un nombre de columna, indica las columnas del lado derecho para evitar ORA-00918." },
            lazy: { title: "Respeta la ejecución diferida", body: "Construye con find() y luego llama exactamente a un método terminal. No encadenes métodos después de .toArray() / .next()." },
            project: { title: "Proyecta solo lo necesario", body: "Usa .project({...}) / $project para obtener solo las columnas que usas: conjuntos de resultados más pequeños y consultas más rápidas." },
            batch: { title: "Agrupa para evitar N+1", body: "Usa $in, insertMany o bulkUpdateByKeys en lugar de recorrer llamadas de una sola fila." },
            transaction: { title: "Agrupa escrituras de varios pasos en una Transaction", body: "Garantiza atomicidad con puntos de guardado para revertir parcialmente, especialmente en operaciones relacionadas con dinero." },
        },
    },
    debugging: {
        title: "Depuración",
        intro: "Comprueba exactamente qué genera Mira, sin tener que adivinar.",
        codeTitle: "Inspeccionar el SQL y el plan",
        errors: {
            ora00918: "Columna ambigua en un $lookup: añade select: [...] a la combinación.",
            ora00001: "Restricción única: usa { batchErrors: true } con insertMany para aislar la fila que falla.",
            ora01789: "Las columnas de la CTE recursiva no coinciden: withRecursiveCTE deriva las listas de columnas; comprueba la forma de la consulta ancla y la recursiva.",
        },
    },
    testing: {
        title: "Pruebas",
        intro: "El conjunto de pruebas del backend usa **Vitest + Supertest** con globales de Vitest (consulta `Backend/test/server/`). Dos patrones para código que usa Mira (los nombres de archivo de abajo son ejemplos):",
        tabs: { unit: "Unitarias (simular la colección)", integration: "Integración (tabla temporal)" },
        unitIntro: "Prueba la lógica del servicio sin base de datos simulando la colección con `vi.fn()`.",
        integrationIntro: "Ejecuta la prueba en una tabla real dentro de una Transaction y nunca la confirmes: la limpieza queda garantizada.",
        unitCodeTitle: "test/server/unit/services/userService.test.ts",
        integrationCodeTitle: "test/server/integration/users.test.ts",
        calloutTitle: "Comprueba el SQL, no solo el resultado",
        callout: "Para código con muchos constructores, `.explain()` permite que una prueba unitaria compruebe la forma del SQL generado (por ejemplo, que un predicado se convirtió en una variable de enlace) sin acceder a la base de datos.",
    },
    next: {
        title: "Siguientes pasos",
        items: {
            database: { label: "Conexión a la base de datos", desc: "Grupos de conexiones, registro de conexiones y comparación entre ORM y SQL puro." },
            gettingStarted: { label: "Primeros pasos", desc: "Requisitos previos, secretos y ejecución de la aplicación." },
            readme: { desc: "Referencia completa de operadores: todas las etapas, constructores y funciones auxiliares." },
            tests: { desc: "El conjunto Vitest + Supertest como modelo para tus propias pruebas." },
        },
    },
    footer: "Mira ORM · oracle-mongo-wrapper © 2026 John Moises Paunlagui (Apache 2.0)",
};

export default es;
