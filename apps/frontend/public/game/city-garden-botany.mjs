// Original, stylised botanical profiles. The same transform is used for
// crowns, branches and leaflets. No extra triangles, textures or runtime LOD.
// Dimensions are relative to the existing planter, not real species claims.
const profile=(id,sx,sz,sy,leaf,bark,width)=>Object.freeze({id,sx,sz,sy,leaf:Object.freeze(leaf),bark:Object.freeze(bark),width});
export const GARDEN_BOTANY=Object.freeze([
 profile('oak',1,1,1,[.19,.35,.16],[.27,.20,.14],1.22),
 profile('cypress',.56,.60,1,[.12,.29,.22],[.30,.23,.17],.48),
 profile('olive',.95,.90,.84,[.36,.44,.30],[.38,.33,.26],.72),
 profile('ginkgo',1,.76,.96,[.48,.57,.19],[.32,.27,.20],1.40)
]);
const districts=['explore','create','intelligence','finance','workspace','community'];
export function gardenTreeProfile(garden,side,dz){
 const index=Math.max(0,districts.indexOf(garden?.id));
 return GARDEN_BOTANY[(index+(side>0?2:0)+(dz>0?1:0))%4];
}
// Apply the identical affine transform to branch junctions and all tuft faces.
// The 1.8m root reference is shared with the existing wind shader.
export function gardenTreePoint(p,x,z,form){
 return [x+(p[0]-x)*form.sx,1.8+(p[1]-1.8)*form.sy,z+(p[2]-z)*form.sz];
}
export function gardenTreeShadow(form){
 return {r:.94*Math.sqrt(form.sx*form.sz),h:1.8+(3.75-1.8)*form.sy};
}
