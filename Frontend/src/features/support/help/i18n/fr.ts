/** ⚠ Machine-drafted French — needs native-speaker review before release. */
/** French copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-fr.md); human native sign-off pending. */
import type { HelpCorpusCopy } from "@/features/support/help/help.types";
import type { HelpText } from "./en-US";
import enUS from "./en-US";

type ArticleCopy = readonly [question: string, answer: string, highlights: readonly string[], tags: readonly string[]];

const categoryCopy: Record<string, readonly [label: string, description: string, roleGroup?: string]> = {
    "account-login": ["Compte et connexion", "Mots de passe, connexion, sessions et sécurité du compte"],
    "getting-started": ["Bien démarrer", "Repères rapides sur l’application et l’emplacement de ses éléments"],
    appearance: ["Apparence et personnalisation", "Mode clair/sombre, palettes d’accentuation, mise en page et transparence"],
    "version-history": ["Historique des versions", "Notes de version, badge de version et cycle de publication"],
    "money-currency": ["Montants et devises", "Stockage, formatage et précision des montants"],
    "dashboard-home": ["Tableau de bord et accueil", "Page d’accueil publique et tableau de bord après connexion"],
    "errors-troubleshooting": ["Erreurs et dépannage", "Signification des écrans d’erreur et rechargement complet des pages"],
    "database-connection": ["Base de données et connexions", "Communication avec Oracle et gestion des pools de connexions"],
    "mira-orm": ["Mira ORM", "Couche de requête de style document au-dessus de SQL Oracle"],
    caching: ["Mise en cache", "Mise en cache des lectures et actualisation des données en cache"],
    "cors-setup": ["Configuration CORS", "Origines autorisées à appeler l’API et raisons de cette autorisation"],
    "request-lifecycle": ["Cycle de vie des requêtes", "Vérifications ordonnées appliquées à chaque requête"],
    "boot-config-build": ["Démarrage, configuration et compilation", "Démarrage du serveur, validation de la configuration et empaquetage"],
    "logging-audit": ["Journalisation et audit", "Deux enregistrements par requête et consultation des journaux", "Système"],
    "metrics-observability": ["Métriques et observabilité", "Tableau de bord des métriques en direct, signaux clés et alertes", "Système"],
    "admin-management": ["Gestion des administrateurs et RBAC", "Comptes privilégiés, rôles et contrôle d’accès", "Système"],
};

const articles: Record<string, ArticleCopy> = {
    "lockout-policy": [
        "Que se passe-t-il si je saisis trop souvent un mot de passe incorrect ?",
        "Après plusieurs tentatives de connexion infructueuses, votre compte est temporairement verrouillé. Le verrouillage est progressif : à chaque cycle suivant, le nombre de tentatives autorisées diminue et le délai avant de pouvoir réessayer augmente. Si vous épuisez tous les cycles de verrouillage, le compte cesse complètement d’accepter les connexions et le reste jusqu’à ce qu’un administrateur réinitialise votre mot de passe.",
        ["votre compte est temporairement verrouillé", "à chaque cycle suivant, le nombre de tentatives autorisées diminue et le délai avant de pouvoir réessayer augmente", "jusqu’à ce qu’un administrateur réinitialise votre mot de passe"],
        ["mot de passe", "verrouillage", "connexion", "compte verrouillé", "tentatives infructueuses", "bloqué", "réinitialisation"],
    ],
    "lockout-escalation": [
        "Combien de temps dure un verrouillage de connexion et s’aggrave-t-il à chaque fois ?",
        "Oui, il s’intensifie volontairement. Le premier verrouillage est bref : un court délai de récupération, puis vous pouvez réessayer. Mais à chaque nouveau verrouillage, deux choses se resserrent : le nombre de tentatives autorisées avant le verrouillage suivant diminue et le délai avant de réessayer s’allonge. Ce mécanisme vise à ralentir les personnes qui essaient de deviner votre mot de passe tout en vous gênant peu si vous avez simplement fait une ou deux erreurs de saisie. Si vous échouez à toutes les étapes, le compte cesse complètement d’accepter les connexions ; seul un administrateur peut le réactiver en réinitialisant votre mot de passe. À ce stade, attendre ne sert plus à rien.",
        ["Le premier verrouillage est bref", "à chaque nouveau verrouillage, deux choses se resserrent", "le compte cesse complètement d’accepter les connexions"],
        ["verrouillage", "escalade", "progressif", "délai d’attente", "nouvelle tentative", "tentatives"],
    ],
    "session-timeout": [
        "Pourquoi ai-je été déconnecté après une période d’inactivité ?",
        "Votre session utilise un jeton d’accès de courte durée, qui expire au bout d’environ trente minutes. À son expiration, le serveur signale l’expiration de la session et l’application vous ramène à l’écran de connexion afin que personne ne puisse utiliser une session laissée sans surveillance. Lorsque vous êtes actif, un jeton de plus longue durée renouvelle discrètement le jeton court en arrière-plan ; une session de travail normale se poursuit donc sans vous demander de vous reconnecter.",
        ["expire au bout d’environ trente minutes", "vous ramène à l’écran de connexion", "Lorsque vous êtes actif, un jeton de plus longue durée renouvelle discrètement le jeton court en arrière-plan"],
        ["session", "délai d’expiration", "inactivité", "déconnecté", "expiration", "jeton"],
    ],
    "credentials-safe": [
        "Où mon mot de passe est-il stocké et la page peut-elle lire mon jeton de connexion ?",
        "Votre mot de passe n’est jamais stocké en texte brut : seul son hachage cryptographique à sens unique est conservé, si bien que même un administrateur ne peut pas le relire. Après une connexion réussie, le serveur place votre session dans un cookie sécurisé géré par le navigateur, que le JavaScript de la page ne peut pas lire. Un script exécuté dans votre navigateur ne peut donc pas récupérer votre jeton de session ; ce jeton est automatiquement envoyé avec chaque requête sans que la page le détienne jamais.",
        ["n’est jamais stocké en texte brut", "cookie sécurisé géré par le navigateur, que le JavaScript de la page ne peut pas lire"],
        ["mot de passe", "hachage", "cookie", "jeton", "sécurité", "identifiants", "httponly"],
    ],
    "wrong-password-message": [
        "Pourquoi un nom d’utilisateur incorrect affiche-t-il le même message qu’un mot de passe incorrect ?",
        "C’est intentionnel. Un nom d’utilisateur inconnu et un nom d’utilisateur valide accompagné d’un mot de passe incorrect renvoient exactement le même message. Si l’application indiquait « utilisateur inexistant » dans un cas et « mot de passe incorrect » dans l’autre, quelqu’un pourrait interroger le formulaire de connexion pour découvrir les noms d’utilisateur existants. Une réponse identique dans les deux cas protège cette information.",
        ["renvoient exactement le même message"],
        ["erreur", "identifiants invalides", "nom d’utilisateur", "énumération", "sécurité", "connexion"],
    ],
    "what-is-this": [
        "De quelle application s’agit-il ?",
        "Il s’agit d’un modèle de démarrage : une structure d’application Web fonctionnelle sur laquelle vous pouvez bâtir un véritable produit. Elle fournit les éléments nécessaires à toute application sérieuse, mais que personne ne souhaite reconstruire : connexion sécurisée, accès fondé sur les rôles, système de conception personnalisable, journalisation des requêtes, métriques en direct, gestion des erreurs et couche de base de données. Les écrans d’exemple sont des références qui montrent le fonctionnement de chaque élément.",
        ["un modèle de démarrage", "connexion sécurisée, accès fondé sur les rôles, système de conception personnalisable, journalisation des requêtes, métriques en direct"],
        ["premiers pas", "modèle", "aperçu", "introduction", "qu’est-ce que c’est"],
    ],
    "landing-pages": [
        "Sur quelle page arrive-t-on à l’ouverture de l’application ou après la connexion ?",
        "À l’ouverture de l’application, vous arrivez sur la page d’accueil publique, qui présente le modèle et comprend une démonstration de sécurité en direct. Après la connexion, vous êtes redirigé vers votre tableau de bord : une page d’accueil personnalisée qui vous salue par votre nom et n’affiche que les raccourcis autorisés pour votre rôle. Si aucun raccourci n’est disponible pour un rôle, un état vide explicite s’affiche plutôt que des espaces réservés vides.",
        ["la page d’accueil publique", "votre tableau de bord", "n’affiche que les raccourcis autorisés pour votre rôle"],
        ["accueil", "tableau de bord", "page d’arrivée", "premiers pas", "navigation"],
    ],
    "find-help": [
        "Comment trouver des réponses à des questions comme celles-ci ?",
        "Deux possibilités. Ce centre d’aide est la bibliothèque complète : parcourez les catégories à droite ou utilisez le champ de recherche en haut pour trouver directement une réponse. Ailleurs dans l’application, un bouton d’aide flottant se trouve en bas à droite : cliquez dessus (ou appuyez sur Ctrl+K) pour rechercher les mêmes réponses sans quitter la page actuelle.",
        ["utilisez le champ de recherche en haut", "un bouton d’aide flottant se trouve en bas à droite"],
        ["aide", "recherche", "assistant", "premiers pas", "assistance", "ctrl+k"],
    ],
    "dark-mode": [
        "Comment passer du mode clair au mode sombre ?",
        "Ouvrez le panneau de personnalisation et choisissez un mode de couleurs : Clair, Sombre ou Système. Le mode Système suit les préférences de votre système d’exploitation et se met à jour en temps réel si vous passez du mode clair au mode sombre, ou inversement. Votre choix est enregistré sur cet appareil et sera conservé lors de votre prochaine visite.",
        ["Clair, Sombre ou Système", "Le mode Système suit les préférences de votre système d’exploitation"],
        ["mode sombre", "mode clair", "thème", "apparence", "système", "jeu de couleurs"],
    ],
    "accent-palette": [
        "Puis-je modifier les couleurs d’accentuation de l’application ?",
        "Oui. Choisissez une palette prédéfinie ou une couleur personnalisée ; l’application en déduit un jeu de couleurs harmonieux. Dès votre choix, toutes les couleurs d’accentuation de l’application changent — boutons, liens, surbrillances et graphiques — car elles utilisent les mêmes variables de couleur. Le texte et les icônes restent lisibles avec toutes les palettes, car l’application recalcule automatiquement le contraste en mode clair comme en mode sombre.",
        ["une couleur personnalisée ; l’application en déduit un jeu de couleurs harmonieux", "recalcule automatiquement le contraste"],
        ["palette", "accentuation", "couleur", "couleur personnalisée", "apparence", "thème"],
    ],
    "layout-transparency": [
        "À quoi servent les options de mise en page et de transparence ?",
        "La mise en page permet de choisir entre une barre latérale à gauche et une barre de navigation en haut : sélectionnez celle qui vous convient. La transparence active ou désactive les effets de fond dépoli et flou derrière les panneaux et les fenêtres modales ; la désactiver donne des surfaces unies, parfois plus reposantes ou plus rapides sur du matériel ancien. Ces deux préférences sont enregistrées sur cet appareil.",
        ["une barre latérale à gauche et une barre de navigation en haut", "La transparence active ou désactive les effets de fond dépoli et flou"],
        ["mise en page", "barre latérale", "barre supérieure", "transparence", "flou", "apparence"],
    ],
    "personalize-stored": [
        "Mes paramètres d’apparence sont-ils synchronisés entre mes appareils ?",
        "Non : la personnalisation reste entièrement locale. Le mode, la palette, la mise en page et la transparence sont enregistrés uniquement dans ce navigateur et ne sont jamais envoyés au serveur. Ils se chargent donc instantanément et fonctionnent même avant la connexion, mais vous devrez les définir à nouveau sur un autre appareil ou navigateur.",
        ["enregistrés uniquement dans ce navigateur", "ne sont jamais envoyés au serveur"],
        ["personnalisation", "synchronisation", "local", "stockage", "appareil", "paramètres"],
    ],
    "where-changelog": [
        "Où consulter les modifications apportées entre les versions ?",
        "La page Historique des versions répertorie chaque entrée de version : une date, un numéro de version, un titre et une liste à puces des modifications. Elle est publique et peut donc être consultée avant la connexion ; le badge de version affiché dans l’application reprend la version de l’entrée la plus récente.",
        ["une date, un numéro de version, un titre et une liste à puces des modifications", "Elle est publique"],
        ["journal des modifications", "version", "notes de version", "historique", "mises à jour"],
    ],
    "version-badge": [
        "Que signifie le badge de version à côté du nom de l’application ?",
        "Il indique la version actuelle et son stade de publication. Une version suit plusieurs étapes — développement, alpha, bêta, version candidate, puis stable — et le badge reflète le stade de l’entrée publiée la plus récente. Un badge antérieur à la version stable signale que la version est encore en cours de maturation ; un badge stable signifie qu’il s’agit d’une version finalisée.",
        ["développement, alpha, bêta, version candidate, puis stable", "un badge stable signifie qu’il s’agit d’une version finalisée"],
        ["version", "badge", "étape", "stable", "bêta", "cycle de publication", "semver"],
    ],
    "money-exact": [
        "Pourquoi l’application traite-t-elle les montants avec autant de précaution ?",
        "Les nombres informatiques ordinaires ne peuvent pas représenter exactement de nombreuses valeurs décimales : par exemple, 0,1 plus 0,2 ne donne pas exactement 0,3. Ce résultat est inacceptable pour des montants ; l’application conserve donc chaque montant comme valeur décimale exacte, sans arrondi pendant le calcul. Un montant n’est formaté que pour l’affichage ; sa valeur exacte est toujours préservée en interne.",
        ["valeur décimale exacte, sans arrondi pendant le calcul", "sa valeur exacte est toujours préservée en interne"],
        ["montant", "devise", "décimal", "arrondi", "exact", "précision"],
    ],
    "display-vs-stored": [
        "Pourquoi un montant affiché peut-il avoir moins de décimales que celui saisi ?",
        "Chaque devise possède une échelle d’affichage, c’est-à-dire le nombre de décimales affichées à l’écran. La plupart des devises en affichent deux ; certaines n’en affichent aucune, comme le yen japonais, et quelques-unes en affichent trois. Cela ne concerne que la présentation. La valeur stockée conserve toute sa précision : un montant affiché avec deux décimales est formaté, et non arrondi ; sa valeur exacte demeure intacte en arrière-plan.",
        ["le nombre de décimales affichées à l’écran", "formaté, et non arrondi"],
        ["affichage", "décimales", "échelle", "devise", "format", "arrondi"],
    ],
    "money-inert": [
        "Cette application prélève-t-elle de l’argent ou contient-elle un portefeuille ?",
        "Non. La capacité monétaire est une boîte à outils, pas un produit. Il n’y a ni portefeuille, ni registre, ni écran de paiement : seulement une base décimale exacte sur laquelle un projet peut construire une fonctionnalité monétaire. Tant qu’aucune devise de base n’est configurée, le mécanisme monétaire reste entièrement inactif.",
        ["une boîte à outils, pas un produit", "reste entièrement inactif"],
        ["montant", "portefeuille", "paiement", "capacité", "devise", "boîte à outils"],
    ],
    "home-vs-dashboard": [
        "Quelle est la différence entre l’accueil et le tableau de bord ?",
        "L’accueil est la page publique : tout le monde peut la consulter et elle présente le modèle avec une démonstration de sécurité en direct. Le tableau de bord est la page où arrive chaque utilisateur après sa connexion. Il vous salue personnellement et affiche les raccourcis accessibles à votre rôle ; deux rôles différents voient donc des tableaux de bord différents.",
        ["L’accueil est la page publique", "Le tableau de bord est la page où arrive chaque utilisateur après sa connexion"],
        ["accueil", "tableau de bord", "page d’arrivée", "public", "raccourcis"],
    ],
    "security-demo": [
        "Qu’est-ce que la démonstration de sécurité en direct sur la page d’accueil ?",
        "Il s’agit d’un panneau qui envoie des requêtes malveillantes représentatives au backend en cours d’exécution et indique si chacune a été bloquée. C’est une démonstration réelle, pas une simulation : elle montre que les couches de sécurité de l’application interceptent effectivement les types d’attaques qu’elles sont conçues pour arrêter.",
        ["envoie des requêtes malveillantes représentatives au backend en cours d’exécution", "une démonstration réelle, pas une simulation"],
        ["démonstration de sécurité", "accueil", "attaque", "bloqué", "défense", "en direct"],
    ],
    "dashboard-shortcuts": [
        "Pourquoi mes raccourcis du tableau de bord diffèrent-ils de ceux d’un collègue ?",
        "Chaque raccourci indique les rôles autorisés à l’utiliser ; le tableau de bord n’affiche que ceux qui correspondent à votre rôle. Un rôle plus privilégié voit davantage de raccourcis et un rôle de base en voit moins. Ce filtre facilite l’utilisation, mais ne remplace pas les contrôles d’accès : le serveur vérifie toujours les autorisations de chaque requête, quels que soient les éléments affichés dans le tableau de bord.",
        ["n’affiche que ceux qui correspondent à votre rôle", "le serveur vérifie toujours les autorisations de chaque requête"],
        ["tableau de bord", "raccourcis", "rôle", "autorisations", "accès"],
    ],
    "full-page-vs-inline": [
        "Pourquoi certaines erreurs occupent-elles tout l’écran alors que d’autres restent à leur place ?",
        "L’application distingue deux types d’échec. Un écran complet ne s’affiche que lorsque l’écran actuel ne peut réellement pas continuer : votre session a pris fin, toute l’application est soumise à une limitation de débit ou le serveur ne répond pas. Les autres cas — message de validation, refus d’autorisation ou conflit d’enregistrement — restent affichés là où vous travaillez, afin que vous ne perdiez pas un formulaire partiellement rempli pour découvrir simplement une erreur de validation.",
        ["Un écran complet ne s’affiche que lorsque l’écran actuel ne peut réellement pas continuer", "restent affichés là où vous travaillez", "vous ne perdiez pas un formulaire partiellement rempli"],
        ["erreur", "plein écran", "intégrée", "interruption", "validation", "dépannage"],
    ],
    "error-envelope": [
        "Pourquoi les messages d’erreur sont-ils cohérents et ne révèlent-ils jamais de détails techniques bruts ?",
        "Chaque erreur serveur passe par un classificateur unique et revient sous une forme prévisible : statut, code stable, titre et message explicite. Le texte brut de la base de données, la requête et la trace de pile restent dans le journal du serveur, où les opérateurs peuvent les consulter ; vous ne voyez que la version assainie et sûre. Les détails internes sensibles ne sont donc pas exposés dans le navigateur, tandis qu’un ID de requête permet à l’assistance de retrouver l’erreur précise.",
        ["un classificateur unique", "Le texte brut de la base de données, la requête et la trace de pile restent dans le journal du serveur", "un ID de requête permet à l’assistance de retrouver l’erreur précise"],
        ["erreur", "message", "enveloppe", "ID de requête", "dépannage", "journal"],
    ],
    "what-to-do": [
        "J’ai rencontré une erreur : que dois-je faire ?",
        "Commencez par lire le message : la plupart des erreurs concernent la validation ou les autorisations et indiquent ce qu’il faut corriger. Si l’application vous a renvoyé à l’écran de connexion, votre session a simplement expiré : reconnectez-vous et reprenez votre travail. Si un écran d’indisponibilité du service apparaît, patientez un instant puis réessayez ; le problème se résout généralement de lui-même. S’il persiste, notez l’ID de requête affiché dans l’erreur et transmettez-le à votre administrateur pour qu’il retrouve la ligne correspondante dans le journal du serveur.",
        ["Commencez par lire le message", "reconnectez-vous et reprenez votre travail", "notez l’ID de requête"],
        ["erreur", "dépannage", "que faire", "réessayer", "ID de requête", "assistance"],
    ],
    "server-outage-lock": [
        "Pourquoi la page s’estompe-t-elle, affiche-t-elle « Redirection dans », puis me redirige-t-elle lorsque le serveur est indisponible ?",
        "C’est intentionnel. Tant que le message en haut indique que le serveur redémarre ou est inaccessible, les boutons, liens et champs de la page sont suspendus : ils paraissent estompés et un clic n’a aucun effet, pour éviter de remplir un formulaire dont l’enregistrement échouerait. Vous pouvez toujours lire et faire défiler la page ; le message en haut, les notifications, le bouton clair/sombre et le × de fermeture d’une fenêtre ouverte restent actifs. Un compte à rebours près du message (« Redirection dans 57 s ») mène à l’écran « Service indisponible » une minute après le début du problème. Cet écran mémorise la page consultée, afin que « Reprendre là où vous en étiez » vous y ramène lorsque le serveur sera rétabli. Si le serveur répond avant la fin du compte à rebours, le message indique « De nouveau en ligne. » et tout fonctionne sans actualisation. La suspension n’est qu’une aide visuelle : le serveur continue de vérifier chaque requête indépendamment.",
        ["C’est intentionnel.", "Vous pouvez toujours lire et faire défiler la page", "une minute après le début du problème", "« Reprendre là où vous en étiez » vous y ramène lorsque le serveur sera rétabli", "tout fonctionne sans actualisation"],
        ["grisé", "estompé", "clic impossible", "suspendu", "verrouillé", "panne", "serveur indisponible", "redirection", "compte à rebours", "service indisponible", "de nouveau en ligne"],
    ],
    "how-db-works": [
        "Comment l’application se connecte-t-elle à la base de données ?",
        "L’application communique avec Oracle au moyen de connexions regroupées dans des pools : un ensemble géré de connexions prêtes à l’emploi que les requêtes empruntent puis rendent, au lieu d’en ouvrir une nouvelle à chaque fois. Les pools sont créés à la première utilisation et reconstruits automatiquement avec temporisation si la base est momentanément inaccessible. Un contrôle d’état surveille chaque pool pour détecter et rétablir les défaillances au lieu de laisser les performances se dégrader silencieusement.",
        ["connexions regroupées dans des pools", "créés à la première utilisation", "Un contrôle d’état surveille chaque pool"],
        ["base de données", "oracle", "connexion", "pool", "état", "temporisation"],
    ],
    "no-raw-sql": [
        "Les développeurs écrivent-ils du SQL brut et est-il protégé contre les injections ?",
        "Le SQL brut n’est pas écrit à la main pour l’accès courant aux données. L’application utilise une couche de requête qui transforme des demandes structurées en instructions sûres : chaque valeur transmise est liée comme paramètre et chaque nom de table ou de colonne est entre guillemets. Aucune valeur ne pouvant être concaténée dans une requête, l’attaque par injection courante ne dispose tout simplement d’aucune surface exploitable.",
        ["chaque valeur transmise est liée comme paramètre", "l’attaque par injection courante ne dispose tout simplement d’aucune surface exploitable"],
        ["sql", "injection", "sécurité", "variable de liaison", "requête", "base de données", "sécurité"],
    ],
    "demo-mode": [
        "L’application peut-elle fonctionner entièrement sans base de données ?",
        "Oui. Le mode démo remplace la base de données réelle par un magasin de données fictives en mémoire. La même connexion, les mêmes vérifications de mots de passe et le même comportement fonctionnent sans changement : seules les données fictives remplacent Oracle. Ce mode convient parfaitement à l’évaluation ou à la démonstration de l’application sans avoir à mettre en place une base de données.",
        ["remplace la base de données réelle par un magasin de données fictives en mémoire", "fonctionnent sans changement"],
        ["mode démo", "base de données", "données fictives", "sans base de données", "en mémoire", "hors ligne"],
    ],
    "what-is-mira": [
        "Qu’est-ce que la couche de requête de style document ?",
        "C’est une couche de données qui permet au code d’interagir avec la base au moyen de commandes familières structurées comme des documents — trouver un élément, en mettre un à jour ou en insérer un — au lieu d’écrire le SQL à la main. En coulisses, chacune de ces commandes est traduite en instruction Oracle paramétrée correcte. Les développeurs disposent d’une interface ergonomique et lisible ; la base de données reçoit toujours du SQL sûr et correct.",
        ["commandes familières structurées comme des documents", "chacune de ces commandes est traduite en instruction Oracle paramétrée correcte"],
        ["orm", "mira", "requête", "document", "style mongodb", "base de données"],
    ],
    "lazy-cursor": [
        "Quand une requête est-elle réellement exécutée ?",
        "Les requêtes sont différées. Décrire une requête — les enregistrements à trouver, leur ordre de tri ou leur nombre — ne déclenche rien en soi. La base de données n’est sollicitée que lorsque vous demandez le résultat, à l’étape terminale qui le récupère effectivement. Vous pouvez ainsi composer une requête par étapes sans effectuer d’aller-retour vers la base avant d’avoir réellement besoin des données.",
        ["Les requêtes sont différées", "La base de données n’est sollicitée que lorsque vous demandez le résultat"],
        ["requête", "différé", "curseur", "orm", "mira", "performance"],
    ],
    "advanced-unused": [
        "L’application utilise-t-elle toutes les capacités de cette couche de données ?",
        "Seulement une partie. Les écrans du modèle effectuent des lectures et écritures simples via un seul pool de connexions. Les capacités plus avancées — pipelines d’agrégation, jointures entre tables, fonctions de fenêtrage et requêtes hiérarchiques — sont fournies, mais restent inutilisées jusqu’à ce qu’un projet en ait besoin.",
        ["Seulement une partie", "sont fournies, mais restent inutilisées"],
        ["orm", "mira", "agrégation", "jointures", "avancé", "inutilisé", "capacité"],
    ],
    "how-cache-works": [
        "Comment fonctionne la mise en cache dans cette application ?",
        "Le backend conserve un cache en mémoire dans le processus : certaines requêtes de lecture sont mémorisées brièvement afin qu’une répétition puisse obtenir une réponse depuis la mémoire au lieu de solliciter à nouveau la base de données. Chaque zone mise en cache appartient à un magasin nommé doté de ses propres paramètres. Aucun serveur de cache externe n’est utilisé : le cache se trouve dans l’application en cours d’exécution.",
        ["un cache en mémoire dans le processus", "obtenir une réponse depuis la mémoire au lieu de solliciter à nouveau la base de données"],
        ["cache", "mise en cache", "performance", "lecture", "magasin", "mémoire"],
    ],
    "cache-invalidation": [
        "Comment l’application évite-t-elle de servir des données en cache périmées après une modification ?",
        "La difficulté de la mise en cache n’est pas de stocker les données, mais de savoir quand les supprimer. Lorsqu’une requête modifie des données, l’application efface les entrées de cache concernées afin que la lecture suivante les reconstruise à partir de la source. Si l’application fonctionne avec plusieurs processus de travail, l’invalidation effectuée sur l’un d’eux est relayée aux autres : aucun processus ne continue ainsi à servir une ancienne copie après une modification.",
        ["efface les entrées de cache concernées", "relayée aux autres", "aucun processus ne continue ainsi à servir une ancienne copie"],
        ["cache", "invalidation", "périmé", "à jour", "processus de travail", "cluster"],
    ],
    "cache-stampede": [
        "Que se passe-t-il si de nombreuses requêtes ne trouvent rien dans le cache au même moment ?",
        "L’application regroupe ces requêtes. Si plusieurs demandent simultanément les mêmes données absentes du cache, une seule effectue réellement le travail coûteux ; les autres attendent et partagent ce résultat unique. Cela évite qu’une rafale de requêtes identiques ne se rue sur la base de données pour la même valeur au même moment.",
        ["une seule effectue réellement le travail coûteux", "les autres attendent et partagent ce résultat unique"],
        ["cache", "ruée", "exécution unique", "regroupement", "concurrence", "performance"],
    ],
    "what-is-cors": [
        "Qu’est-ce que CORS et pourquoi l’application l’applique-t-elle ?",
        "CORS détermine quels sites Web peuvent envoyer des requêtes à cette API depuis un navigateur. Par défaut, un navigateur bloque les appels d’une page vers une API située sur un autre site ; l’application définit une liste explicite d’origines de confiance afin que seul votre propre frontend puisse communiquer avec l’API. Une requête provenant d’une origine non répertoriée est refusée avant d’atteindre la logique applicative.",
        ["détermine quels sites Web peuvent envoyer des requêtes", "une liste explicite d’origines de confiance", "est refusée avant d’atteindre la logique applicative"],
        ["cors", "origine", "liste d’autorisation", "inter-origines", "navigateur", "sécurité"],
    ],
    "configure-cors": [
        "Où configurer les origines autorisées ?",
        "Les origines autorisées sont définies dans la configuration, pas dans le code : l’ajout d’une nouvelle adresse frontend est donc une modification d’environnement, et non une modification de code. Si vous déployez le frontend sur un nouveau domaine et que les requêtes commencent à être bloquées, l’ajout de ce domaine au paramètre des origines autorisées est presque toujours la solution.",
        ["définies dans la configuration, pas dans le code", "l’ajout de ce domaine au paramètre des origines autorisées est presque toujours la solution"],
        ["cors", "configurer", "origine", "domaine", "bloqué", "configuration", "environnement"],
    ],
    "middleware-chain": [
        "Que devient une requête entre son arrivée et son traitement ?",
        "Avant que le code d’une fonctionnalité ne la voie, chaque requête traverse une séquence fixe et ordonnée de vérifications. Dans l’ordre : en-têtes de sécurité, filtre de sécurité, ajout d’un ID de requête, analyse du corps, mesure du temps de réponse, compression, contrôle inter-origines, analyse des cookies, protection contre les requêtes intersites et limitation de débit. Seules les requêtes qui franchissent tous ces contrôles atteignent la route qui effectue le travail.",
        ["une séquence fixe et ordonnée de vérifications", "Seules les requêtes qui franchissent tous ces contrôles atteignent la route"],
        ["middleware", "requête", "cycle de vie", "chaîne", "ordre", "pipeline"],
    ],
    "order-matters": [
        "Pourquoi l’ordre de ces vérifications est-il important ?",
        "Parce que chaque étape dépend des précédentes. Les en-têtes de sécurité interviennent d’abord pour s’appliquer à tout. L’ID de requête est ajouté tôt afin que chaque étape suivante et chaque ligne de journal puissent être rattachées à cette requête. L’analyse du corps doit avoir lieu avant qu’une étape ne tente de le lire. L’ordre est délibéré et fixe : le modifier romprait les garanties sur lesquelles chaque étape s’appuie.",
        ["chaque étape dépend des précédentes", "L’ordre est délibéré et fixe"],
        ["middleware", "ordre", "séquence", "ID de requête", "cycle de vie", "dépendance"],
    ],
    "error-catch-all": [
        "Qu’est-ce qui intercepte une requête sans route correspondante ou qui déclenche une erreur ?",
        "Deux gestionnaires se trouvent tout à la fin de la chaîne. Toute requête sans route correspondante aboutit à un gestionnaire de route introuvable ; toute requête qui déclenche une erreur ou échoue est transmise à un gestionnaire d’erreurs global, qui la convertit en réponse d’erreur standard de l’application. Ils sont volontairement montés en dernier, car un gestionnaire d’erreurs ne peut intercepter que ce qui a été enregistré avant lui.",
        ["un gestionnaire de route introuvable", "un gestionnaire d’erreurs global", "volontairement montés en dernier"],
        ["erreur", "404", "introuvable", "gestionnaire", "middleware", "cycle de vie"],
    ],
    "boot-guard": [
        "Qu’est-ce que le contrôle de démarrage exécuté au lancement ?",
        "Au démarrage du serveur, sa configuration est validée avant toute autre opération. Le contrôle vérifie que chaque secret requis est présent, suffisamment long et ne contient plus la valeur d’exemple du modèle. En production, si un élément manque ou est dangereux, le processus refuse de démarrer au lieu de se lancer dans un état non sécurisé. Cette vérification en échec fermé transforme une mauvaise configuration en erreur de démarrage explicite plutôt qu’en vulnérabilité silencieuse.",
        ["sa configuration est validée avant toute autre opération", "le processus refuse de démarrer au lieu de se lancer dans un état non sécurisé", "échec fermé"],
        ["démarrage", "lancement", "configuration", "secrets", "validation", "échec fermé"],
    ],
    clustering: [
        "Le serveur fonctionne-t-il en un seul processus ou en plusieurs ?",
        "Il peut fonctionner en cluster de processus de travail pour utiliser plusieurs cœurs de processeur, ou avec un seul processus de travail. En cluster, un processus est élu responsable des tâches planifiées afin qu’une tâche récurrente ne s’exécute pas plusieurs fois. Si un processus de travail plante, il est remplacé ; l’arrêt est progressif et laisse les requêtes en cours se terminer avant la fermeture du processus.",
        ["cluster de processus de travail", "un processus est élu responsable des tâches planifiées", "l’arrêt est progressif"],
        ["cluster", "processus de travail", "processus", "responsable", "arrêt", "démarrage"],
    ],
    "pkg-build": [
        "Comment le backend est-il empaqueté pour le déploiement ?",
        "Le backend peut être compilé en un exécutable autonome unique, qui fonctionne sans installation d’un environnement d’exécution distinct sur la machine cible. Certains composants natifs ne pouvant être intégrés à cet exécutable sont copiés à ses côtés lors de la compilation afin qu’il puisse les trouver à l’exécution. La configuration est lue dans un fichier situé à côté de l’exécutable ; l’application fonctionne donc quel que soit le dossier depuis lequel elle est lancée.",
        ["un exécutable autonome unique", "La configuration est lue dans un fichier situé à côté de l’exécutable"],
        ["compilation", "bun", "exécutable", "déploiement", "paquet", "natif"],
    ],
    "two-records": [
        "Quelles informations l’application consigne-t-elle pour chaque requête ?",
        "Chaque requête produit deux enregistrements indépendants. Le premier consiste en lignes de journal en texte brut sur disque, regroupées par gravité, chacune portant un horodatage, la machine, le processus et l’identifiant de corrélation de la requête. Le second est une ligne structurée dans une table d’audit, qui indique la méthode, le point de terminaison, le statut, la durée, l’adresse du client et l’auteur de la requête. La ligne d’audit est écrite après l’envoi de la réponse, afin que la journalisation ne ralentisse pas l’utilisateur.",
        ["deux enregistrements indépendants", "lignes de journal en texte brut sur disque", "une ligne structurée dans une table d’audit"],
        ["journalisation", "audit", "journal", "enregistrement", "requête", "trace"],
    ],
    "request-id-trace": [
        "Comment retracer tout ce qu’une seule requête a fait ?",
        "À l’aide de son ID de requête. Un identifiant unique est attribué dès son arrivée ; il est ajouté à la réponse, inscrit dans chaque ligne de journal produite et enregistré dans sa ligne d’audit. À partir d’une ligne d’audit, vous pouvez retrouver toutes les lignes de journal écrites par cette requête : un seul identifiant relie toute son histoire, ce qui est précisément le but de cette conception.",
        ["À l’aide de son ID de requête", "un seul identifiant relie toute son histoire"],
        ["ID de requête", "trace", "corrélation", "journalisation", "audit", "débogage"],
    ],
    redaction: [
        "Les valeurs sensibles sont-elles exclues des journaux ?",
        "Oui : les identifiants et les données personnelles sont masqués avant toute écriture. Deux listes de masquage distinctes sont volontairement utilisées : les lignes de journal masquent les identifiants et les données personnelles, tandis que l’enregistrement d’audit utilise une liste plus restreinte, limitée aux identifiants. Cette colonne d’audit sert d’élément de preuve en cas d’investigation ; un masquage excessif y détruirait silencieusement des détails dont une enquête aura besoin plus tard.",
        ["les identifiants et les données personnelles sont masqués avant toute écriture", "Deux listes de masquage distinctes"],
        ["masquage", "sensible", "identifiants", "confidentialité", "journalisation", "audit"],
    ],
    "browse-logs": [
        "Où consulter les journaux et les enregistrements d’audit ?",
        "Sur la page Journalisation et observabilité, réservée au rôle le plus élevé. La section Journaux d’audit propose deux vues : la première consulte la piste d’audit stockée dans la base de données, avec statistiques, tableau filtrable et trace par requête ; la seconde consulte les fichiers journaux sur disque par niveau de gravité et propose un flux en direct des nouvelles lignes au fur et à mesure de leur écriture.",
        ["la page Journalisation et observabilité", "un flux en direct des nouvelles lignes au fur et à mesure de leur écriture"],
        ["journaux", "consulter", "piste d’audit", "flux en direct", "observabilité", "journalisation"],
    ],
    "how-metrics-work": [
        "Comment l’application mesure-t-elle ses propres performances ?",
        "Elle se mesure sans outil de surveillance externe. L’application tient un relevé continu de la durée de chaque route, du nombre de requêtes traitées et de leur fréquence d’échec, ainsi que des sondes d’état exécutées en arrière-plan. L’enregistrement d’une requête reste peu coûteux : les valeurs ne sont triées et résumées qu’à l’ouverture du tableau de bord.",
        ["sans outil de surveillance externe", "durée de chaque route, du nombre de requêtes traitées et de leur fréquence d’échec"],
        ["métriques", "observabilité", "performance", "surveillance", "tableau de bord", "télémétrie"],
    ],
    "golden-signals": [
        "Comment lire le tableau de bord des métriques ?",
        "Les vignettes de l’onglet Vue d’ensemble montrent les quatre signaux clés d’un service en bonne santé. La latence correspond à la durée des requêtes ; les percentiles élevés sont utilisés pour ne pas masquer les valeurs lentes atypiques par la moyenne. Le trafic indique le nombre de requêtes traitées. Les erreurs indiquent la proportion de requêtes en échec. La saturation représente le niveau d’occupation du système : mémoire, latence de la boucle d’événements et utilisation du pool de base de données. Les ventilations par route ci-dessous permettent de trouver le point de terminaison précis qui est lent ou en erreur.",
        ["les quatre signaux clés", "La latence", "Le trafic", "Les erreurs", "La saturation"],
        ["métriques", "tableau de bord", "signaux clés", "latence", "trafic", "erreurs", "saturation"],
    ],
    alerts: [
        "Comment fonctionnent les alertes de métriques et pourquoi n’inondent-elles pas les utilisateurs ?",
        "Un ensemble de règles est évalué à partir des mesures récentes afin de déterminer si un état est anormal. Les notifications ne sont envoyées qu’en cas de transition — déclenchement initial, aggravation ou rétablissement d’une alerte — et non à chaque vérification. Un problème stable contrôlé chaque minute générerait sinon toujours la même alerte ; ne consigner que les changements rend les notifications utiles.",
        ["Les notifications ne sont envoyées qu’en cas de transition", "ne consigner que les changements rend les notifications utiles"],
        ["alertes", "métriques", "notification", "transition", "règles", "observabilité"],
    ],
    "frontend-telemetry": [
        "L’application mesure-t-elle aussi l’expérience dans le navigateur ?",
        "Oui. Le frontend recueille des mesures de performances Web — rapidité avec laquelle la page devient utilisable et stabilité de son affichage — ainsi que les erreurs non interceptées, puis les transmet à l’application. Ces rapports sont volontairement autorisés avant même la connexion, car il s’agit notamment de mesurer la page de connexion que chaque utilisateur voit en premier.",
        ["des mesures de performances Web", "volontairement autorisés avant même la connexion"],
        ["frontend", "télémétrie", "indicateurs Web", "performance", "navigateur", "métriques"],
    ],
    roles: [
        "Quels rôles existent et que peut faire chacun ?",
        "Les comptes privilégiés possèdent l’un des trois rôles suivants : rôle de base, administrateur ou superadministrateur. L’accès ne repose pas sur une table d’autorisations fixe : chaque action protégée définit sa propre règle en fonction du rôle. En règle générale, les administrateurs gèrent les fonctionnalités courantes, tandis que les superadministrateurs peuvent également accéder aux zones sensibles comme la journalisation, les métriques et la gestion des comptes.",
        ["l’un des trois rôles suivants", "chaque action protégée définit sa propre règle en fonction du rôle"],
        ["rbac", "rôles", "administrateur", "superadministrateur", "contrôle d’accès", "autorisations"],
    ],
    "tamper-evident": [
        "Comment l’application sait-elle qu’une ligne de compte n’a pas été modifiée directement dans la base de données ?",
        "Chaque compte privilégié possède une signature cryptographique calculée à partir de ses champs essentiels. Avant toute modification du compte, l’application recalcule cette signature et refuse l’opération si elle ne correspond pas : une ligne modifiée directement dans la base ne peut donc pas être mise à jour, supprimée ou désactivée tant que sa signature n’est pas réparée. Après chaque modification légitime, la ligne est à nouveau signée pour maintenir cette protection.",
        ["une signature cryptographique calculée à partir de ses champs essentiels", "refuse l’opération si elle ne correspond pas", "une ligne modifiée directement dans la base ne peut donc pas être mise à jour, supprimée ou désactivée"],
        ["signature", "altération", "intégrité", "compte", "rbac", "sécurité"],
    ],
    "safety-guards": [
        "Qu’est-ce qui empêche un administrateur de verrouiller tout le monde ?",
        "Deux protections sont prévues. Avant une suppression ou une désactivation, l’application compte les superadministrateurs actifs restants et refuse l’action si celle-ci devait n’en laisser aucun : le dernier superadministrateur ne peut jamais être supprimé. De plus, un nouveau mot de passe ne peut jamais être défini sur la valeur par défaut connue utilisée pour les réinitialisations ; cette valeur provisoire ne peut donc pas devenir discrètement un identifiant valide.",
        ["le dernier superadministrateur ne peut jamais être supprimé", "un nouveau mot de passe ne peut jamais être défini sur la valeur par défaut connue utilisée pour les réinitialisations"],
        ["protection", "dernier administrateur", "garde-fou", "mot de passe par défaut", "rbac", "verrouillage"],
    ],
    provisioning: [
        "Comment les nouveaux comptes privilégiés sont-ils créés ?",
        "Uniquement depuis l’écran de gestion des comptes : aucune inscription publique n’est proposée. Un administrateur existant crée chaque compte, définit son rôle et peut réinitialiser les mots de passe, réparer une signature endommagée ou désactiver un compte depuis la même liste. Chaque ligne affiche en un coup d’œil le rôle, l’état d’activation et l’intégrité du compte.",
        ["aucune inscription publique n’est proposée", "Un administrateur existant crée chaque compte"],
        ["création de compte", "créer un compte", "administrateur", "inscription", "liste", "rbac"],
    ],
};

const corpus: HelpCorpusCopy = enUS.corpus.map((category) => {
    const categoryTranslation = categoryCopy[category.id]!;
    return {
        ...category,
        label: categoryTranslation[0],
        description: categoryTranslation[1],
        ...(categoryTranslation[2] !== undefined ? { roleGroup: categoryTranslation[2] } : {}),
        articles: category.articles.map((article) => {
            const copy = articles[article.id]!;
            const translatedArticle = {
                ...article,
                question: copy[0],
                answer: copy[1],
                highlight: article.highlight.map((item, index) => ({ ...item, phrase: copy[2][index]! })),
                tags: [...copy[3]],
            };
            if (article.id === "display-vs-stored") {
                return {
                    ...translatedArticle,
                    detail: {
                        ...article.detail!,
                        formula: { ...article.detail!.formula!, label: "Montant affiché", text: "valeur stockée → formatage selon l’échelle d’affichage de la devise (valeur inchangée)" },
                        defList: {
                            ...article.detail!.defList!,
                            label: "Termes",
                            items: [
                                { ...article.detail!.defList!.items[0]!, name: "Valeur stockée", desc: "Montant exact conservé en interne, avec toute sa précision." },
                                { ...article.detail!.defList!.items[1]!, name: "Échelle d’affichage", desc: "Nombre de décimales affichées pour une devise (0, 2 ou 3)." },
                            ],
                        },
                        example: {
                            ...article.detail!.example!,
                            title: "Un montant stocké avec plus de décimales qu’il n’en affiche",
                            steps: [
                                { ...article.detail!.example!.steps[0]!, label: "Valeur stockée" },
                                { ...article.detail!.example!.steps[1]!, label: "Échelle d’affichage de la devise", value: "2 décimales" },
                            ],
                            result: "Affiché comme 1,500.50 — la valeur exacte reste intacte",
                            exampleLabel: "Exemple",
                            resultLabel: "Résultat",
                        },
                        callout: {
                            ...article.detail!.callout!,
                            text: "{mark} Une devise qui affiche moins de décimales n’est formatée que pour améliorer la lisibilité.",
                            mark: "L’affichage n’arrondit jamais la valeur stockée.",
                        },
                    },
                };
            }
            if (article.id === "golden-signals") {
                return {
                    ...translatedArticle,
                    detail: {
                        ...article.detail!,
                        defList: {
                            ...article.detail!.defList!,
                            label: "Les quatre signaux clés",
                            items: [
                                { ...article.detail!.defList!.items[0]!, name: "Latence", desc: "Durée des requêtes, mesurée aux percentiles élevés pour faire ressortir les valeurs lentes atypiques." },
                                { ...article.detail!.defList!.items[1]!, name: "Trafic", desc: "Nombre de requêtes que l’application traite actuellement." },
                                { ...article.detail!.defList!.items[2]!, name: "Erreurs", desc: "Proportion de requêtes qui échouent avec une erreur serveur." },
                                { ...article.detail!.defList!.items[3]!, name: "Saturation", desc: "Niveau d’occupation du système : mémoire, latence de la boucle d’événements et utilisation du pool de base de données." },
                            ],
                        },
                        callout: {
                            ...article.detail!.callout!,
                            text: "Commencez par les vignettes pour obtenir un aperçu de l’état, puis utilisez la {mark} pour repérer le point de terminaison à l’origine du signal anormal.",
                            mark: "ventilation par route",
                        },
                    },
                };
            }
            return translatedArticle;
        }),
    };
});

const fr: HelpText = {
    ...enUS,
    header: {
        titleLead: "Centre ",
        titleAccent: "d’aide",
        subtitle: "Réponses aux questions courantes sur CATHERINE",
    },
    footer: {
        prompt: "Vous ne trouvez pas ce que vous cherchez ?",
        contact: "Contactez votre administrateur système pour obtenir de l’aide.",
    },
    body: {
        nav: {
            landmark: "Catégories d’aide",
            heading: "Catégories",
            searchPlaceholder: "Rechercher dans l’aide…",
            allCategories: "Toutes les catégories",
            articleOne: "{count} article",
            articleMany: "{count} articles",
            categoryOne: "{count} catégorie",
            categoryMany: "{count} catégories",
            tierAdmin: "Administrateur",
            tierSuperAdmin: "Superadministrateur",
            roleScoped: "Selon le rôle",
        },
        panel: {
            empty: "Aucun article disponible.",
            noResults: "Désolé, aucun résultat pour « {query} ».",
            didYouMean: "Vouliez-vous dire",
            clearFilters: "Effacer les filtres",
            resultOne: "{count} résultat pour « {query} »",
            resultMany: "{count} résultats pour « {query} »",
        },
    },
    corpus,
};

export default fr;
