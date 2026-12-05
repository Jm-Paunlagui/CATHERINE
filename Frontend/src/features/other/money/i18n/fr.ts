/** ⚠ Machine-drafted French — needs native-speaker review before release. */
/** French copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-fr.md); human native sign-off pending. */
import type { MoneyText } from "./en-US";
import enUS from "./en-US";

const fr: MoneyText = {
    ...enUS,
    sections: {
        overview: "Présentation",
        whyNotNumber: "Pourquoi éviter Number",
        currencyModel: "Modèle de devise",
        moneyTable: "Définir une table monétaire",
        signing: "Signer une ligne monétaire",
        idempotency: "Routes monétaires idempotentes",
        streaming: "Diffuser un solde",
        export: "Exporter des montants",
        accounting: "Règles comptables",
        next: "Pour aller plus loin",
    },
    hero: {
        ...enUS.hero,
        kicker: "Référence",
        titleHighlight: "Montants",
        title: "{highlight} et devises",
        summary: "CATHERINE fournit une **capacité monétaire**, et non une fonctionnalité financière complète. Elle comprend l’arithmétique décimale exacte, un registre des devises, la signature des lignes monétaires, des routes idempotentes, la diffusion en direct et l’export sécurisé des montants — mais ni portefeuille ni groupe Finance. Cette page explique comment bâtir correctement votre propre domaine monétaire à partir de ces éléments, dès le premier jour.",
        badges: { decimals: "Décimales exactes (BigInt)", iso: "ISO 4217", column: "Aucune colonne de devise", ledgers: "Registres en ajout uniquement", idempotent: "Idempotent", license: "Apache 2.0" },
        calloutTitle: "Ce sont des règles de comptabilisation, pas des préférences de style",
        callout: "Chaque règle de cette page a une **conséquence d’audit** si elle est enfreinte. Une erreur d’arrondi n’est pas un détail de présentation : elle compromet l’identité comptable. Lisez cette page avant d’ajouter la moindre colonne monétaire.",
    },
    why: {
        ...enUS.why,
        title: "Pourquoi éviter `Number`",
        intro: "En JavaScript, `Number` est un nombre à virgule flottante IEEE-754 en double précision. Il échoue de deux façons distinctes pour les montants, comme le montrent des valeurs réelles :",
        cards: {
            fractions: {
                title: "Les fractions ne sont pas représentées exactement",
                body: '0.1 + 0.2 === 0.30000000000000004. La somme d’une colonne de telles valeurs dérive. Money.from("0.1").add(Money.from("0.2")).toStorage() === "0.3000" — exactement.',
            },
            scale: {
                title: "Le dépassement d’échelle est silencieux",
                body: "Représenté par un entier mis à l’échelle, un montant supérieur à 9.0e11 avec l’échelle 4 dépasse MAX_SAFE_INTEGER et est arrondi sans erreur. Un coefficient BigInt n’a pas de limite supérieure : la valeur est préservée.",
            },
        },
        codeTitle: "Money — un coefficient BigInt et une échelle entière",
        precisionTitle: "Aucun arrondi — une précision excessive est rejetée, pas tronquée",
        precisionBody: "`toStorage()` renvoie une erreur **400** si une valeur comporte plus de quatre décimales non nulles, au lieu de la tronquer silencieusement dans `NUMBER(19,4)`. Une troncature silencieuse fait perdre un centime ; une erreur permet de détecter le problème à l’emplacement de l’appel.",
    },
    currency: {
        ...enUS.currency,
        title: "Modèle de devise",
        intro: "La devise de base est une **propriété du système**, définie dans la configuration (`MONEY_BASE_CURRENCY`) — jamais une colonne d’une ligne de transaction. Seul le code ISO 4217 à trois lettres est enregistré ; les symboles relèvent de la présentation et sont déterminés à partir du registre.",
        codeTitle: "Le registre — code, échelle d’affichage, symbole, paramètres régionaux",
        definitions: {
            storageScale: { name: "Échelle de stockage", value: "Toujours 4 (NUMBER(19,4)), pour toutes les devises — deux colonnes monétaires peuvent ainsi toujours être additionnées sans connaître d’échelle propre à chaque devise." },
            displayScale: { name: "Échelle d’affichage", value: "De 0 à 3 selon la devise. Elle sert uniquement à la présentation : elle formate la valeur, sans jamais l’arrondir dans le stockage." },
            persisted: { name: "Valeur enregistrée", value: "Uniquement le code à trois lettres, et seulement lorsqu’il est réellement nécessaire (par exemple, dans une ligne de taux). Jamais un symbole." },
        },
        invariantTitle: "L’invariant qu’un projet dérivé ne doit pas enfreindre",
        invariant: "Un montant dans une devise autre que la devise de base n’est jamais écrit tel quel dans une colonne monétaire. La conversion a lieu à la **lecture**, au taux en vigueur à la date propre à la ligne : l’insertion d’un taux plus récent ne modifie donc jamais un montant historique.",
    },
    table: {
        ...enUS.table,
        title: "Définir une table monétaire",
        intro: "Deux classes de colonnes, jamais une seule. Un montant comptabilisé et un taux sont des types de valeurs différents, avec des échelles différentes : ne les mélangez pas.",
        ddlTitle: "Contrat des colonnes (DDL de référence — aucun DDL n’est fourni avec le modèle)",
        bindTitle: "Lier la chaîne à échelle fixe — jamais un nombre à virgule flottante",
        calloutTitle: "Le DDL de référence complet figure dans le README du schéma",
        callout: "`Backend/sql/README.md` contient du DDL commenté pour `T_FX_RATE_DEV`, la table des époques de devise de base et un registre à partie simple — copiez ces exemples lorsque vous créez un domaine monétaire, pas avant.",
    },
    signing: {
        ...enUS.signing,
        title: "Signer une ligne monétaire",
        intro: "Un HMAC n’est vérifiable que si le signataire et le vérificateur construisent un objet de champs **identique octet par octet**. Les montants doivent d’abord être normalisés ; sinon, quatre représentations d’un même montant produisent quatre empreintes.",
        spellingsTitle: "Quatre représentations, quatre empreintes — le problème à éviter",
        projectionTitle: "Une projection unique, normalisée pour les montants et partagée par le signataire et le vérificateur",
        calloutTitle: "Un seul constructeur, jamais quatre",
        callout: "Dans un projet précédent, la projection avait divergé en quatre copies : deux utilisaient `parseFloat`, deux `Number()` ; une ligne corrigée était alors toujours considérée comme ALTÉRÉE. Il ne doit exister qu’une seule fonction de projection. Les hachages de lignes ajoutent une protection en profondeur ; l’**ajout uniquement** reste le contrôle principal.",
    },
    idempotency: {
        ...enUS.idempotency,
        title: "Rendre une route monétaire idempotente",
        intro: "Une requête financière dupliquée ne peut pas être réparée après coup. Le client envoie une `Idempotency-Key` ; une répétition renvoie le résultat enregistré au lieu d’effectuer une deuxième comptabilisation.",
        codeTitle: "À monter après RateLimiter et avant le gestionnaire",
        definitions: {
            methods: { name: "Méthodes protégées", value: "POST, PUT, PATCH. GET/DELETE ne sont pas concernées." },
            bodyHash: { name: "Hachage du corps", value: "SHA-256 d’un JSON stable aux clés triées — un corps réordonné représente la MÊME requête, pas un conflit." },
            caller: { name: "Portée de l’appelant", value: "ID utilisateur → IP → 'anonymous'. La clé d’un appelant ne peut jamais renvoyer la réponse d’un autre (CWE-639)." },
            storage: { name: "Stockage", value: "Un magasin dédié du registre de cache, avec son propre TTL. Seuls les résultats 2xx sont stockés." },
        },
    },
    streaming: {
        ...enUS.streaming,
        title: "Diffuser un solde",
        intro: "`ScopedSsePoller` partage une interrogation entre tous les clients qui observent une portée ; `useLiveStream` gère le cycle de vie de la connexion côté client.",
        codeTitle: "Serveur + client",
        calloutTitle: "La règle d’ordre essentielle",
        callout: "Videz le cache **avant** de diffuser l’événement `update`. Un client qui relance une requête après cet événement ne doit jamais recevoir les anciennes lignes qu’on vient de lui signaler comme modifiées.",
    },
    export: {
        ...enUS.export,
        title: "Exporter des montants",
        intro: "Un montant exporté sans base de conversion indiquée n’est pas vérifiable. Chaque classeur précise la devise et la base ; chaque cellule monétaire utilise le format dérivé du registre.",
        codeTitle: "Format issu du registre + en-tête de base obligatoire",
        calloutTitle: "Deux défauts silencieux éliminés",
        callout: "Un format codé en dur `\"#,##0.00\"` tronque une devise à trois décimales ; `moneyFmtFor` lit l’échelle d’affichage dans le registre. De plus, `toExcelDate` applique d’abord le décalage de fuseau horaire propre à la valeur, ce qui corrige le décalage UTC/heure locale qui enregistrait `06:01 AM` comme `10:01 PM` la veille.",
    },
    accounting: {
        ...enUS.accounting,
        title: "Règles comptables",
        intro: "La représentation détermine comment l’argent est stocké ; les règles suivantes déterminent comment il peut être utilisé. Chacune a une conséquence d’audit.",
        cards: {
            postedDerived: { title: "Comptabilisé ou dérivé", body: "allocate() est comptabilisé : les parts totalisent EXACTEMENT le montant, selon la méthode du plus fort reste, avec départage déterministe par identifiant stable. divide() est dérivé : il exige une précision et renvoie le reste comme justificatif." },
            allocation: { title: "allocate() équilibre toujours le total", body: "Répartissez ₱100 en trois parts : vous obtenez 33.3334 / 33.3333 / 33.3333 — jamais 33/33/33 et jamais un refus. Un compte d’écart d’arrondi ne convient pas à une répartition." },
            ledger: { title: "Les registres sont en ajout uniquement", body: "Une ligne comptabilisée n’est jamais mise à jour. Corrigez-la avec une écriture inverse (montant égal et signe opposé) et l’écriture correcte ; les deux restent visibles. Les hachages de lignes constituent une protection supplémentaire." },
            entry: { title: "La comptabilité à partie simple a une limite explicite", body: "Le registre de démonstration consigne DIRECTION + AMOUNT : le solde est correct, mais il n’y a ni balance générale ni détection des contreparties manquantes. La partie double ajouterait des écritures appariées dont la somme est nulle." },
            rates: { title: "Les taux sont eux aussi en ajout uniquement", body: "Un taux n’est jamais modifié ; une correction clôt la période et en ouvre une nouvelle. La conversion d’une ligne historique reproduit toujours le même montant (règle 4)." },
            base: { title: "La devise de base est une époque", body: "Selon IAS 21, un changement de devise de base est prospectif — il ne donne jamais lieu à un retraitement. La devise de base est une époque datée ; une ligne utilise celle qui était en vigueur à son propre CREATED_AT. bootGuard refuse toute modification sur place." },
            duties: { title: "Séparation des tâches", body: "Une route qui déplace des fonds prend en charge le contrôle initiateur/vérificateur (maker/checker) via requireAccess(predicate) : l’initiateur ne peut pas être également le vérificateur." },
            close: { title: "Clôture de période et date limite", body: "Une fois une période clôturée, aucune écriture ne peut y être passée. Les écritures rétroactives dans une période close sont l’erreur financière la plus fréquente et restent invisibles jusqu’au rapprochement." },
            retention: { title: "Conservation", body: "Documents financiers : BIR RR 17-2013 = 10 ans, SOX = 7 ans. Définissez délibérément la durée de conservation ; ne reprenez pas une valeur par défaut." },
        },
        calloutTitle: "L’arithmétique exacte ne coûte presque rien",
        callout: "BigInt est natif, ne nécessite aucune dépendance et le parcours monétaire n’est pas critique en termes de performance : aucun compromis n’est à arbitrer. La seule décision coûteuse concerne le `fetchTypeHandler` du pilote : une sélection selon `scale > 0` limite son impact à zéro tant qu’il n’existe aucune colonne monétaire.",
    },
    next: {
        ...enUS.next,
        title: "Pour aller plus loin",
        items: {
            mira: { ...enUS.next.items.mira, label: "Mira ORM", desc: "Couche de requête — transactions, écritures avec variables de liaison et jointures $lookup pour un domaine monétaire." },
            database: { ...enUS.next.items.database, label: "Connexion à la base de données", desc: "Pools et registre de connexions utilisés par le parcours monétaire." },
            backend: { ...enUS.next.items.backend, desc: "Contrat backend imposé : type de valeur, classes de colonnes, discipline transactionnelle et règles comptables." },
            schema: { ...enUS.next.items.schema, desc: "DDL de référence commenté pour la table des taux, les époques de devise de base et un registre à partie simple." },
        },
    },
    footer: "Capacité monétaire · décimales exactes, ISO 4217 © 2026 John Moises Paunlagui (Apache 2.0)",
};

export default fr;
