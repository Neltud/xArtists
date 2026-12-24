// Antibes (Nelson Tuduri, 2021), NFTUDURI-2990b6-91. The artwork is a
// crayon drawing in situ. This is a local-scale interpretation, not a
// survey of Antibes or an assertion of physical ownership.
const rect=(x0,z0,x1,z1)=>Object.freeze({x0,z0,x1,z1});
export const ANTIBES=Object.freeze({id:'antibes-art',name:'Antibes',artist:'Nelson Tuduri',year:2021,medium:'Crayon · dessin réalisé sur place',originalStatus:'Original physique hors commercialisation (sauf numérique), selon les métadonnées NFT.',nft:'NFTUDURI-2990b6-91',source:'https://explorer.multiversx.com/nfts/NFTUDURI-2990b6-91',metadata:'https://api.multiversx.com/nfts/NFTUDURI-2990b6-91',image:'https://media.multiversx.com/nfts/asset/bafybeiacklh62reqo24xrqb5lhwyuvkc54fkvbupvl5ahvfzrkwu3i47cq/item.jpg',thumbnail:'https://media.multiversx.com/nfts/thumbnail/NFTUDURI-2990b6-fb5049e1',thumbnailSha256:'3aa52319b6d1020439b765580541fb4f6c3505bcf29d9f45568f5deef6bdc2b2',catalogueScanSha256:'3f93a2ecc8c228053c53c753417a3f06c05cb4615b0b9b03c46903d7f734958f',catalogueScanSize:Object.freeze([3307,4677]),previewPath:'./art/antibes-2021-preview.jpg',previewSha256:'2d62b2f91575b4b343b4b6e0c6cb4fcb1addcfec16063adc6551a99658124fc5',previewSize:Object.freeze([919,1300]),interpretation:'Ruelle en relief inspirée du dessin; pas une reconstitution géographique.',rect:rect(-9,-61,13,5),entry:Object.freeze({x:0,z:3}),exit:Object.freeze({x:0,z:3}),viewpoint:Object.freeze({x:0,z:-54}),cartel:Object.freeze({x:-2.3,z:2}),local:true,openAir:true});
export const ANTIBES_RISE=3.2,ANTIBES_STEP_COUNT=20,ANTIBES_STEP_RUN=.4,ANTIBES_RISER=.16,ANTIBES_STAIR_START=-13,ANTIBES_STAIR_END=ANTIBES_STAIR_START-ANTIBES_STEP_COUNT*ANTIBES_STEP_RUN;
export const ANTIBES_RAMP_START=0,ANTIBES_RAMP_END=-48;
const corridors=Object.freeze({central:rect(-3.4,-59,3.4,5),ramp:rect(5.2,-48,8.4,0),lower:rect(-3.4,0,8.4,5),upper:rect(-3.4,-59,8.4,-48)});
export const ANTIBES_WALKABLE=Object.freeze(Object.values(corridors));
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const inside=(r,x,z)=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1;
export function antibesContains(x,z){return Number.isFinite(x)&&Number.isFinite(z)&&inside(ANTIBES.rect,x,z)}
export function antibesWalkable(x,z){return Number.isFinite(x)&&Number.isFinite(z)&&ANTIBES_WALKABLE.some(r=>inside(r,x,z))}
export function antibesGroundAt(x,z){
 if(!antibesWalkable(x,z))return null;
 if(inside(corridors.lower,x,z))return 0;
 if(inside(corridors.upper,x,z))return ANTIBES_RISE;
 if(inside(corridors.ramp,x,z))return ANTIBES_RISE*clamp((ANTIBES_RAMP_START-z)/(ANTIBES_RAMP_START-ANTIBES_RAMP_END),0,1);
 if(z>=ANTIBES_STAIR_START)return 0;
 if(z<=ANTIBES_STAIR_END)return ANTIBES_RISE;
 return Math.ceil((ANTIBES_STAIR_START-z)/ANTIBES_STEP_RUN-1e-8)*ANTIBES_RISER;
}
// Clearance for a pedestrian circle, based on the union of the four actual
// rendered surfaces, not overlapping shrunk rectangles (which would create
// invisible walls at landing/ramp junctions). Vehicles are not admitted.
// A registered, validated external road may call connected=true at the
// ground-level entry seam, never elsewhere. No local terrain is assumed
// outside z=5; the world must supply its own flat approach there.
export function antibesEntrySeam(x,z,r=.65){return [x,z,r].every(Number.isFinite)&&r>=0&&Math.abs(x)+r<=2.2&&z>=5-r-.01&&z<=5+r+.01}
export function antibesBlocked(x,z,r=.65,{vehicle=false,connected=false}={}){
 if(!Number.isFinite(r)||r<0||vehicle)return true;
 if(connected&&antibesEntrySeam(x,z,r))return false;
 if(!antibesWalkable(x,z))return true;
 // A disc fits a rectilinear polygon iff its minimum distance from every
 // complement rectangle is at least r. The only internal notches are the
 // central-ramp divider and the right of the lower/upper approach.
 const margin=1e-7;
 if(x-r<-3.4-margin||x+r>8.4+margin||z-r<-59-margin||z+r>5+margin)return true;
 const dist=(q)=>Math.hypot(Math.max(q.x0-x,0,x-q.x1),Math.max(q.z0-z,0,z-q.z1));
 return dist(rect(3.4,-48,5.2,0))<r-margin;
}
// The only routes are real local paths, not shortcuts/teleports. Both begin
// at the same entrance and reach the same belvedere, and can be reversed.
const points=a=>Object.freeze(a.map(([x,z])=>Object.freeze({x,z})));
const stairs=points([[0,3],[0,-12],[0,-22],[0,-54]]);
const ramp=points([[0,3],[6.8,3],[6.8,-52],[0,-52],[0,-54]]);
export function antibesRoute({accessible=false,reverse=false}={}){const rs=accessible?ramp:stairs;return reverse?Object.freeze([...rs].reverse()):rs}
export function antibesCartelNear(p){return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.hypot(p.x-ANTIBES.cartel.x,p.z-ANTIBES.cartel.z)<1.9}
// The placement register must supply origin and yaw. Transform coordinates
// without mutating the layout; local Y remains elevation above entry floor.
export function antibesTransform(local,placement){
 const {x,z,y=0}=local,{x:ox,z:oz,y:oy=0,yaw=0}=placement||{};
 if(![x,z,y,ox,oz,oy,yaw].every(Number.isFinite))throw Error('Antibes placement must be explicit and finite');
 const c=Math.cos(yaw),s=Math.sin(yaw);return {x:ox+x*c-z*s,y:oy+y,z:oz+x*s+z*c};
}
export function antibesUntransform(world,placement){const {x,z,y=0}=world,{x:ox,z:oz,y:oy=0,yaw=0}=placement||{};if(![x,z,y,ox,oz,oy,yaw].every(Number.isFinite))throw Error('Antibes placement must be explicit and finite');const dx=x-ox,dz=z-oz,c=Math.cos(yaw),s=Math.sin(yaw);return {x:dx*c+dz*s,y:y-oy,z:-dx*s+dz*c}}
