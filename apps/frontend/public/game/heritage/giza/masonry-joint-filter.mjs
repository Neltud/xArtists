// Display-only periodic joint filtering. It conserves projected joint area
// across pixel footprints; it does not claim measured mortar or block widths.
export const JOINT_FILTER=Object.freeze({verticalHalfWidth:.017,horizontalHalfWidth:.0295,minFootprint:.008,syntheticWeight:.39,photoWeight:.18});
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function integral(x,w){const cell=Math.floor(x),f=x-cell;return cell*2*w+clamp(f,0,w)+Math.max(0,f-(1-w));}
export function filteredJointCoverage(coord,halfWidth,pixelFootprint){
 if(![coord,halfWidth,pixelFootprint].every(Number.isFinite)||halfWidth<0||halfWidth>.5||pixelFootprint<0)throw Error('Invalid periodic joint filter');
 const span=Math.max(JOINT_FILTER.minFootprint,pixelFootprint);
 return clamp((integral(coord+span*.5,halfWidth)-integral(coord-span*.5,halfWidth))/span,0,1);
}
export function masonryJointFactor(x,y,dx,dy,{photo=false}={}){
 const a=filteredJointCoverage(x,JOINT_FILTER.verticalHalfWidth,dx),b=filteredJointCoverage(y,JOINT_FILTER.horizontalHalfWidth,dy);
 const joint=a+b-a*b,weight=photo?JOINT_FILTER.photoWeight:JOINT_FILTER.syntheticWeight;
 return 1-weight*joint;
}
// GLSL follows the same box integral as CPU reference. Only already-present
// masonryUV is sampled, no textures, displacement or additional geometry.
export const MASONRY_JOINT_GLSL=`
float gizaJointIntegral(float x,float w){
 float c=floor(x),f=fract(x);
 return c*(2.0*w)+clamp(f,0.0,w)+max(0.0,f-(1.0-w));
}
float gizaFilteredJoint(float coord,float w,float footprint){
 float span=max(footprint,0.008);
 return clamp((gizaJointIntegral(coord+span*0.5,w)-gizaJointIntegral(coord-span*0.5,w))/span,0.0,1.0);
}
`;
export const MASONRY_JOINT_FRAGMENT=`
vec2 seamNudge=vec2(.09*sin(vMasonry.x*2.7+floor(vMasonry.y)*1.71),.012*sin(vMasonry.x*4.83));
vec2 seamCoord=vMasonry+seamNudge;
float jointX=gizaFilteredJoint(seamCoord.x,.017,fwidth(vMasonry.x));
float jointY=gizaFilteredJoint(seamCoord.y,.0295,fwidth(vMasonry.y));
float mortar=jointX+jointY-jointX*jointY;
`;
export function masonryJointWeight(hasActualMacroPhoto){return hasActualMacroPhoto?JOINT_FILTER.photoWeight:JOINT_FILTER.syntheticWeight;}
