/**
 * Bucegi fictional expedition set — procedural 3D geometry for xArtists mesh API.
 * Coordinates are local artistic approximation, not survey data.
 * No private screenplay, licensed music, or purported real secret tunnel geometry.
 * Mesh contract: box(cx,bottomY,cz,width,height,depth,material), quad(a,b,c,d,material).
 */
export const BUCEGI_SET=Object.freeze({
 id:'bucegi-expedition',status:'prototype',
 bounds:Object.freeze({minX:-80,maxX:80,minZ:-85,maxZ:85}),
 entry:Object.freeze({x:0,z:58}),
 caveMouth:Object.freeze({x:0,z:-34}),
 chambers:Object.freeze([{id:'threshold',x:0,z:-44},{id:'gallery',x:0,z:-61}]),
});
const color=(r,g,b)=>[r,g,b];
function height(x,z){
 const r=Math.hypot(x*.7,z*.54);
 return Math.max(0,12+18*Math.sin(x*.038+z*.014)+12*Math.cos(z*.045-x*.018)-.21*r);
}
export function bucegiHeightAt(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z))return 0;
 // A navigable plateau and passage to the cave entrance.
 if(Math.abs(x)<4&&z>-39&&z<66)return 1;
 return Math.max(0,height(x,z));
}
export function bucegiWalkable(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 if(x < -76||x > 76||z < -78||z > 78)return false;
 return Math.abs(x)<3.2&&z>=-62&&z<=66;
}
export function addBucegiExpedition(mesh,{detail=true}={}){
 if(!mesh||typeof mesh.quad!=='function'||typeof mesh.box!=='function')throw new TypeError('Expected xArtists mesh builder');
 const rock=color(.34,.38,.38),rock2=color(.43,.45,.43),snow=color(.77,.82,.83),floor=color(.23,.27,.29);
 const step=detail?5:10;
 let triangles=0;
 for(let z=-80;z<80;z+=step)for(let x=-80;x<80;x+=step){
  const a=[x,bucegiHeightAt(x,z),z],b=[x+step,bucegiHeightAt(x+step,z),z],c=[x+step,bucegiHeightAt(x+step,z+step),z+step],d=[x,bucegiHeightAt(x,z+step),z+step];
  const material=Math.max(a[1],b[1],c[1],d[1])>25?snow:((x+z)/step)%3===0?rock2:rock;
  mesh.quad(a,b,c,d,material);triangles+=2;
 }
 // Original constructed tunnel, explicitly fictional. The walking floor is flat.
 mesh.box(0,-.45,-49,7,.45,30,floor);
 for(let z=-64;z<=-36;z+=4){
  mesh.box(-4,0,z,1.3,5,3.8,rock);
  mesh.box(4,0,z,1.3,5,3.8,rock);
  mesh.box(0,5,z,9.3,1.2,3.8,rock2);
 }
 // A visible exterior entrance lintel and two columns.
 for(const x of [-4.3,4.3])mesh.box(x,0,-34,1.2,5.5,2,rock2);
 mesh.box(0,5.5,-34,10,1.3,2,rock);
 return {triangles,detail,entry:BUCEGI_SET.entry,caveMouth:BUCEGI_SET.caveMouth};
}
