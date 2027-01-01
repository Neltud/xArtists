// Independent documentary footer reference, not a catalogue card, marker, mission or portal.
export const INEGI_COPY=Object.freeze({
 fr:'Teotihuacán · relief 3D mesuré (documentaire FR/EN)',
 en:'Teotihuacán · measured 3D relief (documentary FR/EN)',
 es:'Teotihuacán · relieve 3D medido (documental FR/EN)',
 de:'Teotihuacán · vermessenes 3D-Relief (Dokumentation FR/EN)',
 ru:'Теотиуакан · измеренный 3D-рельеф (документальный режим FR/EN)',
 uk:'Теотіуакан · виміряний 3D-рельєф (документальний режим FR/EN)',
 zh:'特奥蒂瓦坎 · 实测三维地形（文献模式，法语/英语）',
 ar:'تيوتيهواكان · تضاريس ثلاثية الأبعاد مقاسة (توثيق بالفرنسية/الإنجليزية)'
});
export function inegiDocumentaryLinkURL(lang){const l=Object.hasOwn(INEGI_COPY,lang)?lang:'fr';return '../teo-survey/?lang='+(l==='fr'?'fr':'en')+'&atlasLang='+l;}
export function mountINEGIFooter(doc=document,Observer=MutationObserver){
 const footer=doc.querySelector('footer');if(!footer)return()=>{};
 function sync(){
  const l=Object.hasOwn(INEGI_COPY,doc.documentElement.lang)?doc.documentElement.lang:'fr';
  let p=footer.querySelector('[data-inegi-documentary]'),a=p?.querySelector('[data-inegi-survey-link]');
  if(!p||!a){p=doc.createElement('p');p.dataset.inegiDocumentary='true';p.className='inegi-documentary-reference';a=doc.createElement('a');a.dataset.inegiSurveyLink='true';p.append(a);footer.append(p);}
  const url=inegiDocumentaryLinkURL(l);if(a.getAttribute('href')!==url){a.href=url;a.hreflang=l==='fr'?'fr':'en';}if(a.textContent!==INEGI_COPY[l])a.textContent=INEGI_COPY[l];
 }
 const watcher=new Observer(sync);watcher.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});sync();return()=>watcher.disconnect();
}
if(typeof document!=='undefined')mountINEGIFooter();
