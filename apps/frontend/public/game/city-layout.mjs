// Deterministic irregular city plan; geometry and navigation share the same coordinates.
export const organicRoads=[
  {
    "id": "boulevard-central",
    "type": "avenue",
    "width": 7.5,
    "path": [
      [
        -140,
        -2
      ],
      [
        -121,
        -7
      ],
      [
        -96,
        -4
      ],
      [
        -72,
        4
      ],
      [
        -46,
        7
      ],
      [
        -22,
        3
      ],
      [
        0,
        0
      ],
      [
        22,
        -5
      ],
      [
        47,
        -8
      ],
      [
        76,
        -3
      ],
      [
        105,
        5
      ],
      [
        139,
        2
      ]
    ]
  },
  {
    "id": "north-cross",
    "type": "street",
    "width": 4.2,
    "path": [
      [
        -26,
        -50
      ],
      [
        -25,
        -25
      ],
      [
        -22,
        3
      ],
      [
        -25,
        27
      ],
      [
        -25,
        49
      ]
    ]
  },
  {
    "id": "finance-civic",
    "type": "street",
    "width": 4.2,
    "path": [
      [
        82,
        -50
      ],
      [
        80,
        -25
      ],
      [
        76,
        -3
      ],
      [
        81,
        22
      ],
      [
        82,
        49
      ]
    ]
  }
];
const roads=organicRoads;
const zones={"explore":[-141,-51,-79,51],"create":[-80,-51,-24,51],"intelligence":[-24,-51,24,51],"finance":[24,-51,80,51],"workspace":[80,-51,141,51],"community":[-47,53,47,77]};
const free=[[-45,52,-35,62],[35,52,45,62],[-47,64,-36,76]];
function distanceToSegment(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)}
export function rotatePoint(b,x,z){const c=Math.cos(b.angle||0),s=Math.sin(b.angle||0),dx=x-b.x,dz=z-b.z;return {x:b.x+c*dx+s*dz,z:b.z-s*dx+c*dz}}
export function localPoint(b,x,z){return rotatePoint({...b,angle:-(b.angle||0)},x,z)}
export function footprint(b,pad=0){const w=b.w/2+pad,d=b.depth/2+pad;return [[-w,-d],[w,-d],[w,d],[-w,d]].map(([x,z])=>rotatePoint(b,b.x+x,b.z+z))}
export function extent(b,pad=0){const p=footprint(b,pad);return [Math.min(...p.map(v=>v.x)),Math.min(...p.map(v=>v.z)),Math.max(...p.map(v=>v.x)),Math.max(...p.map(v=>v.z))]}
function overlaps(a,b,gap=0){return a[0]<b[2]+gap&&a[2]+gap>b[0]&&a[1]<b[3]+gap&&a[3]+gap>b[1]}
export function layout(catalog,districts){
 const rangeFor=(group)=>zones[group];
 for(let retry=0;retry<120;retry++){
 let seed=298417+retry*7131;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const out=[]; const range=(a,b)=>a+(b-a)*random();let failed=false;
 for(const group of ['community','explore','create','intelligence','finance','workspace']){
  const list=catalog.filter(m=>m.group===group),zone=rangeFor(group),color=districts.find(d=>d.id===group).color;
  for(let i=0;i<list.length;i++){
   const m=list[i];let found;
   for(let attempt=0;attempt<3500&&!found;attempt++){
    const large=['museum','arena','parliament','campus','market','factory'].includes(m.shape);
    const w=range(large?11:10,large?14:12.5),depth=range(10,large?12.5:11.5);
    const angle=range(-.48,.48)+(random()<.34?Math.PI:0);
    const b={...m,x:range(zone[0]+5,zone[2]-5),z:range(zone[1]+5,zone[3]-5),w,depth,angle,height:Math.round(m.height*range(.86,1.22)*10)/10,color:color.map((v,k)=>Math.min(.99,v*range(.68,1.05)+((i+k)%4===0?.12:0)))};
    b.door=rotatePoint(b,b.x,b.z+depth/2+3.4);
    const box=extent(b,.6);
    if(box[0]<zone[0]||box[1]<zone[1]||box[2]>zone[2]||box[3]>zone[3])continue;
    if(b.door.x<-138||b.door.x>138||b.door.z<-48||b.door.z>74)continue;
    const doorRect=[b.door.x-2.4,b.door.z-2.4,b.door.x+2.4,b.door.z+2.4];
    if(free.some(p=>overlaps(box,p,.5)||overlaps(doorRect,p)))continue;
    if(out.some(p=>overlaps(box,extent(p,.6),1.7)||overlaps(doorRect,extent(p,.6))||overlaps(box,[p.door.x-2.4,p.door.z-2.4,p.door.x+2.4,p.door.z+2.4])))continue;
    if(roads.some(r=>r.path.slice(1).some((q,j)=>distanceToSegment(b.x,b.z,r.path[j],q)<Math.hypot(w/2+.6,depth/2+.6)+r.width/2+.3)))continue;
    found=b;
   }
   if(!found){failed=true;break}out.push(found);
  }if(failed)break;
 }
 if(!failed)return catalog.map(m=>out.find(b=>b.id===m.id));
 }
 throw Error('No safe organic layout');
}

// Two offset lanes form a closed circuit with end turns on the boulevard.
export function boulevardLoop(offset=1.5){
 const path=organicRoads[0].path.map(p=>[...p]);
 const trim=(a,b,n)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [a[0]+(b[0]-a[0])*n/l,a[1]+(b[1]-a[1])*n/l]};
 path[0]=trim(path[0],path[1],5);path[path.length-1]=trim(path.at(-1),path.at(-2),5);
 const lane=side=>path.map((p,i)=>{
  const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  return [p[0]-dz/l*offset*side,p[1]+dx/l*offset*side];
 });
 return [...lane(1),...lane(-1).reverse()];
}
export function loopLength(path){return path.reduce((n,a,i)=>{const b=path[(i+1)%path.length];return n+Math.hypot(b[0]-a[0],b[1]-a[1]);},0)}
export function loopPoint(path,distance){
 const total=loopLength(path);let d=((distance%total)+total)%total;
 for(let i=0;i<path.length;i++){
  const a=path[i],b=path[(i+1)%path.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  if(d<=l||i===path.length-1)return {x:a[0]+dx*d/l,z:a[1]+dz*d/l,heading:Math.atan2(dx,-dz)};
  d-=l;
 }
}
