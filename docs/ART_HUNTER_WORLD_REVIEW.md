# ART HUNTER — World expansion / review des lieux
## Inventaire statique vérifié dans le code
Sources internes : apps/frontend/src/experience/modules.ts, public/game/city-map.mjs, city-rooms.mjs et module-host.mjs.
45 modules canoniques, 3 bâtiments communautaires, 6 quartiers, 146 configurations de salles (48 × 3, plus 2 galeries du musée). Cette revue confirme la correspondance des registres, pas le fonctionnement complet de chaque service, de chaque salle ou des transactions.
| Quartier | Lieux conservés | Priorité d'amélioration |
|---|---|---|
| Art (11) | Maison xArtists, DAILY, Musée, enchères, œuvres physiques, marketplace, voyages, observatoire, éditions, événements, accueil | Parcours continu, vitrines NFT et exposition accessible |
| Création (7) | xRights, studio, galerie 3D, NFT Factory, jumeaux, Sfumato, médias | Établis et terminaux intégrés, navigation intérieure |
| Intelligence (7) | xOrus, agents, commandement, Lightning, lab, simulation, réseaux | Écrans informatifs avec données vérifiables et commandes explicites |
| Finance (10) | trading, TRO, multichain, staking, liquidité, Hatom, Burnify, DAO, vente, mécénat | Lectures wallet et données réelles ; aucun déclenchement financier automatique |
| Civic (10) | app, xPortal, portfolio, packs, compte, identité, paiements, historique, statut, justice | Interfaces compactes, confidentialité et accès réel aux pages |
| Communauté (3) | Hall, Galerie collective, Maison des créateurs | Espaces sociaux, atelier et exposition |
Le musée dispose d'un modèle de continuité dédié. Les autres bâtiments utilisent encore des scènes de salles et des transitions. Les services natifs restent la référence fonctionnelle ; le terminal 3D n'implémente pas une seconde logique de paiement ni de signature. Les tests navigateur précédents couvraient des pilotes, non chaque salle.
## Géographie
Monde fictif : Aurora (continent principal) et Elysia (île orientale), reliées par un pont. Bornes 575 × 320 unités contre 284 × 170 auparavant (surface englobante ×3,81, pas la superficie émergée). Côte commune au mesh, à la collision et à la minimap. Océan non navigable ; enceinte glaciaire périmétrique non franchissable. Six esplanades accessibles à pied, panneaux contextuels et liens vers les modules canoniques : Côte des artistes (voyages), Observatoire des glaces (académie), Baie de Sfumato (musée), Port d'Elysia (guide), Cap des Lumières (galerie), Plage des Aurores (événements). Pas de nouveaux bâtiments intérieurs, de navigation maritime ni de relief physique vertical continu à ce stade.
## Wallet / HUD
Bouton Wallet, dialogue avec adresse publique enregistrée, solde EGLD exact, nonce, shard, statut, actualisation. Lecture uniquement sur action explicite (ou changement d'adresse/retour de focus pendant dialogue ouvert), API publique MultiversX, aucune clé ni preuve de connexion inférée du stockage. Adresse protocole exclue. Les informations de signature et le wallet Solana restent dans la page canonique. Le panneau ne liste pas les tokens ni NFT ; la page complète le permet. Aucun solde simulé si réseau indisponible.
## Validation
Tests de registre, routes vers les six destinations, collision littorale et pont, géométrie finie et contrat API wallet. Tests navigateur pour la nouvelle destination et l'état anonyme. CI précédente météo : 7/8, échec smoke du site publié. CI nouvelle à valider avant publication. Priorités suivantes : vérification navigateur de tous les bâtiments et salles, relief/terrain 3D avec collision, transport maritime, continuité extérieur-intérieur et UX mobile.
