import reference from './khufu-course-reference.mjs';
// Historical measurements, not a modern block-for-block survey. The NE
// nineteenth-century transcription is retained raw, normalized only to the
// existing nominal overall mesh height. Uppermost courses were fragmentary.
export const KHUFU_COURSE_REFERENCE=Object.freeze(reference.heightsMetres);
export function courseLevels(p){if(!p||!Number.isFinite(p.current)||p.current<=0)throw Error('height');const raw=p.id==='khufu'?KHUFU_COURSE_REFERENCE:Array.from({length:Math.round(p.current/.78)},(_,i)=>.76+.18*Math.sin(i*.34)+.09*Math.sin(i*1.17));const total=raw.reduce((s,x)=>s+x,0),levels=[0];for(let q of raw)levels.push(levels.at(-1)+q*p.current/total);levels[levels.length-1]=p.current;return levels}
const rand=(a,b,c,d=0)=>{const x=Math.sin(a*127.1+b*311.7+c*74.7+d*19.7)*43758.5453;return x-Math.floor(x)};
function widthAt(p,y,side){return (side%2?p.depth:p.width)*(1-y/p.original)}
function depthAt(p,y,side){return (side%2?p.width:p.depth)*(1-y/p.original)/2}
export function facePoint(p,side,y,u,out,baseY=y){const d=depthAt(p,baseY,side)+out;return side===0?[u,y,-d]:side===1?[d,y,u]:side===2?[-u,y,d]:[-d,y,-u]}
function blockWidths(p,side,row,h,w){const widths=[],base=row<6?2.45:row<24?1.95:1.55;let u=-w/2;for(let i=0;u<w/2-.0001;i++){let span=base*(.62+rand(row,i,side)*.82);if(w/2-u<span+.35)span=w/2-u;widths.push([u,u+span,i]);u+=span;}return widths}
// Pure deterministic near-chunk authored geometry. All seam geometry lies
// inside the existing conservative 1m collision buffer; no extra floor.
export function masonryPatch(p,levels,side,centerU,{mobile=false,maxRows=mobile?26:30,span=mobile?100:116,startRow=0}={}){if(![0,1,2,3].includes(side)||!Number.isFinite(centerU))throw Error('invalid masonry request');const positions=[],uv=[],colors=[],indices=[];let blocks=0;let rowCount=Math.min(startRow+maxRows,levels.length-1);const put=(q,col,tex)=>{const i=positions.length/3;positions.push(...q);uv.push(...tex);colors.push(...col);return i};
 for(let row=startRow;row<rowCount;row++){const y=levels[row],top=levels[row+1],h=top-y,w=widthAt(p,y,side);if(w<=.1)continue;
  for(const [a,b,i] of blockWidths(p,side,row,h,w)){if(b<centerU-span/2||a>centerU+span/2||b-a<.16)continue;const width=b-a,gap=Math.min(.27,.055+.19*rand(row,i,side,2)),lo=a+gap*.5,hi=b-gap*.5;if(hi-lo<.08)continue;const bottom=y+.025+rand(row,i,side,3)*.064,upper=top-.035-rand(row,i,side,4)*.085,bevel=Math.min(width*.38,h*.37,.08+rand(row,i,side,5)*.37),edgeFade=Math.max(.10,Math.min(1,(rowCount-row)/6,(span*.5-Math.abs((a+b)*.5-centerU))/12)),out=(.08+Math.pow(rand(row,i,side,6),.90)*.34)*edgeFade;const baseTint=.48+rand(row,i,side,7)*.55,phase=rand(row,i,side,8)*8;
   // 8 chipped rim vertices, 8 raised face vertices, a rough convex center.
   const jitter=j=>.55+rand(row,i,side,60+j)*.65;const outline=[[lo+bevel*jitter(0),bottom+.03*h*jitter(1)],[hi-bevel*jitter(2),bottom+.02*h*jitter(3)],[hi-.055*width*jitter(4),bottom+bevel*jitter(5)],[hi-.035*width*jitter(6),upper-bevel*jitter(7)],[hi-bevel*jitter(8),upper-.025*h*jitter(9)],[lo+bevel*jitter(10),upper-.04*h*jitter(11)],[lo+.025*width*jitter(12),upper-bevel*jitter(13)],[lo+.018*width*jitter(14),bottom+bevel*jitter(15)]];const center=[(lo+hi)/2,(bottom+upper)/2];let rim=[],front=[];
   for(let j=0;j<8;j++){const v=outline[j],tint=baseTint*(.54+rand(row,i,side,j+10)*.29);rim.push(put(facePoint(p,side,v[1],v[0],.014,y),[tint,tint*.98,tint*.95],[(v[0]-lo)/2.4+phase,(v[1]-bottom)/2.4]));const q=[center[0]+(v[0]-center[0])*(.75+.16*rand(row,i,side,j+31)),center[1]+(v[1]-center[1])*(.69+.22*rand(row,i,side,j+41))],depth=out*(.24+.74*rand(row,i,side,j+20));front.push(put(facePoint(p,side,q[1],q[0],depth,y),[baseTint*(.87+.22*rand(row,i,side,j+70)),baseTint*.96,baseTint*.91],[(q[0]-lo)/2.4+phase,(q[1]-bottom)/2.4]));}
   const mid=put(facePoint(p,side,center[1]+.06*h*(rand(row,i,side,52)-.5),center[0]+.10*width*(rand(row,i,side,53)-.5),out,y),[baseTint*1.03,baseTint,baseTint*.96],[(center[0]-lo)/2.4+phase,(center[1]-bottom)/2.4]);
   for(let j=0;j<8;j++){const k=(j+1)%8;indices.push(rim[j],front[k],rim[k],rim[j],front[j],front[k],front[j],mid,front[k]);}blocks++;
  }
 }
 return {positions,uv,colors,indices,blocks,rows:rowCount,side,centerU,triangles:indices.length/3};
}
export function nearMasonryFaces(p,camera,{mobile=false}={}){const x=camera[0]-p.x,z=camera[2]-p.z,rx=p.width/2,rz=p.depth/2;const max=mobile?78:115,faces=[];for(const [side,d,u] of [[0,-z-rz,x],[1,x-rx,z],[2,z-rz,-x],[3,-x-rx,-z]]){const half=side%2?rz:rx;if(d>=-1&&d<max&&Math.abs(u)<half+max*.45){const center=Math.round(Math.max(-half,Math.min(half,u))/16)*16;faces.push({side,centerU:center,d})}}return faces.sort((a,b)=>a.d-b.d).slice(0,2)}
