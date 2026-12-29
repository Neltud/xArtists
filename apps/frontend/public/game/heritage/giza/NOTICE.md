# Gizeh — maquette indépendante à l’échelle réelle

Prototype local, non publié. 1 unité Three.js = 1 mètre. Emprise 1 800 × 1 800 m. Pas de relevé 3D certifié du site, ni affiliation institutionnelle. L'environnement se limite à une visite extérieure et ne représente pas un inventaire de l’ensemble des vestiges.

## Mesures et sources factuelles

- Khéops : moyenne de base du parement 230,363 m, GDFS 2015 (Glen Dash Foundation/AERA) : https://aeraweb.org/projects/gpmp/ ; ancrage WGS84 du mât 29°58′45.05570″ N, 31°08′03.11209″ E, position utilisée comme origine de la maquette. Hauteur actuelle ≈139 m et hauteur originale ≈146,6 m : https://pmc.ncbi.nlm.nih.gov/articles/PMC9981702/ .
- Centres relatifs Khéphren/Mykérinos : Flinders Petrie, *The Pyramids and Temples of Gizeh*, 1883, ch. XIII : https://www.touregypt.net/petrie/c13.htm . Coordonnées locales arrondies à 0,1 m à partir des 13165,8 /13931,6 et 22616 /29102 pouces (axes historiques ≈5 minutes d'arc de N) ; approximation des centres à quelques mètres, ne constitue pas un relevé WGS84 moderne. Les positions des pyramides secondaires ne sont pas inventées.
- Khéphren : base historique moyenne ≈215,26 m (Petrie, 8474,9 pouces) ; hauteur originale 143,5 m, sommet conservant du parement, ministère du Tourisme et des Antiquités égyptien : https://egymonuments.gov.eg/monuments/pyramid-complex-of-khafre-khefren/ . Hauteur actuelle 136,4 m estimative utilisée pour la maquette, non mesure moderne vérifiée.
- Mykérinos : base historique 102,2 ×104,6 m (Egypt in the Age of the Pyramids, https://www.gizapyramids.org/static/pdf%20library/egypt_age_of_pyramids.pdf#page=37 ), hauteur originale 65 m ministère égyptien https://egymonuments.gov.eg/en/monuments/pyramid-complex-of-menkaure ; hauteur actuelle ≈61 m utilisée à titre estimatif. Granit au bas du monument, représentation visuelle schématique.
- Sphinx : longueur env.73,5 m, hauteur env.20 m, SIS Egypt : https://sis.gov.eg/en/egypt/tourism/landmarks/sphinx/ ; corps adapté du seul composant STL identifié (204 triangles) ; n'est pas un scan. Les six autres composantes sont des volumétries interprétées du modèle ouvert, labels volontairement génériques ; leurs dimensions ne sont pas des mesures archéologiques indépendantes. Les temples funéraires et causeways réels sont documentés par AERA, sans reproduction de ses cartes ou modèles.

- Archive scientifique complémentaire du Sphinx (AERA/ARCE 1979–83) : https://opencontext.org/projects/141e814a-ba2d-4560-879f-80f1afb019e9 ; licences à vérifier pour chaque fichier. Non intégrée.

## Sources réutilisées

- `../giza/source/Giza3D.stl` Drummyfish, CC0 : fichier source de 280 934 octets, SHA-1 `5a50a4cef90f5f53d3fe4b93c818804c52f6f6de`. Les 5617 triangles sont séparés par composants connexes, transformés X est / Y hauteur / Z sud ; les trois pyramides et le terrain source sont retirés et remplacés par des géométries originales. Les composants retenus pour Sphinx et vestiges sont approximatifs, ni relevé ni maquette scientifiquement validée. Source originale et licence CC0 : https://commons.wikimedia.org/wiki/File:Giza3D.stl .
- Terrain : Mapzen Terrain Tiles SRTM, USGS/NGA. https://elevation-tiles-prod.s3.amazonaws.com/skadi/N29/N29E031.hgt.gz . SHA-256 `d5d6c6ba24fe5ffc15ef7f05c3622cbad0aa40a03750b2d246af78b6de979db0`. Attribution complète dans `MAPZEN-ATTRIBUTION.md`. SRTM1 (pas ≈30m) : échantillonnage bilinéaire à 10m, interpolation ne crée pas de précision spatiale supplémentaire ; le raster contient la surface des monuments, donc les emprises des pyramides sont remplacées par une médiane d'un anneau avec transition, idem pour les vestiges. Les altitudes de base de la scène en résultent et ne sont pas des relevés des assises.
- Textures photo génériques CC0 Poly Haven : gravelly_sand (Dario Barresi), sandstone_cracks, sandstone_blocks_05. Sources et SHA-256 de chaque JPG/WebP dans `materials/provenance.json`. Elles sont analogues visuellement, pas des photographies de Gizeh ni un relevé de calcaire propre à l’Égypte. Illustrations et cheminements simulés (ne représentent pas les voies antiques ou le plan exact des rues modernes). Éclairage simulé fixe, pas une restitution du soleil à une date donnée.
- Three.js, MIT, licence locale.

## Usage

Servir ce dossier en HTTP. Mode libre : glisser et zoomer, 6 vues. Mode marche : ZQSD ou WASD, flèches, Maj pour courir, glisser pour orienter le regard. Mini-plan avec flèche du nord. Les emprises pleines sont des obstacles simplifiés. Le déplacement reste sur l'altitude interpolée du terrain.

## Vérification

`python build-data.py` génère `terrain.json` depuis les deux sources locales ; `python test-data.py` vérifie les dimensions, les offsets, le masque terrain, les limites des objets et les empreintes des fichiers. Les tests de navigateur sont dans `test-viewer.mjs`.

## Matériaux originaux interprétés (incrément de rendu)

Les nouvelles cartes PBR procédurales sont créées spécialement pour cette maquette : calcaire altéré, calcaire clair du parement, granit interprété du soubassement et sable sec. Les cartes couleur, normales et rugosité sont générées localement, sans photographies ni relevés du matériau égyptien ; la stratification et les fissures sont des variations plausibles, pas un inventaire de pierres ou de joints. Échelles de répétition visuelles : 3 m, 2,4 m, 1,8 m et 5 m respectivement. Aucune carte ne déplace la géométrie ni ne modifie les mesures. Les anciennes cartes CC0 analogues restent un secours local si les nouvelles cartes ne chargent pas ; à défaut, les surfaces ont des valeurs scalaires. L’éclairage directionnel et les ombres statiques sont simulés, sans prétendre correspondre à un jour, une heure ou un relevé solaire réel à Gizeh. Les profils mobiles utilisent des cartes de résolution plus basse. Générateur et fichiers/hachages : `materials/original/provenance.json`.

## Sphinx sculpture originale

Pour cette nouvelle sculpture indépendante, la publication de Mark Lehner, *Documentation of the Sphinx* (1992), p. 58–59, donne la longueur mesurée de **72,55 m** (extrémité de la patte antérieure sud à la queue maçonnée), la hauteur d’environ **20,22 m**, et le dos à **12,38 m** au plus haut : https://gizamedia.rc.fas.harvard.edu/images/MFA-images/Giza/GizaImage/full/library/lehner_sphinx_1992.pdf#page=12 . La dissertation *Archaeology of an Image* (1991), chapitre 5, rapporte **19,10 m** au plus large des hanches, 10,30 m de largeur de tête avec némès, 9,78 m de profondeur et 5,88 m du menton au sommet : https://artiraq.org/static/opencontext/giza-sphinx/full/Archaeology-of-an-Image.pdf#page=224 . Ce sont des dimensions publiées du relevé historique, non un relevé nouveau du terrain. L’ancienne approximation publique 73,5 m / 20 m de la maquette de secours utilise une définition différente des points extrêmes. L’ancienne emprise de collision reste volontairement conservée. L’archive ARCE 1979–1983 est publiée sous CC BY 4.0, mais aucun fichier de scan réutilisable n’a été importé : https://opencontext.org/projects/141e814a-ba2d-4560-879f-80f1afb019e9 (DOI 10.6078/M7CZ356B).

La nouvelle géométrie est une création originale paramétrique et sculptée, à partir de ces faits numériques : lion couché, pattes antérieures allongées et légèrement asymétriques, hanches/queue, poitrine et tête royale, némès, nez manquant et fragment d’uraeus. Les reliefs du visage et l’érosion sont des formes interprétées, non des coordonnées de scan. Le matériau du corps est un calcaire original procédural ; la patine plus sombre de la tête et la bande de maçonnerie inférieure sont des distinctions illustratives et ne prétendent pas cartographier chaque pierre. Aucun intérieur, inscription ou élément disparu reconstitué n’est ajouté. Le modèle garde le centre, le plancher, la terrain SRTM et les voies précédents ; aucun chemin réel autorisé n’est revendiqué. Niveaux 54 000 / 16 000 / 5 500 triangles depuis une seule sculpture ; secours : ancienne maquette CC0 de 204 triangles. Provenance et contraintes : `assets/sphinx/asset-provenance.json` et `assets/sphinx/source-constraints.json`.

### Affinement de la tête du Sphinx

La tête, le menton carré, la couronne plus plate et l'évasement angulaire du némès sont une seconde sculpture interprétée, affinée d'après les caractéristiques visibles de photographies à angles multiples et du dessin photogrammétrique historique d'Ulrich Kapp. Les proportions extérieures restent celles de Lehner ci-dessus. Les sillons, traces d'érosion, oreilles et reliefs locaux ne sont pas un relevé exact. La pierre reste calcaire, avec une patine légèrement plus chaude et moins sombre que la première sculpture. Aucun pixel, tracé, mesh ou texture de ces documents n'a été importé. Références observées : Daniel Mayer, [face](https://commons.wikimedia.org/wiki/File:Giza_Plateau_-_Great_Sphinx_-_front_view.JPG) et [profil](https://commons.wikimedia.org/wiki/File:Giza_Plateau_-_Great_Sphinx_-_head_side_closeup.JPG), CC BY-SA 4.0 ; Zezinho68, [profil](https://commons.wikimedia.org/wiki/File:Sphinx_Gizeh.jpg), CC BY-SA 4.0 ; MusikAnimal, [vue oblique](https://commons.wikimedia.org/wiki/File:Head_of_Great_Sphinx_of_Giza_May_2015.JPG), CC BY-SA 3.0 ; [ARCE Scribe, printemps 2018, p19](https://arce.org/wp-content/uploads/2023/08/Issue-1-Spring-2018.pdf#page=21), élévation de Kapp observée sans réutilisation de son dessin.

## Références photographiques (prototype, non géoréférencées)
- Ciel : [Quarry 01 (Pure Sky), Poly Haven](https://polyhaven.com/a/quarry_01_puresky), CC0 1.0, conversion HDR vers WebP filmique ; ciel analogue, pas une photographie de Gizeh.
- Sol : [Pyramids of Giza from the desert, Egypt, 2020](https://commons.wikimedia.org/wiki/File:Pyramids_of_Giza_from_the_desert,_Egypt,_2020.jpg), Middle East Minorities, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), recadrage, extraction de grain, recoloration et mélange avec sable CC0. Échelle des grains interprétée.
- [Provenance et empreintes SHA-256](materials/photo-analog/cinematic-photo-provenance.json).

## Prototype d’acteur et atelier fictifs
Personnage de jeu fictif : modèle Microsoft Rocketbox © 2020 Microsoft, MIT ; conversion Avatar Studio © 2026 Rohit Biradar, MIT. Les notices complètes sont dans assets/actors/. Animation corporelle Talk/Wave, sans voix ni synchronisation labiale. Stand original contemporain fictif ; aucune vente réelle.

## Maçonnerie, terrain d'affichage et traces virtuelles (candidat local)
- Photographie CC0 de Warren LeMay, [Great Pyramid (Pyramid of Cheops Khufu)](https://commons.wikimedia.org/wiki/File:Great_Pyramid_(Pyramid_of_Cheops_Khufu),_Giza,_GG,_EGY_(40936215363).jpg). Recadrages et mélange sur matériaux CC0, variations de teinte et d'exposition, pas un relevé de blocs. Voir les [empreintes de provenance](materials/photo-analog/khufu-photo-provenance.json) et [cartes macro](materials/photo-analog/cinematic-photo-provenance.json).
- Le profil historique de 203 assises est une transcription numérique de Petrie (1883), avec réserves et normalisation explicite dans [la référence](khufu-course-reference.json). Il ne constitue pas un décompte exact contemporain des pierres, des passages ou des secrets.
- Le détail d'affichage du terrain à 1 m subdivise les triangles du relief interpolé initial sans créer de nouvelles mesures altimétriques. Seule la zone proche de la caméra est détaillée. Les traces de chaussures sont des effets visuels originaux temporaires imprimés uniquement par le déplacement virtuel accepté ; aucune trace patrimoniale réelle, aucune excavation, aucun prélèvement.
- Le stand et les accessoires sont fictifs, sans transaction, livraison, tarif ou commerce réel. L'acteur est un rig de jeu à distance moyenne, sans prétention au photoréalisme, ni voix ni synchronisation labiale.

## Plans cinéma virtuels (candidat non publié)
Deux points de vue virtuels explicites et cadrages adaptés à l'orientation de
l'écran, dont un panoramique des trois pyramides et un plan du Sphinx.
L'élévation virtuelle au-dessus du terrain est indiquée. Cadrages testés sur le
relief triangulé et l'enveloppe des géométries interprétées, non sur un relevé
de visibilité in situ ; il ne s'agit ni d'un itinéraire aérien réel ni d'une
vidéo cinématographique certifiée. Données de contrôle de l'enveloppe du Sphinx :
[cinema-view-hull.json](assets/sphinx/cinema-view-hull.json).

## Révision Sphinx : archives photogrammétriques originales (candidat non publié)
Original independent 3D asset adjusted from limited historical projected contours, not a scan or registered reconstruction. Sources : Ulrich Kapp, [North Elevation, 1:50 photogrammetric survey 1979/81](https://archive.org/details/opencontext-101-drawing-d-gen-006), [front contour drawing d-h-009](https://archive.org/details/opencontext-101-drawing-d-h-009), [triangulated head plan d-h-002, scale 1:50](https://archive.org/details/opencontext-101-drawing-d-h-002), [ARCE Sphinx Project 1979–1983 Archive](https://opencontext.org/projects/141e814a-ba2d-4560-879f-80f1afb019e9), Mark Lehner, Megan Flowers, Rebekah Miracle (éd.), Open Context 2017, DOI [10.6078/M7CZ356B](https://doi.org/10.6078/M7CZ356B), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modification : relevé manuel limité de contours projetés, adaptation de la géométrie indépendante préexistante à des contraintes métriques; relief et maçonnerie interprétés. Aucun pixel de ces dessins embarqué, pas de dénombrement exact des blocs. Les dimensions historiques 72,55 × 20,22 × 19,10 m, tête 9,78 × 10,30 m et dos 12,38 m sont conservées. Pas de nouvelle mesure ni prétention de géoréférencement exact.
Les trois couleurs de matière avec deux résolutions sont des dérivés distincts de photographies authentiques du Sphinx par Daniel Mayer (Wikimedia Commons), sous [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) : [vue latérale](https://commons.wikimedia.org/wiki/File:Giza_Plateau_-_Great_Sphinx_-_side_view.JPG), [gros plan latéral](https://commons.wikimedia.org/wiki/File:Giza_Plateau_-_Great_Sphinx_-_head_side_closeup.JPG). Recadrage local de pierre seule, normalisation d'exposition et couleur, miroir/tuile, conversion WebP. Les textures dérivées sont également CC BY-SA4.0, distinctes du code et des autres actifs; voir [licence et attribution](materials/sphinx-photo/LICENSE.md) et [provenance](materials/sphinx-photo/provenance.json). Ni texture calibrée ni projection du visage. Pas d'affiliation.

## Visage / némès / pattes : refinement local d'après archives (candidat non publié)
Les documents [d-h-009 élévation de face](https://archive.org/details/opencontext-101-drawing-d-h-009), [d-h-010 points numérotés](https://archive.org/details/opencontext-101-drawing-d-h-010) (l'annotation précise que les points sont ici des indications approximatives), [d-h-008 croquis des lignes de triangulation](https://archive.org/details/opencontext-101-drawing-d-h-008) et [d-h-002 plan triangulé au 1:50](https://archive.org/details/opencontext-101-drawing-d-h-002) appartiennent à l'archive ARCE Sphinx Project, Mark Lehner, Megan Flowers, Rebekah Miracle (éd.), Open Context 2017, DOI [10.6078/M7CZ356B](https://doi.org/10.6078/M7CZ356B) [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Contrainte de projection de repères du visage, relief local modeste original interprété; les profondeurs exactes n'ont pas été reconstruites. Partie basse du némès/haut du cou raccordée de façon moins régulière d'après la silhouette usée observable. Coins des pattes adoucis dans la même enveloppe et asymétrie historique des extrémités approximativement conservée (0,254–0,263 m selon LOD); joints interprétés irréguliers suivant les faces verticales et non une grille exacte des blocs. Maillage indépendant et mêmes dimensions externes, aucun nez/barbe rétablis ni scan prétendu.
Texture supplémentaire de face séparée : Daniel Mayer, [Giza Plateau - Great Sphinx - front view.JPG](https://commons.wikimedia.org/wiki/File:Giza_Plateau_-_Great_Sphinx_-_front_view.JPG), CC BY-SA4.0. Photo réelle, masquage de la silhouette, adaptation plane par repères manuels de la projection historique, normalisation approximative d'exposition et couleur, fondu alpha, WebP. Les deux atlas 512/1024 dérivés portent également [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), [attribution et licence](materials/sphinx-photo/FRONTAL-ATLAS-LICENSE.md), [provenance](materials/sphinx-photo/frontal-atlas-provenance.json). Fondu limité aux normales vers l'avant de la vraie géométrie, côtés et arrière conservent les matières précédentes. Pas d'alignement photogrammétrique ni de vraie texture albédo calibrée. Ces atlas séparés ne constituent pas une licence de la scène complète; attribution, licence, source et changements sont conservés.

## Étude locale des variations du sable (candidat indépendant)
Les couleurs de sommets du terrain reçoivent une modulation originale irrégulière multi-échelle. Le relief et l'UV métrique d'origine sont inchangés, le sous-maillage 1 m reste interpolé sur les triangles SRTM initiaux. La matière photographique de sol préexistante (Middle East Minorities, CC BY 4.0) garde ses empreintes et attribution; aucun pixel nouveau, carte sédimentaire, ortho ou profondeur d'encaissement du Sphinx déduite. La coloration est une interprétation visuelle, pas un relevé de minéraux, vestiges ou chemins réels. Voir `materials/ground-patina-provenance.json`.

## Attestation de cadrage révisée (candidat non publié)
Les huit boîtes et leurs 64 coins sont recalculés d'après les 52 073 sommets
des trois maillages de jeu exacts et leurs empreintes SHA-256, par tranches
uniformes de coordonnée x du modèle, avec marge de 0,18 m et arrondi extérieur.
Ce certificat de cadrage caméra n'est ni un relevé de terrain, ni un volume
de collision, ni une preuve de visibilité de chaque point du Sphinx.
Les positions de caméra et les échantillons de visibilité restent inchangés;
seul le cadrage optique est ajusté à l'enveloppe récente. Les collisions,
maillages, textures, données géographiques et parcours sont inchangés.

## Fluidité locale explicite et simulation bornée
La marche conserve ses vitesses 5,2 / 9,5 m/s, la hauteur œil de 1,72 m,
les collisions et relief existants. Un retard du rendu est traité par
sous-pas de 45 ms maximum, budget de 300 ms par image; aucun retard au-delà
de cette limite n'est conservé. Relâchement, changement de point de vue,
perte de focus, mise en arrière-plan et dialogue sources réinitialisent
l'entrée; aucun trajet ou objectif automatique. L'ascension virtuelle
conserve les 203 assises, les animations individuelles et les contrôles
avant/arrière; un pas terminé ne déclenche pas automatiquement un suivant
dans le même budget d'image. Une animation commencée peut se terminer au
relâchement en jeu actif, sans en démarrer une autre; suspendue hors focus.
Le bouton Détail / Fluide est explicite et réversible : 65 % de résolution
interne en Fluide, avec géométrie, textures, ombres, champ de caméra et taille
CSS inchangés. Le mode Détail reste le réglage initial.
