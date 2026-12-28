// Original procedural luxury design. Material descriptors are render-only.
import {addRetailShop} from './city-retail.mjs';
import {gardenSites,gardenShops} from './city-map.mjs';
import {foliageOffset} from './city-street-polish.mjs';
import {gardenTreeProfile,gardenTreePoint,gardenTreeShadow} from './city-garden-botany.mjs';
import {createFootfallAudio} from './city-footfall.mjs';
import {roomSoundscape} from './city-room-sound.mjs';
export const MATERIAL=Object.freeze({stone:1,marble:2,metal:3,glass:4,wood:5,light:6,fabric:7,water:8,sky:9,asphalt:14,paving:15,limestone:16,carPaint:17,plaster:18,skin:19,worsted:20,foliage:21,ashlar:22,architecturalGlass:23,celestialMoon:24});
const profiles={
 explore:{stone:[.78,.65,.53],trim:[.70,.57,.36],glass:[.19,.28,.37],floor:[.71,.69,.65],wall:[.43,.40,.36],style:'palazzo'},
 create:{stone:[.49,.38,.34],trim:[.62,.65,.68],glass:[.17,.29,.34],floor:[.47,.45,.42],wall:[.29,.31,.34],style:'atelier'},
 intelligence:{stone:[.32,.48,.56],trim:[.48,.61,.72],glass:[.11,.22,.35],floor:[.29,.33,.41],wall:[.22,.25,.32],style:'observatory'},
 finance:{stone:[.64,.52,.36],trim:[.72,.57,.32],glass:[.14,.23,.29],floor:[.52,.51,.49],wall:[.31,.30,.29],style:'grand-hall'},
 workspace:{stone:[.51,.64,.59],trim:[.49,.53,.45],glass:[.20,.31,.29],floor:[.59,.51,.41],wall:[.39,.38,.34],style:'civic'},
 community:{stone:[.66,.61,.52],trim:[.55,.47,.29],glass:[.22,.34,.29],floor:[.59,.47,.34],wall:[.43,.39,.33],style:'garden'}
};
export function luxuryProfile(group){return profiles[group]||profiles.workspace}
export function materialColor(rgb,kind='stone',{anchor=1.8,weight=1}={}){
 const c=rgb.slice(0,3).map(v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0)));
 const id=MATERIAL[kind]||0;
 const props={1:[.77,0],2:[.27,.05],3:[.30,.82],4:[.12,.12],5:[.62,0],6:[.55,0],7:[.89,0],8:[.19,.08],9:[1,0],14:[.53,0],15:[.72,0],16:[.76,0],17:[.38,.11],18:[.88,0],19:[.66,0],20:[.92,0],21:[1.8,1],22:[.83,0],23:[.18,.5],24:[1,0]}[id]||[.78,0];
 return Object.assign(c,{material:id===MATERIAL.foliage?[id,anchor,weight]:[id,...props]});
}
// Foliage material stores root height and bend weight instead of PBR y/z; the shader restores roughness and metalness.
export function foliageColor(rgb,anchor=1.8,weight=1){
 return materialColor(rgb,'foliage',{anchor,weight});
}
// The architectural glass channel stores pane roughness and a stable visual
// seed, not metallicity or actual building occupancy. Only the facade mesh uses it.
export function architecturalGlassColor(rgb,pane){
 const c=materialColor(rgb,'architecturalGlass');
 return Object.assign(c,{material:[MATERIAL.architecturalGlass,Math.max(.13,Math.min(.25,pane?.roughness??.18)),Math.max(0,Math.min(1,pane?.seed??.5))]});
}
export function scaleMaterial(rgb,k){const c=rgb.map(v=>Math.max(0,Math.min(1,v*k)));return rgb.material?Object.assign(c,{material:rgb.material}):c}
const tint=(c,k)=>c.map(v=>Math.max(0,Math.min(1,v*k)));
const M=materialColor;
export function luxuryFinish(group,base){
 const p=luxuryProfile(group);
 return {...base,floor:M(p.floor,['workspace','community'].includes(group)?'wood':'marble'),wall:M(p.wall,'stone'),trim:M(p.trim,'metal'),light:M(base.light,'light')};
}
// Ornamentation uses the existing collision envelope, leaving entrances, signs,
// price screens and mural panels in the central facade bay unobstructed.
export function addLuxuryFacade(m,b){
 const {x,z,w,depth:d,height:h,shape}=b,p=luxuryProfile(b.group),stone=M(p.stone,'stone'),metal=M(p.trim,'metal'),glass=M(p.glass,'glass'),lamp=M([.94,.83,.62],'light');
 const front=z+d/2-.14,edge=w*.455,top=Math.max(4,h*.72),variant=[...b.id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7)%3;
 const classical=['museum','bank','campus','archives','vault','villa','parliament','arena'].includes(shape);
 for(const side of [-1,1]){
  const X=x+side*edge;
  m.box(X,.31,front,.55,.32,.24,stone);
  m.box(X,.63,front,classical?.31:.18,top-.94,.18,classical?stone:metal);
  m.box(X,top-.31,front,.55,.31,.28,metal);
  m.box(X,3.55,front,.20,.11,.24,lamp);
  for(let y=4.2;y<top-.7;y+=classical?2.45:1.75){
   m.box(X-side*.38,y,front-.05,.30,.80,.08,glass);
   m.box(X-side*.38,y-.07,front,.42,.055,.12,metal);
  }
  // Side elevations have ordered facade bays, not generic floating signs.
  for(let i=0;i<3;i++){
   const Z=z-d*.28+i*d*.28;
   m.box(X,.32,Z,.15,Math.min(top-1,4.4+variant*.4),.18,metal);
   for(let y=2.1;y<top-.55;y+=2.6){
    m.box(X+side*.045,y,Z,.07,.87,.80,glass);
    m.box(X+side*.08,y-.07,Z,.10,.055,1.04,metal);
   }
  }
  // Side cornices remain at x/z within the building footprint.
  m.box(X,top+.02,z,.24,.14,d*.88,stone);
  m.box(X,top+.17,z,.18,.055,d*.86,lamp);
 }
 if(classical){
  for(const s of [-1,1])m.box(x+s*w*.365,top-.08,front,.88,.17,.24,metal);
 }else{
  for(const s of [-1,1])m.box(x+s*w*.365,top-.08,front,.16,.75,.16,lamp);
 }
}
export function addLuxuryInterior(m,room,b){
 const p=luxuryProfile(b.group),trim=M(p.trim,'metal'),stone=M(p.stone,'stone'),lamp=M([.92,.82,.65],'light'),back=-room.depth/2,edge=room.width/2;
 // Flush geometric floor inlays and a shallow rear-wall cornice preserve the cutaway camera.
 for(const side of [-1,1]){
  const x=side*(edge-.38);
  m.box(x,.018,0,.045,.009,room.depth-.85,trim);
  m.box(x+side*-.12,.018,0,.025,.009,room.depth-.85,trim);
  m.box(side*(edge-.48),.58,back+.20,.24,room.height-.91,.19,stone);
  m.box(side*(edge-.48),room.height-.39,back+.25,.40,.09,.28,lamp);
 }
 for(const z of [-room.depth/2+.46,room.depth/2-.46])m.box(0,.018,z,room.width-.80,.045,.009,trim);
 m.box(0,room.height-.15,back+.21,room.width-.4,.11,.18,stone);
 m.box(0,room.height-.30,back+.34,room.width-.65,.035,.075,lamp);
}
// Eight bounded analytic shadow casters, used only near the ground in high/auto
// detail. This is a soft projected capsule approximation, not a shadow map.
const gardenShadowTrees=gardenSites.flatMap(g=>[-1,1].flatMap(s=>[-3.6,3.6].map(dz=>({x:g.x+s*5.8,z:g.z+dz,...gardenTreeShadow(gardenTreeProfile(g,s,dz))}))));
export function shadowCasters(buildings,room,player,wind){
 const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
 const values=new Float32Array(32);
 if(!valid(player))return values;
 const list=room?room.objects.map(o=>({x:o.x,z:o.z,r:Math.max(o.w,o.d)*.46,h:o.h})):buildings.map(b=>({x:b.x,z:b.z,r:Math.min(b.w,b.depth)*.48,h:b.height}));
 if(!room)for(const tree of gardenShadowTrees)if(Math.hypot(tree.x-player.x,tree.z-player.z)<38){
  const [dx,dz]=foliageOffset(tree.x,3.1,tree.z,1.8,.85,wind);list.push({...tree,x:tree.x+dx,z:tree.z+dz});
 }
 list.push({x:player.x,z:player.z,r:.29,h:1.72});
 const candidates=list.filter(p=>valid(p)&&Number.isFinite(p.r)&&p.r>0&&Number.isFinite(p.h)&&p.h>0&&Math.hypot(p.x-player.x,p.z-player.z)<(room?30:70)).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z)).slice(0,8);
 candidates.forEach((p,i)=>values.set([p.x,p.z,p.r,Math.min(35,p.h)],i*4));return values
}

/** Non-playable gardens placed beyond the existing map, with no collision changes. */
export function urbanLandmarks(){return gardenSites}
export function addLuxuryLandscape(m,districts,bounds){
 const cx=(bounds.minX+bounds.maxX)/2,cz=(bounds.minZ+bounds.maxZ)/2;
 m.prism(cx,-3,cz,410,260,M([.25,.36,.53],'sky'),48);
 const stone=M([.56,.54,.49],'stone'),bronze=M([.55,.40,.22],'metal'),water=M([.13,.37,.45],'water'),green=[.18,.32,.22],light=M([.96,.79,.51],'light');
 for(const p of urbanLandmarks(districts,bounds)){
  const {x,z,w,depth}=p;
  // Raised by only 2 cm above the walkable road surface.
  m.box(x,-.14,z,w,.17,depth,stone);
  m.box(x,-.045,z+p.sign*8,3.1,.08,4.1,stone);
  for(const shop of gardenShops)if(shop.id===p.id)addRetailShop(m,shop,M);
  for(const s of [-1,1]){
   m.box(x+s*5.2,.03,z,4.4,.015,9.3,green);
   m.box(x+s*5.2,.046,z,4.3,.012,.07,bronze);
   for(const dz of [-3.6,3.6]){
    m.prism(x+s*5.8,.03,z+dz,.66,.39,stone,10);
    const form=gardenTreeProfile(p,s,dz);
    m.prism(x+s*5.8,.42,z+dz,.15,2.1,M(form.bark,'wood'),8);
    // Seven asymmetric tufts overlap into a layered crown. Each uses 24
    // triangles, below the 27 used by each previous capped prism.
    const tx=x+s*5.8,tz=z+dz,phase=tx*.19+tz*.17;
    for(let i=0;i<7;i++){
     const a=phase+i*2.399963,reach=i===6 ? .09:.69+.11*Math.sin(3*a);
     const px=tx+Math.cos(a)*reach,pz=tz+Math.sin(a)*reach;
     // Preserve the existing pedestrian clearance and crown height envelope.
     const py=i===6 ? 3.35:2.58+i*.145+.09*Math.sin(a);
     const r=i===6 ? .78:.66+.07*Math.cos(a*4),h=.57+.07*Math.sin(2*a);
     const bottom=[px,py-h,pz],top=[px+.12*Math.cos(a),py+h,pz+.12*Math.sin(a)];
     const ring=level=>Array.from({length:6},(_,k)=>{
      const theta=a+k*Math.PI/3+level*.19;
      const radius=r*(.91+.13*Math.cos(theta*3+phase+level));
      return [px+Math.cos(theta)*radius,py+h*(level*.37+.13*Math.sin(theta*2)),pz+Math.sin(theta)*radius];
     });
     const low=ring(-1),high=ring(1);
     const leaf=foliageColor(form.leaf.map((v,k)=>v+i*[.012,.018,.008][k]),1.8,.85);
     const face=(a,b,c,color)=>m.tri(...[a,b,c].map(q=>gardenTreePoint(q,tx,tz,form)),color);
     for(let k=0;k<6;k++){
      const n=(k+1)%6,light=.94+.12*Math.cos(a+k*Math.PI/3);
      face(bottom,low[k],low[n],scaleMaterial(leaf,light*.68));
      face(low[k],high[k],low[n],scaleMaterial(leaf,light*.87));
      face(low[n],high[k],high[n],scaleMaterial(leaf,light));
      face(high[k],top,high[n],scaleMaterial(leaf,light*1.17));
     }
    }
    m.box(x+s*7.2,-.03,z+dz,.11,2.6,.11,bronze);
    m.box(x+s*7.2,2.57,z+dz,.31,.16,.31,light);
   }
  }
  m.prism(x,.03,z,2.4,.21,stone,28);
  if(p.fountain){
   m.prism(x,.245,z,2.15,.027,water,28);
   m.prism(x,.27,z,.51,.63,bronze,14,.30);
   m.prism(x,.90,z,.78,.13,stone,18);
   m.prism(x,1.03,z,.65,.025,water,18);
  }else{
   m.prism(x,.24,z,.77,.62,stone,8);
   for(const s of [-1,1]){
    m.prism(x+s*.36,.86,z,.45,2.6,bronze,5,.08);
    m.prism(x+s*.26,1.12,z,.24,2.45,stone,4,.02);
   }
  }
 }
}
export function addFountainEffects(m,landmarks,player,seconds,reduced=false,performance=false){
 if(performance)return;
 const t=reduced?0:seconds,water=M([.52,.83,.88],'water');
 for(const p of landmarks)if(p.fountain&&Math.hypot(p.x-player.x,p.z-player.z)<42){
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,f=((t*.68+i/8)%1+1)%1,r=.24+f*1.35;
   m.prism(p.x+Math.cos(a)*r,1.04+Math.sin(f*Math.PI)*1.12,p.z+Math.sin(a)*r,.042,.14,water,5,.021);
  }
  m.prism(p.x,1.05,p.z,.045,1.48+.12*Math.sin(t*2),water,8,.025);
 }
}

/** Optional original synthesized ambient audio. No external files or microphone.
 * AudioContext is created only after the visitor explicitly enables sound. */
export function createLuxuryAmbience(Context){
 let nodes=null,pendingContext=null;
 const set=(param,value,time)=>param.setTargetAtTime(value,time,.18);
 const position=(node,x,y,z)=>{if(node.positionX){node.positionX.value=x;node.positionY.value=y;node.positionZ.value=z}else node.setPosition?.(x,y,z)};
 const orient=(node,yaw)=>{
  if(!Number.isFinite(yaw))return;
  const x=-Math.sin(yaw),z=-Math.cos(yaw);
  if(node.forwardX){node.forwardX.value=x;node.forwardY.value=0;node.forwardZ.value=z;node.upX.value=0;node.upY.value=1;node.upZ.value=0}
  else node.setOrientation?.(x,0,z,0,1,0);
 };
 async function stop(){const old=nodes,opening=pendingContext;nodes=null;pendingContext=null;if(old){try{old.source.stop();await old.ctx.close()}catch{}}if(opening&&opening!==old?.ctx){try{if(opening.state!=='closed')await opening.close()}catch{}}return false}
 return {
  async toggle(){
   if(nodes||pendingContext)return stop();
   if(typeof Context!=='function')return false;
   let ctx;
   try{
    ctx=new Context();pendingContext=ctx;const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buffer.getChannelData(0);
    let seed=12719,low=0;for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;low=.73*low+.27*(seed/4294967296*2-1);data[i]=low*.65}
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),master=ctx.createGain(),water=ctx.createBiquadFilter(),waterGain=ctx.createGain(),panner=ctx.createPanner();
    source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=180;water.type='bandpass';water.frequency.value=1150;water.Q.value=.75;
    master.gain.value=0;waterGain.gain.value=0;panner.panningModel='equalpower';panner.distanceModel='inverse';panner.refDistance=5;panner.maxDistance=50;panner.rolloffFactor=1.5;
    source.connect(filter);filter.connect(master);source.connect(water);water.connect(waterGain);waterGain.connect(panner);panner.connect(master);master.connect(ctx.destination);
    source.start();await ctx.resume();if(ctx.state!=='running'||pendingContext!==ctx)throw Error('audio not running');
    pendingContext=null;nodes={ctx,source,filter,master,water,waterGain,panner,footfalls:createFootfallAudio(ctx,master)};return true;
   }catch{if(pendingContext===ctx)pendingContext=null;try{if(ctx&&ctx.state!=='closed')await ctx.close()}catch{}return false}
  },
  update({player,inside,room,paused,landmarks=[],hour=12,yaw=0}){
   if(!nodes)return;const {ctx,filter,master,water,waterGain,panner}=nodes,t=ctx.currentTime;
   const silent=paused||!player||![player.x,player.z].every(Number.isFinite);
   set(master.gain,silent?0:inside?.055:.085,t);
   set(filter.frequency,inside?105:hour<6||hour>=18?155:235,t);
   if(silent){set(waterGain.gain,0,t);return}
   orient(ctx.listener,yaw);
   if(inside){
    const sound=roomSoundscape(room,player,hour);
    if(!sound){set(waterGain.gain,0,t);return}
    position(ctx.listener,player.x,1.6,player.z);position(panner,sound.x,sound.y,sound.z);
    panner.refDistance=sound.refDistance;
    set(filter.frequency,sound.floor,t);set(water.frequency,sound.frequency,t);set(water.Q,sound.Q,t);
    set(waterGain.gain,sound.gain,t);return;
   }
   panner.refDistance=5;set(water.frequency,1150,t);set(water.Q,.75,t);
   const nearest=landmarks.filter(p=>p.fountain).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z))[0];
   if(nearest){position(ctx.listener,player.x,1.6,player.z);position(panner,nearest.x,1.1,nearest.z);set(waterGain.gain,Math.hypot(nearest.x-player.x,nearest.z-player.z)<45?.32:0,t)}
   else set(waterGain.gain,0,t);
  },
  // Short original synthesized thud; only the already enabled audio context
  // is used. No media file, new context, autoplay, or repeating source.
  impact(loss){
   if(!nodes||nodes.ctx.state!=='running'||!Number.isFinite(loss)||loss<=0)return;
   try{
    const {ctx,master}=nodes,t=ctx.currentTime,strength=Math.min(1,loss/32);
    const osc=ctx.createOscillator(),gain=ctx.createGain(),duration=.09+.10*strength;
    osc.type='triangle';osc.frequency.setValueAtTime(115-35*strength,t);
    osc.frequency.exponentialRampToValueAtTime(36,t+duration);
    gain.gain.setValueAtTime(.025+.14*strength,t);
    gain.gain.exponentialRampToValueAtTime(.001,t+duration);
    osc.connect(gain);gain.connect(master);
    osc.onended=()=>{osc.disconnect();gain.disconnect()};
    osc.start(t);osc.stop(t+duration);
   }catch{/* Audio unavailable: the simulation is unaffected. */}
  },
  footstep(contact,inside=false){return nodes?.footfalls.play(contact,inside)??false},
  silence(){if(nodes)set(nodes.master.gain,0,nodes.ctx.currentTime)},
  stop
 };
}
