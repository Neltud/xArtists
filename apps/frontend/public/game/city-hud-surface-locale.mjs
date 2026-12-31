// Eight-language City HUD presentation. Original authored content remains separately marked.
import{extras}from'./city-surface-extra-locales.mjs';
import{GAME_LOCALES}from'./city-locale.mjs';
const ids=GAME_LOCALES.map(l=>l.id);
// No route, actor, progress, market, audio, or service state is changed.
const rows=Object.freeze({
 atlas:['Carte + PNJ','Map + NPCs'],
 markets:['Marchés','Markets'],
 noMarketData:['Données indisponibles.','Data unavailable.'],
 noQuotes:['Les cotations ne sont pas activées.','Quotes are not enabled.'],
 unavailable:['{symbol} : indisponible','{symbol}: unavailable'],
 panels:['Panneaux','Information panels'],
 placeData:['Données du lieu','Place information'],
 noStreetData:['Aucune information disponible.','No information available.'],
 dated:['Relevés et éditions datés. Aucune cotation en temps réel ni transaction.','Dated records and editions. No real-time quotes or transactions.'],
 marketSource:['Source MultiversX economics ↗','MultiversX economics source ↗'],
 dailySource:['Lire xOrus DAILY ↗','Read xOrus DAILY ↗'],
 editorialSource:['Archive xArtists DAILY ↗','xArtists DAILY archive ↗'],
 cultureSource:['Source Met Open Access ↗','Met Open Access source ↗'],
 skyMode:['Ciel simulé','Simulated sky'],
 skyAuto:['Automatique','Automatic'],
 skyClear:['Dégagé','Clear'],
 skyCloud:['Nuageux','Cloudy'],
 skyMist:['Brume légère','Light mist'],
 traffic:['Trafic','Traffic'],
 trafficAuto:['Auto · jour/nuit','Auto · day/night'],
 trafficCalm:['Calme · 4','Calm · 4'],
 trafficNormal:['Normal · 12','Normal · 12'],
 trafficDense:['Dense · 20','Dense · 20'],
 ambientOff:['Ambiance sonore · désactivée','Ambience · off'],
 ambientWaiting:['Ambiance sonore · au premier geste','Ambience · starts on first interaction'],
 ambientStarting:['Ambiance sonore · démarrage','Ambience · starting'],
 ambientRunning:['Ambiance sonore · activée','Ambience · on'],
 ambientUnavailable:['Ambiance sonore · indisponible','Ambience · unavailable'],
 music:['Musique · Nelson Tuduri','Music · Nelson Tuduri'],
 radio:['Radio · Nelson Tuduri','Radio · Nelson Tuduri'],
 musicVoluntary:['Lecture volontaire','Playback is optional'],
 musicLoading:['Chargement du catalogue…','Loading the catalogue…'],
 musicCount:['Lecture volontaire · {count} titre(s) disponible(s)','Playback is optional · {count} track(s) available'],
 musicPlaying:['En écoute · {title}','Playing · {title}'],
 musicPaused:['En pause · {title}','Paused · {title}'],
 musicChoose:['Choisissez un titre','Choose a track'],
 musicMissing:['{title} · indisponible','{title} · unavailable'],
 musicPlay:['Lecture','Play'],
 musicPause:['Pause','Pause'],
 musicTrack:['Morceau','Track'],
 musicVolume:['Volume musique','Music volume'],
 musicCredit:['Instrumentaux originaux · Nelson Tuduri','Original instrumentals · Nelson Tuduri'],
 musicPrev:['Morceau précédent','Previous track'],
 musicNext:['Morceau suivant','Next track'],
 cameraFollow:['3e personne','Third person'],
 cameraEyes:['Vue subjective','First-person view'],
 cameraWide:['Vue large','Wide view'],
 cameraAerial:['Vue aérienne','Aerial view'],
 cameraAuto:['Vue rapprochée · obstacle','Close-up view · obstruction'],
 cameraFollowKey:['3e pers. · C','3rd person · C'],
 cameraEyesKey:['1re pers. · C','1st person · C'],
 cameraAutoKey:['Yeux auto · C','Auto eyes · C'],
 cameraFollowShort:['Suivie','Follow'],
 cameraEyesShort:['Yeux','Eyes'],
 cameraAutoShort:['Auto','Auto'],
 cameraToFollow:['Revenir à la troisième personne (C)','Switch to third person (C)'],
 cameraKeepEyes:['Maintenir la vue subjective temporaire (C)','Keep temporary first-person view (C)'],
 cameraToEyes:['Passer en vue subjective, à hauteur d’yeux (C)','Switch to first-person eye-level view (C)'],
 welcomeNear:['Approche une entrée lumineuse','Approach a lit entrance'],
 freeStreet:['Entrées lumineuses · parcelles vertes','Lit entrances · green plots'],
 vehicleSpeed:['Véhicule · {speed} km/h','Vehicle · {speed} km/h'],
 immobilized:['Voiture immobilisée · Récupérer','Vehicle immobilized · Recover'],
 blocked:['Passage bloqué · relâche le frein, recule et contourne (flèches / joystick)','Blocked passage · release the brake, reverse and go around (arrows / joystick)'],
 electricReady:['Électrique · R pour décoller à l’arrêt','Electric flight · R to take off when stopped'],
 electricBrake:['Freine avant de changer de mode','Brake before switching modes'],
 electricAvenue:['Rejoins une grande avenue dégagée','Find a clear wide avenue'],
 electricOccupied:['Sol occupé, attends une zone libre','Ground occupied; wait for a clear area'],
 electricClimb:['Sol occupé, remontée de sécurité','Ground occupied; climbing for safety'],
 pedestrianPromenade:['Promenade piétonne · {open}/{total} portions ouvertes UTC','Pedestrian promenade · {open}/{total} sections open UTC'],
 pedestrianTerritory:['Territoire piéton · escaliers et rampe','Pedestrian area · stairs and ramp'],
 originalDrawing:['E · Voir le dessin original','E · View the original drawing'],
 pathTomorrow:['Chemin en construction · prochaine portion demain UTC','Path under construction · next section tomorrow UTC'],
 pathOpen:['{open}/{total} portions ouvertes · promenade','{open}/{total} sections open · promenade'],
 readLabel:['E · Lire le cartel : {name}','E · Read the label: {name}'],
 watersBook:['E · Lire le livre des eaux','E · Read the book of waters'],
 waterfront:['Promenade · quais et pont','Promenade · quays and bridge'],
 privateGallery:['E · Galerie privée (brouillon local)','E · Private gallery (local draft)'],
 enterName:['E · Entrer : {name}','E · Enter: {name}'],
 marketFace:['Marché · place-toi face à la porte','Market · face the door'],
 marketPassing:['Marché · passage…','Market · passing through…'],
 marketEnter:['Marché · avance pour entrer','Market · move forward to enter'],
 marketOpening:['Marché · ouverture…','Market · opening…'],
 marketAuto:['Marché · porte automatique','Market · automatic door'],
 doorFace:['Face à la porte · {name}','Face the door · {name}'],
 doorPassing:['Passage · {name}','Passage · {name}'],
 doorOpen:['Porte ouverte{gate} · avance ou E','Door open{gate} · move forward or E'],
 doorAuto:['Porte automatique · {name}{gate}','Automatic door · {name}{gate}'],
 freePlot:['Parcelle · {name} · conception gratuite','Plot · {name} · free design'],
 kiosk:['E · {name}','E · {name}'],
 moonView:['Belvédère · trois tours et croissant d’argent','Lookout · three towers and silver crescent'],
 yield:['Freinage · un véhicule te laisse passer','Braking · a vehicle is letting you pass'],
 outsideVisit:['{name} · visite extérieure','{name} · outdoor visit'],
 exhibition:['Exposition · {name}','Exhibition · {name}'],
 resetObject:['Remettre · E','Reset · E'],
 drawingAction:['Dessin · E','Drawing · E'],
 labelAction:['Cartel · E','Label · E'],
 readAction:['Lire · E','Read · E'],
 privateWorkshop:['Atelier privé · E','Private workshop · E'],
 passing:['Passage…','Passing through…'],
 design:['Concevoir · E','Design · E'],
 consult:['Consulter · E','View · E'],
 routeDistance:['{name} · trajet ~{distance} m','{name} · route ~{distance} m'],
 waypointDistance:['{name} · repère · {distance} m à vol d’oiseau','{name} · waypoint · {distance} m straight-line'],
 gateN:['Nord','North'],gateS:['Sud','South'],gateE:['Est','East'],gateO:['Ouest','West'],gateW:['Ouest','West'],
 recovery:['Récupérer','Recover'],
 help:[
 'Glisse le joystick pour marcher ou conduire et dose la vitesse en l’écartant du centre. Maintiens Course à pied ou Frein en véhicule. Une pression brève sur Sauter fait un petit bond ; maintiens pour sauter plus haut. Au clavier, utilise les flèches, ZQSD ou WASD pour te déplacer, Maj pour courir ou freiner, Espace (appui bref : petit bond, maintien : saut complet) à pied ou freiner en véhicule, F pour le véhicule, E pour interagir et G pour parler. Glisse sur la scène : horizontalement pour tourner, vers le haut pour lever les yeux. Ciel ↑ cadre le ciel, Horizon ↓ rétablit la vue. Page précédente/suivante ajuste l’inclinaison, Début rétablit la vue. Utilise le pincement, la molette ou +/− pour zoomer. Le bouton Yeux (C) alterne la vue subjective et la troisième personne en intérieur, même dans les escaliers. Glisser verticalement incline la vue sans changer de mode. Près d’un obstacle la caméra peut se rapprocher automatiquement, puis reculer dans un espace libre. V active la vue large et Échap ferme une inspection.',
 'Drag the joystick to walk or drive; move it farther from the centre to increase speed. Hold Run on foot or Brake in a vehicle. Tap Jump for a small hop; hold it to jump higher. On a keyboard use the arrow keys, ZQSD or WASD to move, Shift to run or brake, Space (tap for a small hop, hold for a full jump) on foot or to brake in a vehicle, F for the vehicle, E to interact and G to talk. Drag the scene horizontally to turn, upwards to look up. Sky ↑ frames the sky; Horizon ↓ restores the view. Page Up/Down adjusts tilt; Home restores the view. Pinch, scroll or use +/− to zoom. Eyes (C) switches first- and third-person view indoors, including on stairs. Vertical dragging tilts the view without changing mode. Near an obstruction the camera may move closer, then move back in open space. V enables wide view and Escape closes an inspection.'
 ],
});
const last=new WeakMap();
export function surfaceLabel(locale,key,vars={}){
 if(key==='marketSymbols'){const symbols=Array.isArray(vars.symbols)?vars.symbols.map(String):[];const lang=ids.includes(locale)?locale:'fr';return {key,vars:{symbols},lang,text:symbols.map(symbol=>surfaceLabel(locale,'unavailable',{symbol}).text).join(' | ')}}
 const row=Object.hasOwn(rows,key)?rows[key]:null;if(!row)throw new RangeError('Unknown HUD surface key: '+key);
 const lang=ids.includes(locale)?locale:'fr';const i=ids.indexOf(lang),value=i<2?row[i]:extras[key]?.[i-2];if(typeof value!=='string')throw new Error('Missing reviewed City HUD translation '+key+' '+lang);return {key,vars:{...vars},lang,text:value.replace(/\{(\w+)\}/g,(_,n)=>String(vars[n]??''))};
}
export function originalSurface(text){return {lang:'fr',text:String(text??'')};}
const notices=new Map([['Freine avant de changer de mode','electricBrake'],['Rejoins une grande avenue dégagée','electricAvenue'],['Sol occupé, attends une zone libre','electricOccupied'],['Sol occupé, remontée de sécurité','electricClimb']]);
export function electricNoticeSurface(locale,notice){return notices.has(notice)?surfaceLabel(locale,notices.get(notice)):originalSurface(notice);}
export function setSurface(el,value,attr=null){
 if(!el)return;
 if(attr){if(el.getAttribute(attr)!==value.text)el.setAttribute(attr,value.text)}else{const text=!value.key&&value.lang==='fr'&&el.ownerDocument?.documentElement?.lang!=='fr'?'FR · '+value.text:value.text;if(el.textContent!==text)el.textContent=text;last.set(el,value)}
 const dir=value.lang==='ar'?'rtl':'ltr';if(el.lang!==value.lang)el.lang=value.lang;if(el.dir!==dir)el.dir=dir;
}
const texts={
 '#cityAtlasOpen':'atlas','#market-info>summary':'markets','#market-readout':'noMarketData','#market-info .play-panel-body>p:nth-child(2)':'noQuotes',
 '#street-info>summary':'panels','#street-readout':'noStreetData','#street-info .play-panel-body>p:nth-child(3)':'dated',
 '[data-street-source=prices]':'marketSource','[data-street-source=journal]':'dailySource','[data-street-source=editorial]':'editorialSource','[data-street-source=culture]':'cultureSource',
 'label[for=skyMode]':'skyMode','#skyMode option[value=auto]':'skyAuto','#skyMode option[value=clear]':'skyClear','#skyMode option[value=cloud]':'skyCloud','#skyMode option[value=mist]':'skyMist',
 'label[for=trafficMode]':'traffic','#trafficMode option[value=auto]':'trafficAuto','#trafficMode option[value=calm]':'trafficCalm','#trafficMode option[value=normal]':'trafficNormal','#trafficMode option[value=dense]':'trafficDense',
 '#ambientToggle':'ambientWaiting','#musicSummary':'music','#musicStatus':'musicVoluntary','#musicPlay':'musicPlay','label[for=musicTrack]':'musicTrack','label[for=musicVolume]':'musicVolume','#original-music .music-panel>small':'musicCredit',
 '#near':'welcomeNear','#recoverImpact':'recovery','.play-help .play-panel-body>p.muted':'help',
};
const aria={'#musicPrev':'musicPrev','#musicNext':'musicNext'};
export function applySurfaceLocale(document,locale){
 for(const [selector,key] of Object.entries(texts))for(const el of document.querySelectorAll(selector)){const prior=last.get(el);setSurface(el,prior?.key?surfaceLabel(locale,prior.key,prior.vars):prior||surfaceLabel(locale,key))}
 for(const [selector,key] of Object.entries(aria))for(const el of document.querySelectorAll(selector))setSurface(el,surfaceLabel(locale,key),'aria-label');
}
