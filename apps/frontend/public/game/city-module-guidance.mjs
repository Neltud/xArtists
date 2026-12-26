import {moduleTarget} from './module-host.mjs';

// The same editorial guidance used by the React modules, never a capability check.
// A missing catalogue leaves an honest generic description; canonical service links
// are resolved only via moduleTarget, including community aliases.
export function moduleGuidance(buildings,id,catalogue={}){
 const b=buildings.find(item=>item.id===id),target=moduleTarget(buildings,id);
 if(!b||!target)return null;
 const row=Object.hasOwn(catalogue,b.id)?catalogue[b.id]:Object.hasOwn(catalogue,target.id)?catalogue[target.id]:null;
 const valid=Array.isArray(row)&&row.length===4&&row.every(s=>typeof s==='string'&&s.trim()&&s.length<=200);
 return {...target,name:b.name,action:valid?row[0]:'Consulter les informations du module',limit:valid?row[1]:'Vérifiez les conditions d’accès dans le service.',editorial:!!valid};
}
