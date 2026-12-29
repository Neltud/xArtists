// Original metric interpretation of the restored exterior, not a survey of stones.
// IGN terrain and Ministry published locator are separate evidence. No external
// photography, plan artwork, branded signage, carved motif, or interior invented.
const finite=Number.isFinite,TAU=Math.PI*2;
export const TABLE_REFERENCE=Object.freeze({
 id:'table-des-marchands',reference:'PA00091386',title:'Table des Marchands',
 latitude:47.5716222894093,longitude:-2.94976092260777,
 outer:[30,25],innerDiameter:19,innerRange:[18,20],entrance:'Sud approximatif, azimut et axes du cairn non mesurés',
 construction:'Néolithique; datation exacte discutée',
 extentSource:'https://archeologie.culture.gouv.fr/megalithes/fr/la-redecouverte-dun-cairn-et-de-ses-assises',
 restorationSource:'https://www.site-megalithique-locmariaquer.fr/content/download/9879803/file/carnet%20de%20visite%20gros%20caract%C3%A8res%20-%20Site%20des%20m%C3%A9galithes%20de%20Locmariaquer.pdf?inLanguage=fre-FR&version=1#page=12',
 locatorSource:'https://www.data.gouv.fr/datasets/immeubles-proteges-au-titre-des-monuments-historiques-2',
 noticeSource:'https://pop.culture.gouv.fr/notice/merimee/PA00091386',
 historicSource:'https://www.persee.fr/doc/bspf_0249-7638_1909_num_6_3_7873',
 status:'Interprétation extérieure à l’échelle réelle sur topographie actuelle; emplacement issu du repère Mérimée sans précision publiée. Ni scan, ni restitution néolithique, ni trajet autorisé réel.'
});
export const MONUMENT_TILE_CENTRE=Object.freeze([-2.95017,47.57168]);
const median=a=>{const b=[...a].sort((x,y)=>x-y);return (b[(b.length-1)>>1]+b[b.length>>1])/2;};
const lerp=(a,b,t)=>a+(b-a)*t;
export function metricLocator(source,longitude,latitude){
 const [lon,lat]=source?.centre||[];
 if(![lon,lat,longitude,latitude].every(finite))throw TypeError('Coordonnées de terrain absentes');
 const r=lat*Math.PI/180,A=6378137,E2=6.6943799901413165e-3,d=Math.sqrt(1-E2*Math.sin(r)**2),n=A/d,m=A*(1-E2)/d**3;
 return {east:(longitude-lon)*Math.PI/180*n*Math.cos(r),south:(lat-latitude)*Math.PI/180*m};
}
function seeded(seed=0x5e08ad){let x=seed>>>0;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
const angular=(a)=>Math.atan2(Math.sin(a),Math.cos(a));
const gray=(rng,base=.40)=>{const v=base+(.5-rng())*.11,warmer=(rng()-.5)*.045;return [v*(1.025+warmer),v*(.985+warmer*.2),v*(.93-warmer)];};
export function makeTableMonument(tile,source,{low=false}={}){
 if(!tile||source?.centre?.length!==2||source.centre.some((x,i)=>Math.abs(x-MONUMENT_TILE_CENTRE[i])>1e-8)||tile.extent!==250||tile.step!==5||tile.measured!==2601)throw Error('Repère dédié aux monuments non vérifié');
 const c=metricLocator(source,TABLE_REFERENCE.longitude,TABLE_REFERENCE.latitude),rx=15,rz=12.5,ir=9.5,iz=3;
 const world=(x,z,y=0)=>tile.toWorld(c.east+x,c.south+z,y);
 const ground=(x,z)=>{const p=world(x,z);const y=tile.groundAt(p.x,p.z);if(y===null)throw Error('Relevé absent sous monument');return y;};
 const local=(x,z)=>{const p=tile.toLocal(x,z);return {x:p.east-c.east,z:p.south-c.south};};
 const blocked=(x,z,r=.35)=>{if(![x,z,r].every(finite)||r<0)return true;const p=local(x,z),f=1+(r+.65)/Math.min(rx,rz);return (p.x/rx)**2+(p.z/rz)**2<=f*f;};
 // Estimate a reference grade from 32 actual samples just outside measured
 // 30x25m base. The DEM already contains the mound: never add its height twice.
 const ring=Array.from({length:32},(_,i)=>{const a=i*TAU/32,x=Math.sin(a)*18.5,z=Math.cos(a)*16;return {x,z,y:ground(x,z)};});
 // Simple local grade: use opposite cardinal samples, robust intercept across ring.
 const gradX=(ground(18.5,0)-ground(-18.5,0))/37,gradZ=(ground(0,16)-ground(0,-16))/32;
 const intercept=median(ring.map(p=>p.y-gradX*p.x-gradZ*p.z));
 const base=(x,z)=>intercept+gradX*x+gradZ*z;
 let sampledPeak=-Infinity,sampledGroundPeak=-Infinity;
 for(let x=-14;x<=14;x+=1)for(let z=-12;z<=12;z+=1)if((x/rx)**2+(z/rz)**2<.95){const y=ground(x,z);sampledPeak=Math.max(sampledPeak,y-base(x,z));sampledGroundPeak=Math.max(sampledGroundPeak,y);}
 // Interpreted envelope close to the observed 5m-grid DEM mound, not a
 // measurement of the actual stone courses; no ancient 5–6m height asserted.
 const peak=Math.max(2.6,Math.min(4.5,sampledPeak+.18)),outerH=.92,innerBase=1.22,innerH=Math.min(2.0,peak-.65);
 const maxSurface=(x,z,h)=>Math.max(base(x,z)+h,ground(x,z)+.12);
 const positions=[],colors=[],ranges={};let stones=0;
 const rng=seeded();
 function tri(a,b,c,co){positions.push(...a,...b,...c);colors.push(...co,...co,...co);}
 function quad(a,b,c,d,co){tri(a,b,c,co);tri(a,c,d,co);}
 const pt=(x,z,y)=>{const p=world(x,z);return [p.x,y,p.z];};
 function ringPoint(a,inner=false){return inner?{x:Math.sin(a)*ir,z:iz+Math.cos(a)*ir}:{x:Math.sin(a)*rx,z:Math.cos(a)*rz};}
 const gap=a=>Math.abs(angular(a))<.095; // approx. 1.4m clear opening; orientation illustrative.
 const face=(a,b,inner,height0,height1,color)=>{
  const p=ringPoint(a,inner),q=ringPoint(b,inner);
  const lowP=height0===0?ground(p.x,p.z)-.04:maxSurface(p.x,p.z,height0),lowQ=height0===0?ground(q.x,q.z)-.04:maxSurface(q.x,q.z,height0);
  const topP=Math.max(lowP+.16,maxSurface(p.x,p.z,height1)),topQ=Math.max(lowQ+.16,maxSurface(q.x,q.z,height1));
  quad(pt(p.x,p.z,lowP),pt(q.x,q.z,lowQ),pt(q.x,q.z,topQ),pt(p.x,p.z,topP),color);
 };
 // Low continuous facing backing, not a solid block across the portal.
 ranges.facings={start:positions.length/9};const n=144;for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n,m=(a+b)/2;if(gap(m))continue;face(a,b,false,0,outerH,[.27,.26,.23]);face(a,b,true,innerBase,innerH,[.29,.28,.25]);}
 ranges.facings.end=positions.length/9;
 ranges.terrace={start:positions.length/9};
 // Two distinct enclosing courses: outer elliptical base and 19m inner ring
 // shifted south by 3m, tangent at entrance. No photograph or plan traced.
 for(let i=0;i<n;i++){
  const a=i*TAU/n,b=(i+1)*TAU/n;
  if(gap((a+b)/2))continue;
  const p=ringPoint(a),q=ringPoint(b),u=ringPoint(a,true),v=ringPoint(b,true);
  const surface=(A,B,f)=>{const x=lerp(A.x,B.x,f),z=lerp(A.z,B.z,f);return pt(x,z,maxSurface(x,z,lerp(outerH,innerBase,f)));};
  for(let k=0;k<6;k++)quad(surface(p,u,k/6),surface(q,v,k/6),surface(q,v,(k+1)/6),surface(p,u,(k+1)/6),[.36,.35,.31]);
 }
 ranges.terrace.end=positions.length/9;ranges.cap={start:positions.length/9};
 // Mound cap triangulated in concentric rings; y follows max of inferred profile
 // and actual current ground surface (+12 cm interpolation clearance) instead of stacking a new cairn.
 const capH=(x,z)=>{const r=Math.min(1,Math.hypot(x,z-iz)/ir);return peak-(peak-innerH)*r**1.25;};
 const capY=(x,z)=>maxSurface(x,z,capH(x,z));
 const K=low?14:22,C=low?80:120;
 const capPoint=(r,a)=>{const x=Math.sin(a)*r*ir,z=iz+Math.cos(a)*r*ir;return pt(x,z,capY(x,z));};
 for(let j=0;j<K;j++)for(let i=0;i<C;i++){
  const a=i*TAU/C,b=(i+1)*TAU/C,p=capPoint(j/K,a),q=capPoint((j+1)/K,a),r=capPoint((j+1)/K,b),s=capPoint(j/K,b);
  if(j===0)tri(p,q,r,gray(rng,.37));else quad(p,q,r,s,gray(rng,.37));
 }
 ranges.cap.end=positions.length/9;ranges.stones={start:positions.length/9};
 // Original irregular 6-sided granite blocks. Merged vertices and faceted
 // normals keep visual detail up close with a bounded single mesh.
 function stone(x,z,y,w,h,d,a,baseColor=.42){
  if(!(w>.02&&h>.02&&d>.02))return;stones++;
  const co=gray(rng,baseColor),lo=[],hi=[],cs=Math.cos(a),sn=Math.sin(a);
  for(let k=0;k<6;k++){const t=k*TAU/6,px=Math.cos(t)*w*.55*(.85+rng()*.16),pz=Math.sin(t)*d*.55*(.86+rng()*.16),dx=px*cs-pz*sn,dz=px*sn+pz*cs;
   lo.push(pt(x+dx,z+dz,y+(rng()-.5)*h*.07));
   hi.push(pt(x+dx*.84,z+dz*.84,y+h*(.87+.13*rng())));
  }
  for(let k=0;k<6;k++){const q=(k+1)%6;quad(lo[k],lo[q],hi[q],hi[k],co.map(v=>v*(.85+.17*rng())));}
  for(let k=1;k<5;k++)tri(hi[0],hi[k],hi[k+1],co.map(v=>v*1.10));
 }
 function facingStones(inner){
  const perimeter=inner?TAU*ir:Math.PI*(3*(rx+rz)-Math.sqrt((3*rx+rz)*(rx+3*rz))),rows=inner?(low?3:4):(low?4:6);
  const count=Math.floor(perimeter/(low?.83:.55));
  for(let j=0;j<rows;j++)for(let k=0;k<count;k++){
   const a=(k+(j%2)*.5+(rng()-.5)*.24)*TAU/count;
   if(gap(a))continue;
   const p=ringPoint(a,inner),foot=inner?maxSurface(p.x,p.z,innerBase):ground(p.x,p.z)-.02,top=Math.max(foot+.16,maxSurface(p.x,p.z,inner?innerH:outerH));
   const h=(top-foot)/rows,w=perimeter/count*(.79+rng()*.20),d=.24+rng()*.12;
   // Stones remain within conservative 65cm collision margin.
   const x=p.x-Math.sin(a)*.075,z=p.z-Math.cos(a)*.075;
   stone(x,z,foot+j*h+(rng()-.5)*h*.15,w,h*(.78+rng()*.22),d,-a+(rng()-.5)*.11,.41+(rng()-.5)*.055);
  }
 }
 facingStones(false);facingStones(true);
 // Rough stone cover on the outer terrace, avoiding a sterile bare annulus.
 // Jittered radial/azimuth cells; fewer larger fragments on mobile.
 const annularBands=low?5:10,annularSlots=low?68:112;
 for(let j=0;j<annularBands;j++)for(let k=0;k<annularSlots;k++){
  const f=(j+.45+(rng()-.5)*.75)/annularBands,a=(k+(j%2)*.5+(rng()-.5)*.88)*TAU/annularSlots;
  if(gap(a))continue;
  const p=ringPoint(a),q=ringPoint(a,true),span=Math.hypot(p.x-q.x,p.z-q.z);
  if(span<.48)continue;
  const x=lerp(p.x,q.x,f),z=lerp(p.z,q.z,f),surfaceY=maxSurface(x,z,lerp(outerH,innerBase,f));
  stone(x,z,surfaceY-.025,(low?.45:.31)+rng()*.34,.075+rng()*.14,(low?.37:.25)+rng()*.29,rng()*Math.PI,.40);
 }
 // Dispersed rubble on top, not floating stones. Deterministic polar samples.
 const rubble=low?260:780;
 for(let i=0;i<rubble;i++){
  const r=Math.sqrt(rng())*.96,a=rng()*TAU,x=Math.sin(a)*r*ir,z=iz+Math.cos(a)*r*ir;
  if(gap(a)&&r>.83)continue;
  stone(x,z,capY(x,z)-.018,.33+rng()*.32,.10+rng()*.12,.25+rng()*.25,rng()*Math.PI,.40);
 }
 ranges.stones.end=positions.length/9;ranges.portal={start:positions.length/9};
 // Short exterior recess, not traversable tomb interior. Existing terrain
 // remains underneath; the viewer approaches an explicitly closed simulation.
 const front=rz,y0=ground(0,front+.10),portalWidth=1.36,doorTop=y0+1.4;
 for(const side of [-1,1])stone(side*.89,front-.05,y0-.04,.47,1.43,.76,0,.49);
 stone(0,front-.05,doorTop,2.38,.50,1.0,0,.56);
 quad(pt(-portalWidth/2,front-.83,y0),pt(portalWidth/2,front-.83,y0),pt(portalWidth/2,front-.83,doorTop),pt(-portalWidth/2,front-.83,doorTop),[.055,.052,.044]);
 ranges.portal.end=positions.length/9;
 // Safety loop outside the conservative solid footprint. Stops are design
 // simulation points on exact metric heights, not real-world visitor paths.
 const headings=['Entrée basse','Parement sud-est','Vue orientale','Parement nord-est','Vue arrière','Parement nord-ouest','Vue occidentale','Retour sud-ouest'];
 const waypoints=headings.map((title,i)=>{const a=i*TAU/8,x=Math.sin(a)*rx*1.40,z=Math.cos(a)*rz*1.40,p=world(x,z),y=ground(x,z);if(!tile.contains(p.x,p.z,.65)||blocked(p.x,p.z,.65))throw Error('Repère extérieur non praticable');return Object.freeze({id:'table-stop-'+i,title,x:p.x,z:p.z,y});});
 for(let i=0;i<8;i++){const a=waypoints[i],b=waypoints[(i+1)%8],d=Math.hypot(a.x-b.x,a.z-b.z),steps=Math.ceil(d/.25);for(let k=0;k<=steps;k++){const f=k/steps,x=lerp(a.x,b.x,f),z=lerp(a.z,b.z,f);if(!tile.contains(x,z,.65)||blocked(x,z,.65))throw Error('Liaison extérieure non praticable');}}
 const target=world(0,0);target.y=intercept+1.6;
 const facts=[
  'Le cairn en gradins visible aujourd’hui résulte d’une restauration après fouilles. Cette entrée est une interprétation extérieure; aucun accès à la chambre dans cette simulation.',
  'Les fouilles ont montré une base ovale d’environ 30 × 25 m; le parement interne mesure 18 à 20 m de diamètre.',
  'Le cairn est composé de moellons locaux en granite gris assemblés sans mortier. La hauteur du Néolithique reste estimée, et le relief IGN est actuel.',
  'Une dalle d’orthogneiss réemployée couvre la chambre; un autre fragment est associé à Gavrinis. Leur décor exact n’est pas reproduit ici.'
 ];
 const guideSteps=[0,2,4,6].map((i,j)=>{const p=waypoints[i];return Object.freeze({id:p.id,title:p.title,fact:facts[j],source:j===0?TABLE_REFERENCE.restorationSource:j===3?'https://archeologie.culture.gouv.fr/megalithes/fr/un-recyclage-megalithique':TABLE_REFERENCE.extentSource,shot:'Interprétation extérieure · terrain IGN actuel',camera:[p.x,p.y+1.65,p.z],target:[target.x,target.y,target.z]});});
 const center=world(0,0);center.y=ground(0,0);
 const triangles=positions.length/9;if(triangles>(low?35000:65000))throw Error('Budget de géométrie dépassé');
 return Object.freeze({reference:TABLE_REFERENCE,center:Object.freeze(center),localLocator:Object.freeze(c),extent:{outerWidth:30,outerDepth:25,innerDiameter:19},measurement:{referenceGradeY:intercept,grade:[gradX,gradZ],sampledGroundPeak,sampledPeakAboveGrade:sampledPeak,interpretedPeakAboveGrade:peak,notMeasuredHeight:true,terrainDatum:tile.datum},blocked,waypoints:Object.freeze(waypoints),guideSteps:Object.freeze(guideSteps),start:waypoints[0],positions:new Float32Array(positions),colors:new Float32Array(colors),triangles,stones,low,ranges:Object.freeze(ranges)});
}
export function attachTableMonument(THREE,scene,model){
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(model.positions,3));geo.setAttribute('color',new THREE.BufferAttribute(model.colors,3));geo.computeVertexNormals();
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.93,metalness:0,side:THREE.DoubleSide});
 const mesh=new THREE.Mesh(geo,material);mesh.name='Table des Marchands · interprétation extérieure';scene.add(mesh);return mesh;
}
// Same accepted metric terrain step: collision is a purely simulation-only
// conservative footprint, never a statement about actual authorized access.
export function walkAroundTable(tile,model,player,input){
 const {forward=0,strafe=0,yaw=0,dt=0}=input||{};
 if(![player.x,player.z,player.y,forward,strafe,yaw,dt].every(finite)||dt<=0||dt>.05)return player;
 const l=Math.max(1,Math.hypot(forward,strafe)),speed=2.2*dt/l;
 const x=player.x+speed*(-Math.sin(yaw)*forward+Math.cos(yaw)*strafe),z=player.z+speed*(-Math.cos(yaw)*forward-Math.sin(yaw)*strafe);
 if(!tile.contains(x,z,.35)||model.blocked(x,z,.35))return player;const y=tile.groundAt(x,z);return y===null?player:Object.freeze({x,z,y});
}
