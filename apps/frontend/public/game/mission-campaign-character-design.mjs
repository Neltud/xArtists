/** Original stylised wardrobe and silhouette design; no likeness or story data. */
export const OUTFITS=Object.freeze(['artisan','flight','tailored','longcoat','technical']);
export const HAIR_DESIGNS=Object.freeze(['wavy','crop','bob','bun','parted']);
export const ACCESSORIES=Object.freeze(['satchel','scarf','earrings','bookbag','glasses']);
export const FACIAL_DESIGNS=Object.freeze(['clean','stubble','beard']);
export const ACCENT_COLORS=Object.freeze(Object.fromEntries(Object.entries({ochre:[.82,.54,.21],coral:[.84,.35,.29],jade:[.22,.68,.52],indigo:[.34,.40,.73],copper:[.72,.38,.20]}).map(([k,v])=>[k,Object.freeze(v)])));
export function validateCharacterAppearance(a){
 if(a===undefined)return undefined;
 if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>!['outfit','hair','accessory','facial','accent','note'].includes(k))||!OUTFITS.includes(a.outfit)||!HAIR_DESIGNS.includes(a.hair)||!ACCESSORIES.includes(a.accessory)||!FACIAL_DESIGNS.includes(a.facial)||!Object.hasOwn(ACCENT_COLORS,a.accent)||typeof a.note!=='string'||!a.note.trim()||a.note.length>180||/[\u0000-\u001f\u007f]/.test(a.note))throw Error('Apparence de personnage invalide');
 return Object.freeze({...a});
}
