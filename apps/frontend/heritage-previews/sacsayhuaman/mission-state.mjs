export const SAVE_KEY='xartists-sacsayhuaman-reconstructed-v1-local';
export const ORDER=Object.freeze(['joint-a','joint-b','joint-c','passage','symbol-water','symbol-mountain','symbol-sun','door','altar']);
export const CODE=Object.freeze(['sun','water','mountain']);
export const REWARD='Pierre-clé virtuelle';
export const TEXT=Object.freeze({
'joint-a':['Inspecte le premier joint','Le raccord montre un travail de taille et d’ajustement remarquable.'],
'joint-b':['Inspecte le deuxième joint','Les surfaces bombées et les arêtes irrégulières composent la maçonnerie.'],
'joint-c':['Inspecte le troisième joint','Comment les bâtisseurs incas ont-ils obtenu un ajustement si précis qu’il semble difficile à reproduire, même avec nos outils modernes ?'],
'passage':['Approche le seuil narratif','La galerie qui suit est entièrement fictive : aucune entrée réelle ni découverte archéologique.'],
'symbol-water':['Observe le signe de l’eau','Signe inventé pour le jeu. Le carnet indique l’eau en deuxième position.'],
'symbol-mountain':['Observe le signe de la montagne','Signe inventé pour le jeu. La montagne est en troisième position.'],
'symbol-sun':['Observe le signe solaire','Signe inventé pour le jeu. Le soleil est en première position.'],
'door':['Ouvre la porte imaginaire','L’énigme est résolue. La chambre n’est pas une structure archéologique attestée.'],
'altar':['Active la projection imaginaire','Il reste tout à découvrir.']});
export const ACTS=Object.freeze({plaza:'Acte 1 · Trois terrasses, patrimoine interprété',tunnel:'Acte 2 · Galerie entièrement fictive',chamber:'Acte 3 · Chambre entièrement fictive',complete:'Enquête terminée'});
export function state(raw){let n=0;if(raw&&raw.schema===1&&Array.isArray(raw.completed)&&raw.completed.length<=ORDER.length){const a=raw.completed;if(a.every((id,i)=>id===ORDER[i]))n=a.length}return {schema:1,completed:ORDER.slice(0,n),reward:n===ORDER.length?REWARD:null}};
export const stage=s=>s.completed.length===ORDER.length?'complete':s.completed.length<4?'plaza':s.completed.length<8?'tunnel':'chamber';
export function accept(s,id,{fiction=false,code=[]}={}){s=state(s);if(ORDER[s.completed.length]!==id)return {ok:false,reason:'order',state:s};if(id==='passage'&&!fiction)return {ok:false,reason:'fiction',state:s};if(id==='door'&&(code.length!==CODE.length||code.some((v,i)=>v!==CODE[i])))return {ok:false,reason:'code',state:s};return {ok:true,state:state({schema:1,completed:[...s.completed,id]})}}
