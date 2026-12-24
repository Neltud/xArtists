# Atelier de physique — Jardin des formes

Une seule boule d'essai pédagogique de **2,4 kg**, rayon 42 cm, dans le cercle piéton marqué entre Écho et Orbites (centre −30, −97). Le bouton du parcours extérieur indique l'itinéraire; la visite est libre, sans compte ni récompense. Marcher contre la boule transfère une impulsion et arrête la capsule du joueur au contact. La boule roule, rebondit sur la bordure de sécurité visible, ralentit puis se stabilise. Le HUD indique la vitesse simulée, pas un effet décoratif. E replace la boule sur un point libre; elle tombe réellement sous la gravité avant de se stabiliser.

## Modèle et limites

- Pas de temps existant 1/120 s; accélération verticale 9,81 m/s², intégration semi-implicite.
- Masse, restitution sol 0,40, bordure 0,45, joueur 0,35; résistance au roulement proportionnelle à g (0,17), vitesse maximale de sécurité 8 m/s.
- Capsule horizontale piéton et sphère projetée avec vérification de recouvrement vertical; impulsion calculée avec une masse d'avatar indicative de 75 kg (joueur cinématique, pas simulation complète corps humain).
- Position et orientation simulées alimentent directement le maillage rayé; bordure et plateau visibles.
- La zone entière est piétonne et hors routes/parcelles. Le rayon tient dans ce cercle, et les contacts avec la géométrie suivent le même prédicat de collision du monde. Aucun nouveau collider global, pas de véhicule, de dégâts, de changement PNJ ou de droit foncier.
- Le modèle est un pilote 2,5D simplifié à un corps, **pas** un moteur physique généralisé à tous les objets. Aucune prétention de conservation exacte de l'énergie ou d'aérodynamique, de contact 3D de tous les éléments, de simulation multijoueur ou de restitution d'un objet réel. Pas d'état distant ni de nouvel actif.

Les tests hors ligne vérifient le pas fixe, la chute et le repos, le transfert d'impulsion, l'inertie, le frottement, l'absence de pénétration et les collisions/limites du parcours, la réinitialisation sans chevauchement, le maillage et la véritable fonction de déplacement du jeu.
