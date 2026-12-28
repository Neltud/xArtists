// Bounded 3D raster + independent 2D labels. Original overlay clarity approach,
// with direct native label coordinates rather than upscaling world-pixel glyphs.
// Auto/Fluide keep the existing adaptive world budget; HD is an explicit choice.
import {renderSize} from './city-performance.mjs';
export const HD_RASTER=Object.freeze({width:1920,height:1200,pixels:2304000,dpr:2,desktopFloor:1.5,mobileFloor:1.25});
function metric(value,fallback){return Number.isFinite(value)&&value>0?Math.max(1,value):fallback;}
function boundedRaster(width,height,dpr,floor=1){
 const w=metric(width,960),h=metric(height,600),factor=Math.min(HD_RASTER.dpr,Math.max(floor,metric(dpr,1)));
 // Bound both dimensions, area and DPR. Flooring guarantees no rounding overshoot.
 const landscape=w>=h,maxWidth=landscape?HD_RASTER.width:HD_RASTER.height,maxHeight=landscape?HD_RASTER.height:HD_RASTER.width;
 // A portrait handset gets the same rotated budget instead of being clipped
 // to a landscape-only 1200 px vertical limit.
 const cap=Math.min(factor,maxWidth/w,maxHeight/h,Math.sqrt(HD_RASTER.pixels/w/h));
 return {width:Math.max(1,Math.floor(w*cap+1e-8)),height:Math.max(1,Math.floor(h*cap+1e-8))};
}
export function hdRenderSize(width,height,dpr){return boundedRaster(width,height,dpr,metric(width,960)<640?HD_RASTER.mobileFloor:HD_RASTER.desktopFloor);}
export function sceneLayerSizes(width,height,dpr,scale,mode='auto'){
 const w=metric(width,960),h=metric(height,600),baseDpr=metric(dpr,1),hd=mode==='quality';
 const world=hd?hdRenderSize(w,h,baseDpr):renderSize(w,h,baseDpr,scale);
 const nativeLabels=hd?hdRenderSize(w,h,baseDpr):boundedRaster(w,h,baseDpr);
 // Legacy Auto rounds; labels must never be smaller by even one backing pixel.
 const overlay={width:Math.max(world.width,nativeLabels.width),height:Math.max(world.height,nativeLabels.height)};
 const requested=Math.min(HD_RASTER.dpr,Math.max(w<640?HD_RASTER.mobileFloor:HD_RASTER.desktopFloor,baseDpr));
 const governor=hd?1:Math.max(.5,Math.min(1,Number.isFinite(scale)&&scale>0?scale:1));
 return {world,overlay,cssWidth:w,cssHeight:h,governor,mode:hd?'quality':mode==='performance'?'performance':'auto',worldRatio:world.width/w,overlayRatio:overlay.width/w,hdLimited:hd&&(world.width+1<w*requested||world.height+1<h*requested)};
}
export function resizeSceneLayers(world,overlay,context,dpr,scale,mode='auto'){
 const sizes=sceneLayerSizes(world.clientWidth,world.clientHeight,dpr,scale,mode);
 for(const [canvas,size] of [[world,sizes.world],[overlay,sizes.overlay]]){
  if(canvas.width!==size.width)canvas.width=size.width;
  if(canvas.height!==size.height)canvas.height=size.height;
 }
 // Labels now use their own raster coordinates in projection and layout.
 // Do not transform by world resolution: that used to change CSS font sizes
 // and inflate minimum glyphs when the governor dropped world scale.
 context.setTransform(1,0,0,1,0,0);
 const telemetry={renderMode:sizes.mode,renderPixels:`${world.width}x${world.height}`,labelPixels:`${overlay.width}x${overlay.height}`,renderDpr:sizes.worldRatio.toFixed(3),labelDpr:sizes.overlayRatio.toFixed(3),hdLimited:String(sizes.hdLimited)};
 if(world.dataset)for(const [key,value] of Object.entries(telemetry))if(world.dataset[key]!==value)world.dataset[key]=value;
 return sizes;
}
export function resolutionStatus(sizes,fps=null){
 const mode={quality:'HD',performance:'Fluidité',auto:'Auto'}[sizes.mode];
 const pixels=`${sizes.world.width} × ${sizes.world.height} px`;
 const labels=`libellés ${sizes.overlay.width} × ${sizes.overlay.height} px`;
 return `${mode} · ${pixels} · ${labels} · échelle ${Math.round(sizes.governor*100)} %${sizes.hdLimited?' · résolution plafonnée':''}${Number.isFinite(fps)&&fps>0?' · '+Math.round(fps)+' i/s mesurées':''}`;
}
