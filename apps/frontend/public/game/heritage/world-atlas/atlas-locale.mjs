import {resolveGameLocale,GAME_LANGUAGE_KEY} from '../../city-locale.mjs';
import {GAME_LOCALES} from '../../city-locale.mjs';
import {LOCALES,EXTRA_ROWS,additions} from './atlas-copy-eight.mjs';
export function atlasLocale(search='',stored=null){
 const requested=resolveGameLocale(search,stored).lang;
 return Object.freeze({requested,lang:requested,notice:''});
}
const pairs=[
 ['xArtists · Expéditions','xArtists · Expeditions'],['Carte mondiale','World map'],['Prototype de navigation','Navigation prototype'],['Monuments à échelle réelle','Full-scale monuments'],
 ['sites documentés','documented sites'],['destinations documentées','documented destinations'],['terrains mesurés','measured terrains'],['maquette 3D','3D model'],['Planisphère · WGS84','World map · WGS84'],
 ['Carte du monde interactive : points de repère des régions archéologiques','Interactive world map: archaeological region markers'],['Dézoomer','Zoom out'],['Zoomer','Zoom in'],['Réinitialiser la carte','Reset map'],['Monde','World'],['Bretagne','Brittany'],
 ['Repère régional approximatif','Approximate regional marker'],['Centre de terrain géoréférencé','Georeferenced terrain centre'],['Déplacer · zoomer · choisir un lieu','Pan · zoom · choose a site'],
 ['Carnet d’exploration','Exploration journal'],['Les 24 destinations','24 destinations'],['Rechercher un site','Search for a site'],['Rechercher un monument…','Search for a monument…'],['Les fiches en cours ne sont pas encore des expéditions jouables.','Sites under development are not yet playable expeditions.'],
 ['Fond de carte :','Base map:'],['Natural Earth, terres 1:110m, domaine public','Natural Earth, land 1:110m, public domain'],['Projection équirectangulaire schématique, non adaptée aux mesures de distance. Terrains locaux : IGN RGE ALTI, Licence Ouverte 2.0. Aucun service externe en cours de navigation.','Schematic equirectangular projection, unsuitable for distance measurements. Local terrain: IGN RGE ALTI, Open Licence 2.0. No external service during navigation.'],
 ['Sud de la France','Southern France'],['Leyde','Leiden'],['Rome / Campanie','Rome / Campania'],['Angleterre','England'],['Gizeh','Giza'],['Cambodge','Cambodia'],['Nord du Pérou','Northern Peru'],['Athènes','Athens'],['Locmariaquer · monuments','Locmariaquer · monuments'],
 ['Régions regroupées','Grouped regions'],['destinations','destinations'],['terrain géoréférencé','georeferenced terrain'],['centre de terrain','terrain centre'],['repère régional','regional marker'],
 ['Source institutionnelle ↗','Institutional source ↗'],['Aperçu du terrain IGN mesuré','Preview of measured IGN terrain'],['Explorer le relief 3D et la photo IGN →','Explore 3D terrain and IGN photography →'],
 ['Voir la photographie aérienne IGN · Licence Ouverte 2.0','View IGN aerial photograph · Open Licence 2.0'],['Recentré sur les trois points officiels Mérimée, distincts de l’ancien repère d’accès CMN.','Centred on the three official Mérimée points, distinct from the former CMN access marker.'],
 ['Explorer le plateau 3D à l’échelle réelle →','Explore the full-scale 3D plateau →'],['Préparer une visite guidée à Gizeh →','Prepare a guided visit to Giza →'],
 ['Terrain IGN','IGN terrain'],['Maquette 3D','3D model'],['Parcours virtuel','Virtual route'],['Aucun résultat','No results'],
 ['Parcours virtuel autonome · formations naturelles interprétées, relief régional Copernicus. Les passages scénarisés sont pédagogiques puis fictifs. Sans vente, transaction ni trajet réel.','Standalone virtual route · interpreted natural formations, regional Copernicus terrain. Scripted passages are educational, then fictional. No sale, transaction or real journey.'],
 ['Expédition Bucegi en préparation · portail non disponible.','Bucegi expedition in preparation · portal unavailable.'],['Explorer les Bucegi →','Explore the Bucegi →'],
 ['Scène fictive','Fictional scene'],['Voyageur nº','Traveller no.'],['Retour automatique dans cinq minutes au plus.','Automatic return within five minutes.'],['Navette de Culture City disponible pour une expédition fictive.','Culture City shuttle available for a fictional expedition.'],
 ['Rentrer après la médiation','Return after mediation'],['Rentrer en ville','Return to the city'],['Déjà en voyage','Already travelling'],['Inviter à','Invite to'],['Voyage indisponible sans stockage local.','Travel unavailable without local storage.'],
 ['Accord trouvé.','Agreement reached.'],['et','and'],['reprennent la visite ensemble.','continue the visit together.'],['Écouter chacun','Listen to each person'],['Proposer un compromis','Suggest a compromise'],['Presser le groupe','Rush the group'],['Rejouer la scène','Replay the scene'],
 ['veut terminer son croquis','wants to finish their sketch'],['attend pour prendre une photo','is waiting to take a photo'],['veut suivre le groupe','wants to follow the group'],['préfère revenir sur ses pas','prefers to retrace their steps'],
 ['souhaite enregistrer les sons du lieu','wants to record the sounds of the site'],['répète son commentaire à voix haute','repeats their remarks aloud'],['propose une visite rapide','suggests a quick visit'],['demande une pause à chaque étape','asks for a break at each stop'],
 ['veut prendre une photo de groupe','wants to take a group photo'],['ne souhaite pas apparaître sur la photo','does not want to appear in the photo'],['cherche un endroit calme','looks for a quiet spot'],['lance un débat sur la restauration du site','starts a debate about site restoration'],
 ['Je voudrais qu’on m’écoute aussi !','I would like to be heard too!'],['Je vais prendre un peu de recul.','I will take a step back.'],['D’accord, raconte-moi ce qui te gêne.','Okay, tell me what is bothering you.'],['On peut trouver une solution pour tout le monde.','We can find a solution for everyone.'],['Vas-y, je peux attendre.','Go ahead, I can wait.'],
 ['Enquête 01','Investigation 01'],['Repère documentaire · enquête en préparation. Aucun portail, déplacement PNJ, commerce ou crédit actif.','Documentary marker · investigation in preparation. No active portal, NPC travel, commerce or credit.'],['Explorer le parcours virtuel →','Explore the virtual route →'],['Parcours virtuel autonome validé · sans commerce ni déplacement PNJ.','Validated standalone virtual route · no commerce or NPC travel.'],
 ['Cette destination est actuellement en français.','This destination is currently in French.']
];
if(EXTRA_ROWS.length!==pairs.length)throw Error('Atlas locale row mismatch');
const dictionary=new Map([...pairs.map((r,i)=>[r[0],Object.freeze([...r,...EXTRA_ROWS[i]])]),...additions.map(r=>[r[0],r])]);
export const atlasText=(lang,fr)=>dictionary.get(fr)?.[LOCALES.indexOf(lang)]??fr;
export const hasAtlasText=fr=>dictionary.has(fr);
export function browserAtlasLocale(location,storage){let stored=null;try{stored=storage?.getItem(GAME_LANGUAGE_KEY)}catch{}return atlasLocale(location.search,stored)}
export function applyAtlasLocale(doc,selection){
 doc.documentElement.lang=selection.lang;doc.documentElement.dir=selection.lang==='ar'?'rtl':'ltr';doc.documentElement.dataset.requestedLocale=selection.requested;
 const t=s=>atlasText(selection.lang,s);if(selection.lang!=='fr'){
  doc.title='xArtists — '+t('Carte mondiale');
  // Only UI nodes of this atlas; never the author's catalogue names or sources.
  const staticIDs=['map','plus','minus','world','bretagne','search'];
  for(const id of staticIDs){let el=doc.getElementById(id);for(const attr of ['aria-label','placeholder']){const raw=el?.getAttribute(attr);if(raw)el.setAttribute(attr,t(raw))}}
  const walker=doc.createTreeWalker(doc.body,4);let node;
  while(node=walker.nextNode()){const raw=node.textContent,trim=raw.trim();const value=t(trim);if(value!==trim)node.textContent=raw.replace(trim,value);else if(trim.includes('sites documentés')||trim.includes('destinations documentées')||trim.includes('terrains mesurés')||trim.includes('maquette 3D')){node.textContent=raw.replace('sites documentés',t('sites documentés')).replace('destinations documentées',t('destinations documentées')).replace('terrains mesurés',t('terrains mesurés')).replace('maquette 3D',t('maquette 3D'))}else if(trim.includes('Projection équirectangulaire')){const p=trim.indexOf('Projection');node.textContent=raw.replace(trim.slice(p),t(trim.slice(p)))}}
 }
 const label=doc.createElement('label'),select=doc.createElement('select');select.id='atlasLanguage';select.setAttribute('aria-label',({fr:'Langue',en:'Language',es:'Idioma',de:'Sprache',ru:'Язык',uk:'Мова',zh:'语言',ar:'اللغة'})[selection.lang]);for(const l of GAME_LOCALES){const o=doc.createElement('option');o.value=l.id;o.textContent=l.native;o.lang=l.id;select.append(o)}select.value=selection.lang;label.append(select);doc.querySelector('header').append(label);
 select.addEventListener('change',e=>{if(!e.isTrusted||!LOCALES.includes(select.value))return;try{localStorage.setItem(GAME_LANGUAGE_KEY,select.value)}catch{}const u=new URL(location.href);u.searchParams.set('lang',select.value);const active=doc.querySelector('.site.selected')?.dataset.site;if(active&&/^\d+$/.test(active))u.searchParams.set('selected',active);location.assign(u.pathname+u.search+u.hash)});

}
