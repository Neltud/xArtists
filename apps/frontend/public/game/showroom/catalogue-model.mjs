export const PAGE_SIZE=16;
export const TABS=Object.freeze(['originals','people','services','paintings','models','nft-demo']);
const fold=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function validateCatalogue(data,previews,originals=null){
 if(data?.schema!=='xartists-npc-showroom-catalogue/v1'||data.commerceEnabled!==false||data.nftMintEnabled!==false||data.fictionOnly!==true)throw Error('catalogue scope');
 if(data.records?.length!==300||data.serviceRecords?.length!==138||data.portraits?.length!==291||previews?.models?.length!==19)throw Error('catalogue count');
 const entries=[...data.records,...data.serviceRecords],ids=new Set(entries.map(r=>r.id));if(ids.size!==438||entries.some(r=>typeof r.id!=='string'||typeof r.type!=='string'||(r.job!==null&&typeof r.job!=='string')))throw Error('catalogue identities');
 if(new Set(data.portraits.map(p=>p.index)).size!==291||data.portraits.some(p=>!Number.isInteger(p.index)||p.index<1||p.index>291||p.nftStatus!=='fiche démonstration; aucun mint ni propriété/token attesté'))throw Error('portrait scope');
 const modelMap=new Map(previews.models.map(m=>[m.artId,m]));if(modelMap.size!==19||previews.models.some(m=>!m.staticOnly||m.triangles>12000||!/^assets\/previews\/XA-\d{4}\.glb$/.test(m.file)))throw Error('model scope');
 if(originals&&(originals.schema!=='xartists-boutique-originals/v1'||originals.works?.length!==6||originals.works.some(w=>w.artist!=='Nelson Tuduri'||!/^assets\/originals\/[a-zA-Z0-9._-]+\.jpg$/.test(w.file)||!['source-author-supplied','catalogued-nelson','declared-nelson'].includes(w.artistEvidence))))throw Error('originals scope');return Object.freeze({data,modelMap,originals});
}
export function catalogEntries(c,tab){
 const {data,modelMap,originals}=c;
 if(tab==='originals')return (originals?.works||[]).map(w=>({...w,entryId:'original:'+w.id,artId:w.id,subtitle:w.artist,kind:'original-art',category:'Reproduction numérique de création',preview:null,description:w.rights}));
 if(tab==='people'||tab==='services')return (tab==='people'?data.records:data.serviceRecords).map(r=>({...r,entryId:'npc:'+r.id,title:r.name,subtitle:r.job||r.role||r.typeLabel,artIndex:r.artIndex,category:r.typeLabel,kind:'npc',preview:modelMap.get(r.artId)||null}));
 if(tab==='models')return [...modelMap.values()].map(m=>{const r=data.records.find(q=>q.id===m.residentId);return {entryId:'model:'+m.artId,title:m.name,subtitle:m.artId+' · aperçu 3D statique',kind:'model',category:'Modèle 3D Genesis',artIndex:r?.artIndex||null,artId:m.artId,residentId:m.residentId,preview:m,description:'Pose statique du maillage Genesis source, niveau de détail distant; pas un nouveau modèle ou objet commercial.'}});
 return data.portraits.map(p=>({...p,entryId:(tab==='nft-demo'?'demo:':'painting:')+p.id,title:p.title,subtitle:p.assignment,kind:tab==='nft-demo'?'nft-demo':'painting',category:tab==='nft-demo'?'Fiche NFT de démonstration':'Tableau autorisé',artIndex:p.index,artId:p.id,preview:tab==='nft-demo'?null:modelMap.get(p.id)||null}));
}
export function catalogState(c,{tab='people',type='',job='',query='',page=0}={},display=x=>x){
 if(!TABS.includes(tab))tab='people';const all=catalogEntries(c,tab),types=[...new Set(all.map(v=>v.typeLabel).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr')),jobs=[...new Set(all.map(v=>v.job).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
 const q=fold(query.trim().slice(0,100)),filtered=all.filter(e=>(!type||e.typeLabel===type)&&(!job||e.job===job)&&(!q||fold([e.title,e.id,e.artId,e.subtitle,e.role,e.place?.label,e.workPlace?.label,display(e.subtitle),display(e.job),display(e.role),display(e.typeLabel),display(e.place?.label),display(e.workPlace?.label)].join(' ')).includes(q)));
 const pages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE)),safePage=Math.min(pages-1,Math.max(0,Number.isInteger(page)?page:0));
 return {tab,type,job,query,page:safePage,pages,total:filtered.length,all:all.length,entries:filtered.slice(safePage*PAGE_SIZE,(safePage+1)*PAGE_SIZE),types,jobs};
}
