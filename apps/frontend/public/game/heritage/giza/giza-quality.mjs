// Explicit, local, opt-in raster budget. Same CSS viewport, camera, textures,
// geometry, shadows, simulation and interactions in both modes. Film framing
// uses viewport/aspect unchanged; default detail remains original quality.
export function gizaRenderRatio(mode,deviceRatio,maxRatio){
 if(!['detail','fluid'].includes(mode)||!Number.isFinite(deviceRatio)||deviceRatio<=0||!Number.isFinite(maxRatio)||maxRatio<=0)throw TypeError('invalid render quality');
 return Math.min(deviceRatio,maxRatio)*(mode==='fluid'?.65:1);
}
