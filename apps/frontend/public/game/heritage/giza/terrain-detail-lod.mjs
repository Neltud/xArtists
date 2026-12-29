// Display subdivision only. This module never changes terrain data, collision,
// movement, world coordinates, archaeology or authored locations.
import {triangleGround} from './giza-ground.mjs';
import {terrainUV,terrainTint} from './giza-material-model.mjs';
export const DETAIL=Object.freeze({cells:6,subdivisions:10,hysteresisMeters:2,enterHeight:6,exitHeight:10});
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export function terrainLayout(t){if(!t||!Number.isInteger(t.nx)||!Number.isInteger(t.nz)||t.nx<2||t.nz<2||!Number.isFinite(t.spacing)||t.spacing<=0||![t.xmin,t.zmin].every(Number.isFinite)||t.elevation?.length!==t.nx*t.nz)throw Error('Invalid terrain grid');return {cols:t.nx-1,rows:t.nz-1,cx:Math.min(DETAIL.cells,t.nx-1),cz:Math.min(DETAIL.cells,t.nz-1)};}
// Center updates only after crossing a cell's midpoint + 2 m hysteresis.
// Patch remains whole coarse cells, clamped to full grid at edges. Aerial
// views restore the whole coarse mesh; vertical hysteresis prevents flapping.
export function chooseTerrainPatch(t,camera,previous=null){const {cols,rows,cx,cz}=terrainLayout(t),{x,y,z}=camera||{};
 if(![x,y,z].every(Number.isFinite)||x<t.xmin||z<t.zmin||x>t.xmin+cols*t.spacing||z>t.zmin+rows*t.spacing)return null;
 const h=y-triangleGround(t,x,z);if(!Number.isFinite(h)||h<-.5||h>(previous?DETAIL.exitHeight:DETAIL.enterHeight))return null;
 const gx=(x-t.xmin)/t.spacing,gz=(z-t.zmin)/t.spacing,margin=Math.min(.25,DETAIL.hysteresisMeters/t.spacing);
 const center=(g,p,max)=>Number.isInteger(p)&&Math.abs(g-p)<=.5+margin?p:clamp(Math.round(g),0,max);
 const ix=center(gx,previous?.centerI,cols),iz=center(gz,previous?.centerJ,rows),i0=clamp(ix-Math.floor(cx/2),0,cols-cx),j0=clamp(iz-Math.floor(cz/2),0,rows-cz);
 return {centerI:ix,centerJ:iz,i0,j0,i1:i0+cx,j1:j0+cz,key:[i0,j0,i0+cx,j0+cz].join(':')};
}
export function coarseIndexCapacity(t){const {cols,rows}=terrainLayout(t);return cols*rows*6;}
export function patchCoversCell(p,i,j){return !!p&&i>=p.i0&&i<p.i1&&j>=p.j0&&j<p.j1;}
export function writeCoarseIndices(t,patch,out){const {cols,rows}=terrainLayout(t);if(out.length<cols*rows*6)throw Error('Coarse index capacity');let k=0;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){if(patchCoversCell(patch,i,j))continue;const a=j*t.nx+i;out[k++]=a;out[k++]=a+t.nx;out[k++]=a+1;out[k++]=a+1;out[k++]=a+t.nx;out[k++]=a+t.nx+1;}
 return k;
}
export function coarseVertexData(t){terrainLayout(t);const positions=new Float32Array(t.nx*t.nz*3),uv=new Float32Array(t.nx*t.nz*2),colors=new Float32Array(t.nx*t.nz*3);
 for(let j=0;j<t.nz;j++)for(let i=0;i<t.nx;i++){const q=j*t.nx+i,x=t.xmin+i*t.spacing,z=t.zmin+j*t.spacing;positions.set([x,triangleGround(t,x,z),z],q*3);uv.set(terrainUV(x,z),q*2);colors.set(terrainTint(x,z),q*3)}return {positions,uv,colors};
}
// Sample a coarse vertex attribute on original a-c-b / b-c-d diagonal.
// At outer terrain edge, inclusive coordinates are intentional.
export function coarseAttribute(t,attribute,stride,gx,gz){const i=clamp(Math.floor(gx),0,t.nx-2),j=clamp(Math.floor(gz),0,t.nz-2),a=clamp(gx-i,0,1),b=clamp(gz-j,0,1),q=j*t.nx+i,indices=a+b<=1?[q,q+1,q+t.nx]:[q+1,q+t.nx,q+t.nx+1],w=a+b<=1?[1-a-b,a,b]:[1-b,1-a,a+b-1];
 return Array.from({length:stride},(_,n)=>indices.reduce((v,idx,k)=>v+attribute[idx*stride+n]*w[k],0));
}
export function buildTerrainDetail(t,p,coarseColors){const {cols,rows}=terrainLayout(t);if(!p||![p.i0,p.j0,p.i1,p.j1].every(Number.isInteger)||p.i0<0||p.j0<0||p.i1>cols||p.j1>rows||p.i1<=p.i0||p.j1<=p.j0||p.i1-p.i0>DETAIL.cells||p.j1-p.j0>DETAIL.cells)throw Error('Invalid detail patch');
 const sub=DETAIL.subdivisions,nx=(p.i1-p.i0)*sub+1,nz=(p.j1-p.j0)*sub+1,count=nx*nz;
 const positions=new Float32Array(count*3),uv=new Float32Array(count*2),colors=new Float32Array(count*3),indices=new Uint16Array((nx-1)*(nz-1)*6);let k=0;
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const gx=p.i0+i/sub,gz=p.j0+j/sub,x=t.xmin+gx*t.spacing,z=t.zmin+gz*t.spacing,q=j*nx+i;positions.set([x,triangleGround(t,x,z),z],q*3);uv.set(terrainUV(x,z),q*2);
  // Fade fine color to exact coarse linear interpolation across 2 m at
  // boundaries, preventing tint discontinuity without sacrificing near detail.
  let edge=Math.min(i,j,nx-1-i,nz-1-j)*t.spacing/sub,w=clamp(edge/2,0,1),fine=terrainTint(x,z),base=coarseAttribute(t,coarseColors,3,gx,gz);colors.set(base.map((v,n)=>v+(fine[n]-v)*w),q*3);
  if(i<nx-1&&j<nz-1){indices[k++]=q;indices[k++]=q+nx;indices[k++]=q+1;indices[k++]=q+1;indices[k++]=q+nx;indices[k++]=q+nx+1;}
 }
 // Subdivision is always an integral subdivision of each cell, and every
 // diagonal in a fine cell has the same orientation as the original.
 // The original piecewise-linear surface is represented exactly, no offset,
 // skirts, overlapped coarse faces, invented high-frequency elevation.
 return {positions,uv,colors,indices,nx,nz};
}
export function blendBoundaryNormals(t,p,detailNormals,coarseNormals,nx,nz){const sub=DETAIL.subdivisions;for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){let edge=Math.min(i,j,nx-1-i,nz-1-j)*t.spacing/sub,w=clamp(edge/2,0,1);if(w===1)continue;const q=(j*nx+i)*3,base=coarseAttribute(t,coarseNormals,3,p.i0+i/sub,p.j0+j/sub);for(let n=0;n<3;n++)detailNormals[q+n]=base[n]+(detailNormals[q+n]-base[n])*w;}return detailNormals;}
