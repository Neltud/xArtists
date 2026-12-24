# ART HUNTER — notes privées de réalisation (74 s)

Aucun de ces titres, indications techniques ou éléments de narration ne doit être affiché dans le film. **Un seul mouvement de caméra apparent**, sans carton, sous-titre, dialogue, voix ni musique. Tout se raconte par la lumière, les expressions, les gestes et les objets. Ce document est un plan de scène, pas un film publié.

| Temps | Décor réel du jeu | Action / mouvement de caméra |
| --- | --- | --- |
| 0–10 s | Ciel et parvis de la Bourse, crépuscule | Une petite sphère lumineuse intense mais douce descend. La caméra drone plonge lentement avec elle ; ombres, poussière fine et reflets du ciel. Pas de flash brutal. |
| 10–18 s | Parvis | La sphère devient matière, dessin, puis Braise (XA-0037). Maillage abstrait et fragments lumineux évoquent la reconstruction ; aucun code exécutable ou instruction affichée. La caméra continue sans coupe. |
| 18–28 s | Parvis, direction entrée | Le drone s'abaisse à hauteur humaine, glisse derrière Braise et suit une vraie marche articulée de 6 m (parcours testé). |
| 28–36 s | Hall de la Bourse | Passage scénographique continu de la façade au hall. Braise marche vers une sculpture-coffre fictive ; éviter tout passage de caméra à travers un mur. |
| 36–43 s | Même hall | Léger mouvement latéral puis approche du visage. Braise tend la main ; une icône graphique de cadenas fermé apparaît sur la sculpture, sans texte, adresse, secret, interface ou opération réelle. |
| 43–51 s | Même hall | Arc continu autour de Braise et des deux agents. Sourires, épaules qui bougent, rire visible mais aucune parole. Braise sourit à son tour ; ton bienveillant et non violent. |
| 51–60 s | Hall du musée | Transition scénographique progressive : la matière du hall se recompose en volumes de musée autour du mouvement continu de caméra ; Braise rejoint l'Archiviste en marchant. Cette transition n'est pas le déplacement réel du joueur. |
| 60–67 s | Hall du musée | L'Archiviste désigne silencieusement deux anneaux imbriqués (métaphore du consentement partagé), puis l'œuvre originale. Aucun discours ou prétention de sécurité absolue. |
| 67–74 s | Musée | La caméra s'approche de l'œuvre. Braise et la lumière rejoignent le dessin, retour à la matière picturale. Pas de carton final ni CTA écrit. |

## Raccordement technique
- Identité exacte : Braise, XA-0037, `museum-guest-b`, autorisé par le catalogue Genesis ; charger le rig proche existant au lieu de substituer un portrait générique.
- Planificateur `city-heist-story.mjs` : chronologie déterministe, fonctions de parcours testées contre les collisions de la Bourse et du musée. Les repères de scène sont exclusivement internes. Aucun affichage de texte.
- L'intégration doit être distincte de la visite guidée à six scènes. Prévoir un déclenchement consenti et possibilité de quitter en dehors de l'image du film. Aucune modification du parcours guidé existant.
- Le passage des volumes reconstruits relie les plans sans coupe franche ; il faut valider le raccord de lumière et de mouvement, et non prétendre avoir effectué un trajet physique continu entre les bâtiments. Vérifier les trajectoires caméra, profondeur et occlusions au passage de porte.
- Utiliser l'isolation du rendu temporaire de la visite : restaurer position, caméra, inventaire, progression, routes, horloge au saut/à la fermeture. Ne pas appeler `enterInterior`, `visit`, `launchWorldScreen`, ni ouvrir un portefeuille.
- Sur la durée et les mouvements de marche, appliquer `sampleHeistWalk` à la **figure de Braise** seulement, pas au joueur. Les déplacements dans les plans sont testés ; les transitions entre lieux restent à mettre en scène.
- Les agents nécessitent de vrais modèles/animations de sourire-rire, vêtements et rig vérifiés. L'Archiviste existe déjà ; son dialogue actuel ne doit pas être altéré pour la fiction.
- Son éventuel : ambiance et bruitages seuls via le plugin Sound s'il est disponible et demandé. Aucun audio alternatif, voix ou musique. Cette livraison n'inclut aucun média sonore.
- Contexte interne seulement : EGLDHeist annonce un lancement le 14 mai 2024 (954 jours au 24 décembre 2026). Ne pas afficher ce repère, ne pas attester un état de portefeuille non vérifié, ni accéder à un portefeuille réel.
- Avant publication : capture réelle WebGL desktop/mobile, test skip sans état modifié, aucun POST ni demande de portefeuille, vérification des occlusions du coffre, transitions caméra, collisions, éclairage, marche animée et expressions. En cas d'actif indisponible, laisser le film hors publication, pas de remplacement trompeur.
