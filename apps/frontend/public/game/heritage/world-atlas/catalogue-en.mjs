import{CATALOGUE_EIGHT_EXTRA}from'./catalogue-extra-languages.mjs';
import{siteLabel}from'./catalogue-site-labels.mjs';
// Display translation only. Original site names, source URLs and numerical
// facts retained in catalogue.json. These rows correspond to exact source order.
export const EN=Object.freeze([
['Brittany','Corridor >13 m, width ~0.8 m, height ~1.5 m; chamber 2.55 × 2.1–2.45 × 1.7 m','A — IGN terrain supplied; interior plan published, stone-by-stone survey not acquired'],
['Brittany','Restored mound 140 m; widths 16 and 26 m; height <2 m','A — modern footprint distinct from the ancient monument'],
['Brittany','Chamber ~2.5 m; inner facing 18–20 m in diameter','A — ancient height of 5–6 m hypothetical'],
['Brittany','Original monolith ~21 m and estimated 300–330 t; four fragments','A — fragment geometry remains to be measured'],
['Brittany','Oval enclosure 70 × 90 m; 11 rows over ~100 m','B — individual positions require verification'],
['Brittany','Length 350 m','B — individual positions and dimensions missing'],
['Brittany','Former mound 49 × 15 × 1.6 m; cairn II ~40 × 30 × 30 m; cairn III 50 × 53 m','B — distinguish archaeological phases; https://archeologie.culture.gouv.fr/megalithes/fr/le-cairn-ii'],
['Brittany','72 m long, 13–28 m wide, current height 6 m, 11 dolmens','B — ancient height estimated separately'],
['Brittany','Complex 108 × 98 m; reconstructed portico 6 m','B — different fanum perimeter; reconstructed state separate'],
['France','48.77 m high; three tiers; main arch 24.50 m','B — complete plan and profile require verification'],
['France','133 × 101 m; arena 68 × 38 m; 60 arches','B — survey of stands and entrances to be acquired'],
['France','Stage wall 103 × 37 m; stage 61 m','B — level plan to be completed'],
['Egypt / Leiden museum','4.5 × 8.25 × 6.3 m, axis order to be confirmed','A — official CC0 scan, 1.45 M faces; authenticated download not acquired https://sketchfab.com/3d-models/tempel-van-taffeh-31b1d3dc77b14af8a5bb84d6e24a2271'],
['Mexico','Base ~55.5 m; height ~30 m; nine levels and four staircases','B — CC BY-NC scan excluded from commercial product without a licence'],
['Rome','Interior diameter and height slightly >43 m; oculus 8.92 m; 5×28 coffers','B — CC BY-NC-SA scan excluded from commercial product without a licence'],
['England','Sarsen ring 30 m in diameter; height 4 m; six remaining lintels','B — official laser atlas; rights and files to be confirmed https://historicengland.org.uk/research/results/reports/32-2012'],
['Egypt','Khufu: historical base 230.363 m, current height ≈139 m. Three pyramids, Sphinx (≈73.5 × 20 m) and remains.','Full-scale model on SRTM terrain; interpreted historical dimensions and footprints, not a certified 3D survey or interior reconstruction.'],
['Rome','Historical height ~50 m','C — precise elliptical plan not acquired'],
['Italy','Dimensions not verified','C — CC BY-NC-SA scan; no commercial integration without rights'],
['Cambodia','Dimensions not verified','C — CC BY-NC-SA west causeway scan; no commercial integration without rights'],
['Peru','120 × 100 × 30 m reported; requires institutional corroboration','C — CC BY-NC-SA scan; measurements require corroboration'],
['Athens','18 m high, 13 m wide','B — amateur models without metric certification'],
['Romania · Southern Carpathians','Regional alpine terrain; naturally eroded conglomerate formations. Babele marker ~2200 m, Sfinxul ~2225 m according to the park; exact dimensions not surveyed.','Virtual route · regional Copernicus GLO-30 terrain, approximate markers and interpreted rocks; real Peștera Ialomiței, with educational then fictional interior scenes. No collection or transaction.'],
['Peru · Cusco','Three zigzag terraces with massive stone walls; the park is distinct from the city of Cusco. Published geographic reference.','Investigation 01 · documentary reference. Interpreted terrain and architecture; the story passage/chamber is fictional. Portal status below.'],
].map(Object.freeze));
export function catalogueDisplay(s,i,lang){if(lang==='fr')return s;const e=(lang==='en'?EN:CATALOGUE_EIGHT_EXTRA[lang])?.[i];if(!e)throw new Error('Untranslated atlas row');return {...s,Site:siteLabel(i,lang,s.Site),'Pays / région':e[0],'Mesures documentées':e[1],'Priorité et limites':e[2]}}
