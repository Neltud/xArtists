import {mountSacsayLocale} from './sacsay-locale.mjs';import {canonicalPublicEntry,missionEntryMode} from './release-gate.mjs';
let storage;try{storage=localStorage}catch{}const {selection,tr}=mountSacsayLocale({document,location,storage});const root=document.getElementById('missionRoot'),gate=document.getElementById('releaseGate');const journal=document.getElementById('journal'),content=document.getElementById('journalContent');function syncJournal(){content.hidden=!journal.open;content.inert=!journal.open}journal.open=false;syncJournal();journal.addEventListener('toggle',syncJournal);
// Import remains external to this bundle. The reviewed receipt is pinned in the
// exact sibling atlas module; it cannot be supplied by a query or a stored preference.
let reviewedRoute=null;if(canonicalPublicEntry(location)){try{const portal=await import('../world-atlas/sacsay-portal.mjs');reviewedRoute=portal.missionLaunchURL('sacsayhuaman')}catch{}}
const mode=missionEntryMode(location,reviewedRoute);document.documentElement.dataset.missionEntry=mode;
if(mode==='blocked'){gate.hidden=false;root.hidden=true}else{
 if(mode==='public-approved'){
  const en=selection.lang==='en';document.title=en?'Investigation 01 · Sacsayhuamán — virtual exploration':'Enquête 01 · Sacsayhuamán — exploration virtuelle';
  document.getElementById('missionStatus').textContent=en?'xArtists · Investigation 01 · Virtual exploration':'xArtists · Enquête 01 · Exploration virtuelle';
  document.getElementById('missionModeNote').textContent=en?'Interpreted virtual route, with fictional passage and chamber. Keyboard ZQSD/WASD/arrows or joystick, drag to turn your view.':'Parcours virtuel interprété, avec galerie et chambre fictives. Clavier ZQSD/WASD/flèches ou joystick, glisser pour orienter le regard.';
 }
 root.hidden=false;gate.hidden=true;try{await import('./mission.bundle.mjs')}catch(e){const feedback=document.getElementById('feedback');if(!feedback.textContent)feedback.textContent=tr('Scène locale indisponible.');console.error('Mission unavailable',e)}
}
