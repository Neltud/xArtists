// Read-only display adapter for the existing public Sfumato curriculum.
// A curriculum is neither a dated class session nor an entitlement or purchase.
const TITLE='Module 1 — La science du sfumato';
const PRACTICE='Pratiquer une silhouette sans contour dur';
const SECTION_TYPES=Object.freeze({watch:'video',theory:'text',practice:'exercise',reflect:'prompt'});
const plain=(text,max=160)=>typeof text==='string'&&text.trim()===text&&text.length>0&&text.length<=max&&
 !/[<>\u0000-\u001f\u007f]|https?:|www\./i.test(text);
const minutes=n=>Number.isSafeInteger(n)&&n>=1&&n<=180;

export function parseAcademyCurriculum(raw){
 if(raw?.schema!=='tca_module/v1'||raw.id!=='module_01_sfumato'||raw.module_number!==1||
    raw.title!==TITLE||raw.level!=='beginner'||!minutes(raw.estimated_minutes))return null;
 const goals=raw.learning_objectives,sections=raw.sections;
 if(!Array.isArray(goals)||goals.length!==3||!Array.from(goals).every(s=>plain(s))||
    new Set(goals).size!==3||goals[2]!==PRACTICE)return null;
 if(!Array.isArray(sections)||sections.length!==4||new Set(sections.map(s=>s?.id)).size!==4||
    Array.from(sections).some(s=>!s||!Object.hasOwn(SECTION_TYPES,s.id)||s.type!==SECTION_TYPES[s.id]||!plain(s.title,80)))return null;
 // Only allowlisted pedagogical fields leave the parser. Never copy video IDs,
 // professor metadata, arbitrary URLs, access/purchase CTAs or private data.
 return Object.freeze({schema:'academy-display/v1',title:raw.title,level:'Débutant',
  minutes:raw.estimated_minutes,objectiveCount:goals.length,steps:sections.length,
  practice:goals[2].replace('Pratiquer une ','')});
}
export function academyInformationContent(row){
 const heading='ACADÉMIE / SFUMATO',source='Académie Sfumato · programme local v1',tone='#c7dcff';
 if(row?.schema!=='academy-display/v1'||row.title!==TITLE||row.level!=='Débutant'||!minutes(row.minutes)||
    row.objectiveCount!==3||row.steps!==4||row.practice!=='silhouette sans contour dur')
  return {heading,lines:['Programme indisponible'],caption:'Aucun programme local validé',source,tone};
 return {heading,lines:[row.title,row.level+' · env. '+row.minutes+' min','Atelier : '+row.practice],
  caption:row.objectiveCount+' objectifs · '+row.steps+' étapes · date non renseignée',source,
  tone};
}
