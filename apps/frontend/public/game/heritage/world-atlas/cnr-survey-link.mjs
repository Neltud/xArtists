// Documentary link only; original atlas selection, catalogue and certificate untouched.
export const DOCUMENTARY_COPY=Object.freeze({
 fr:'Relief 3D mesuré · mode documentaire distinct (FR/EN)',en:'Measured 3D relief · separate documentary mode (FR/EN)',
 es:'Relieve 3D medido · modo documental independiente (FR/EN)',de:'Vermessenes 3D-Relief · separater Dokumentationsmodus (FR/EN)',
 ru:'Измеренный 3D-рельеф · отдельный документальный режим (FR/EN)',uk:'Виміряний 3D-рельєф · окремий документальний режим (FR/EN)',
 zh:'实测三维地形 · 独立的文献模式（法语/英语）',ar:'تضاريس ثلاثية الأبعاد مقاسة · وضع توثيقي مستقل (الفرنسية/الإنجليزية)'
});
export function documentaryLinkURL(lang){const l=Object.hasOwn(DOCUMENTARY_COPY,lang)?lang:'fr';return '../sacsay-survey/?lang='+(l==='fr'?'fr':'en')+'&atlasLang='+l;}
export function mountDocumentaryLink(doc=document,Observer=MutationObserver){
 const details=doc.getElementById('details'),sites=doc.getElementById('sites');if(!details||!sites)return()=>{};
 function sync(){
  const selected=sites.querySelector('.site.selected')?.dataset.site,existing=details.querySelector('[data-cnr-documentary]');
  if(selected!=='23'){existing?.remove();return;}
  if(existing)return;
  const lang=doc.documentElement.lang,l=Object.hasOwn(DOCUMENTARY_COPY,lang)?lang:'fr';
  const p=doc.createElement('p'),a=doc.createElement('a');p.dataset.cnrDocumentary='true';a.dataset.cnrSurveyLink='true';a.textContent=DOCUMENTARY_COPY[l];a.href=documentaryLinkURL(l);a.hreflang=l==='fr'?'fr':'en';p.append(a);details.append(p);
 }
 const watcher=new Observer(sync);watcher.observe(details,{childList:true});watcher.observe(sites,{childList:true});sync();return()=>watcher.disconnect();
}
if(typeof document!=='undefined')mountDocumentaryLink();
