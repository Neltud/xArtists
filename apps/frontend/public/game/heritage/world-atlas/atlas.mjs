import {localCommunity} from '../../city-community.mjs';
const worldLife=localCommunity();
import {atlasText,browserAtlasLocale,applyAtlasLocale} from './atlas-locale.mjs';
import {catalogueDisplay} from './catalogue-en.mjs';
let storage;try{storage=localStorage}catch{}
const locale=browserAtlasLocale(location,storage),t=fr=>atlasText(locale.lang,fr);
applyAtlasLocale(document,locale);
import {renderEncounter} from './encounter.mjs';
import {BUCEGI_SITE,isBucegiIndex,renderBucegiPortal} from './bucegi-portal.mjs';
import{documentedMissionGroups,missionForIndex,missionForId,renderDocumentedMission}from'./sacsay-portal.mjs';
const svgNS='http://www.w3.org/2000/svg', $=id=>document.getElementById(id);
const [land,sourceSites]=await Promise.all([fetch('./land.json').then(r=>r.json()),fetch('./catalogue.json').then(r=>r.json())]);
const sites=sourceSites.map((s,i)=>catalogueDisplay(s,i,locale.lang));
const groups=[
 {name:'Bretagne',lon:-3.1,lat:47.8,ids:[0,1,2,3,4,5,6,7,8]},
 {name:'Sud de la France',lon:4.7,lat:43.9,ids:[9,10,11]},
 {name:'Leyde',lon:4.5,lat:52.2,ids:[12]}, // temple actuellement au musée
 {name:'Yucatán',lon:-88.6,lat:20.7,ids:[13]},
 {name:'Rome / Campanie',lon:13.6,lat:41.5,ids:[14,17,18]},
 {name:'Angleterre',lon:-1.8,lat:51.2,ids:[15]},
 {name:'Gizeh',lon:31.134197803,lat:29.979182139,ids:[16]},
 {name:'Cambodge',lon:103.9,lat:13.4,ids:[19]},
 {name:'Nord du Pérou',lon:-79.2,lat:-7.9,ids:[20]},
 {name:'Athènes',lon:23.7,lat:38.0,ids:[21]},
 {name:BUCEGI_SITE.label,lon:BUCEGI_SITE.lon,lat:BUCEGI_SITE.lat,ids:[BUCEGI_SITE.catalogueIndex]},
 ...documentedMissionGroups()
];
const measured=[{name:'Gavrinis',lon:-2.8985801313109625,lat:47.57202018475885,ids:[0],terrain:true},{name:'Locmariaquer · monuments',lon:-2.95017,lat:47.57168,ids:[1,2,3],terrain:true}];
const project=(lon,lat)=>[(lon+180)*3,(90-lat)*3];
const svg=$('map'),scene=$('scene'),markers=$('markers');
const path=land.map(r=>r.map(([x,y],i)=>{const [a,b]=project(x,y);return (i?'L':'M')+a.toFixed(2)+','+b.toFixed(2)}).join('')+'Z').join('');
$('land').setAttribute('d',path);
function el(tag,attrs={},text){const e=document.createElementNS(svgNS,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));if(text)e.textContent=text;return e}
for(let x=0;x<=1080;x+=90)$('grids').append(el('line',{x1:x,x2:x,y1:0,y2:540,class:'grid'}));
for(let y=0;y<=540;y+=90)$('grids').append(el('line',{y1:y,y2:y,x1:0,x2:1080,class:'grid'}));
let scale=1,tx=0,ty=0,selected=0,filter=null,drag=null;
const n=(s)=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
function clamp(){tx=Math.min(0,Math.max(1080-1080*scale,tx));ty=Math.min(0,Math.max(540-540*scale,ty))}
function focus(lon,lat,s){scale=s;const [x,y]=project(lon,lat);tx=540-x*scale;ty=270-y*scale;draw()}
function draw(){
 clamp();scene.setAttribute('transform',`translate(${tx} ${ty}) scale(${scale})`);markers.replaceChildren();
 const basePoints=scale>=64?groups.filter(x=>x.name!=='Bretagne').concat(measured):groups;
 const factor=1/Math.max(.18,Math.min(svg.clientWidth/1080,svg.clientHeight/540));
 // Aggregate closely spaced world/regional symbols; at local scale keep
 // measured anchors separate. Every site is always accessible via the list.
 const points=[];
 for(const raw of basePoints){
  const [rx,ry]=project(raw.lon,raw.lat);
  const neighbor=scale>=64?null:points.find(q=>Math.hypot((rx-project(q.lon,q.lat)[0])*scale,(ry-project(q.lon,q.lat)[1])*scale)<33*factor);
  if(neighbor){neighbor.ids=neighbor.ids.concat(raw.ids);neighbor.name='Régions regroupées';neighbor.cluster=true}
  else points.push({...raw,ids:[...raw.ids]});
 }
 for(const g of points){const p=project(g.lon,g.lat),x=p[0]*scale+tx,y=p[1]*scale+ty;
 if(x<0||x>1080||y<0||y>540)continue;
 const active=g.ids.includes(selected),m=el('g',{class:'marker'+(active?' active':''),transform:`translate(${x} ${y}) scale(${factor})`,role:'button',tabindex:0,'aria-label':t(g.name)+' : '+g.ids.length+' '+t('destinations')+' '+t(g.terrain?'terrain géoréférencé':'repère régional')});
 const c=el('circle',{r: g.terrain?9:Math.min(17,9+g.ids.length),style:g.terrain?'fill:#a7d6a0':''});
 m.append(c,el('text',{},g.terrain?'•':String(g.ids.length)),el('title',{},t(g.name)+' — '+t(g.terrain?'centre de terrain':'repère régional')));
 const pick=()=>{filter=g.ids;select(g.ids[0],false);if(g.name==='Bretagne')focus(-2.927,47.572,1500);else if(g.cluster)focus(g.lon,g.lat,Math.min(32,scale*4));else if(!g.terrain&&scale<3)focus(g.lon,g.lat,3);else draw()};
 m.addEventListener('click',pick);m.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}});markers.append(m);
 }
}
function select(i,panning=true){selected=i;const s=sites[i],d=$('details');d.replaceChildren();
 const h=document.createElement('h2');h.textContent=s.Site;d.append(h);
 const p=document.createElement('p');p.textContent=s['Pays / région']+' · '+s['Mesures documentées'];d.append(p);
 const p2=document.createElement('p');p2.textContent=s['Priorité et limites'];d.append(p2);
 const a=document.createElement('a');a.textContent=t('Source institutionnelle ↗');a.href=s['Source primaire / institution'];a.target='_blank';a.rel='noopener';d.append(a);
 if(i===0||i===1){const img=document.createElement('img');img.className='map-preview';img.src=i===0?'./Gavrinis-topographie.png':'./Locmariaquer-monuments-topographie.png';img.alt=t('Aperçu du terrain IGN mesuré');d.append(img);const walk=document.createElement('a');walk.href='../survey-experience/?site='+(i===0?'gavrinis':'locmariaquer');walk.textContent=t('Explorer le relief 3D et la photo IGN →');walk.style.display='block';walk.style.marginTop='10px';d.append(walk);const photo=document.createElement('a');photo.href='../survey-experience/'+(i===0?'gavrinis-ortho-512.webp':'locmariaquer-monuments-ortho-512.webp');photo.textContent=t('Voir la photographie aérienne IGN · Licence Ouverte 2.0');photo.style.display='block';photo.style.marginTop='8px';d.append(photo);if(i===1){const loc=document.createElement('p');loc.textContent=t('Recentré sur les trois points officiels Mérimée, distincts de l’ancien repère d’accès CMN.');d.append(loc)}}
 if(i===16){const giza=document.createElement('a');giza.className='giza-link';giza.href='../giza/';giza.textContent=t('Explorer le plateau 3D à l’échelle réelle →');d.append(giza);const guided=document.createElement('a');guided.className='giza-guided-link';guided.href='../giza/?guided=1';guided.textContent=t('Préparer une visite guidée à Gizeh →');d.append(guided)}
 if(isBucegiIndex(i))renderBucegiPortal(d,t);else if(missionForIndex(i))renderDocumentedMission(d,i,t,locale.lang);else renderEncounter(d,s.Site,i,worldLife,sites,t);
 if(locale.lang!=='fr'&&(i===0||i===1)){const note=document.createElement('p');note.textContent=t('Cette destination est actuellement en français.');d.append(note)}
 if(!['fr','en'].includes(locale.lang)&&(i===16||isBucegiIndex(i)||missionForIndex(i))){const note=document.createElement('p');note.className='locale-coverage-note';note.textContent=t('Cette mission est disponible en français et anglais.');d.append(note)}
 if(missionForIndex(i)&&!['fr','en'].includes(locale.lang)){const section=d.querySelector('.archaeology-reference');for(const node of section?.querySelectorAll('p,a')??[]){node.textContent=node.textContent.replace('Référence du parc, datum/précision non indiqués ; pas un point levé sur un mur.',t('Référence du parc, datum/précision non indiqués ; pas un point levé sur un mur.')).replace('Référence géographique',t('Référence géographique'))}}
 renderList();if(panning){const g=groups.find(g=>g.ids.includes(i));if([0,1,2,3].includes(i)){const m=measured[i===0?0:1];focus(m.lon,m.lat,1500)}else focus(g.lon,g.lat,3)}else draw();
}
function renderList(){const term=n($('search').value),container=$('sites');container.replaceChildren();sites.forEach((s,i)=>{if((filter&&!filter.includes(i))||!n(s.Site+' '+sourceSites[i].Site+' '+s['Pays / région']+' '+sourceSites[i]['Pays / région']).includes(term))return;const b=document.createElement('button');b.className='site'+(selected===i?' selected':'');b.dataset.site=i;const title=document.createElement('b');title.textContent=s.Site;const sub=document.createElement('small');sub.textContent=s['Pays / région'];b.append(title,sub);if(i===0||i===1){const badge=document.createElement('span');badge.className='badge';badge.textContent=t('Terrain IGN');b.append(badge)}else if(i===16){const badge=document.createElement('span');badge.className='badge';badge.textContent=t('Maquette 3D');b.append(badge)}else if(isBucegiIndex(i)){const badge=document.createElement('span');badge.className='badge';badge.textContent=t('Parcours virtuel');b.append(badge)}else if(missionForIndex(i)){const badge=document.createElement('span');badge.className='badge';badge.textContent=t('Enquête 01');b.append(badge)}b.addEventListener('click',()=>select(i));container.append(b)});if(!container.children.length)container.textContent=t('Aucun résultat');}
function zoom(f){const prev=scale;scale=Math.min(2500,Math.max(1,scale*f));tx=540-(540-tx)*scale/prev;ty=270-(270-ty)*scale/prev;draw()}
$('plus').onclick=()=>zoom(2);$('minus').onclick=()=>zoom(.5);$('world').onclick=()=>{filter=null;scale=1;tx=ty=0;renderList();draw()};$('bretagne').onclick=()=>{filter=groups[0].ids;select(0,false);focus(-2.927,47.572,1500)};$('search').oninput=()=>{filter=null;renderList()};
const pt=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())};
svg.addEventListener('pointerdown',e=>{if(e.target.closest('.marker'))return;const p=pt(e);drag={id:e.pointerId,x:p.x,y:p.y,tx,ty};svg.setPointerCapture(e.pointerId)});
svg.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;const p=pt(e);tx=drag.tx+p.x-drag.x;ty=drag.ty+p.y-drag.y;draw()});
svg.addEventListener('pointerup',()=>drag=null);svg.addEventListener('pointercancel',()=>drag=null);svg.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.32:1/1.32)},{passive:false});
window.addEventListener('resize',draw);const requestedSite=new URLSearchParams(location.search).get('site');if(requestedSite==='giza')select(16);else if(requestedSite===BUCEGI_SITE.id)select(BUCEGI_SITE.catalogueIndex);else if(missionForId(requestedSite))select(missionForId(requestedSite).catalogueIndex);else{const chosen=new URLSearchParams(location.search).get('selected');if(chosen!==null&&/^\d+$/.test(chosen)&&Number(chosen)<sites.length)select(Number(chosen),false);else select(0,false);draw()};

import {installAtlas} from '../../cinema/prologue.mjs';
installAtlas(locale.lang);
