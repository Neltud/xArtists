import {buildings,districts,bounds,blocked,move,nearest,districtAt} from './city-map.mjs';
const $=id=>document.getElementById(id);
const canvas=$('world'),overlay=$('labels'),map=$('map'),mc=map.getContext('2d'),lc=overlay.getContext('2d');
const player={x:0,z:0},car={x:5,z:0};let driving=false,yaw=.65,overview=false,target=null,opened=null,last=0,drag=null,gl=null,program=null,world=null,actor=null;
const keys=new Set(),touch=new Map();
const dir={arrowup:[0,-1],z:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],q:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};
const mul=(c,k)=>c.map(x=>Math.max(0,Math.min(1,x*k)));
function mesh(){const p=[],c=[];return {p,c,tri(a,b,d,color){p.push(...a,...b,...d);c.push(...color,...color,...color)},quad(a,b,d,e,color){this.tri(a,b,d,color);this.tri(a,d,e,color)},
 box(x,y,z,w,h,d,color){const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],top=v=>[v[0],v[1]+h,v[2]];this.quad(a,b,top(b),top(a),mul(color,.63));this.quad(b,c,top(c),top(b),mul(color,.79));this.quad(c,e,top(e),top(c),mul(color,.94));this.quad(e,a,top(a),top(e),mul(color,.7));this.quad(top(a),top(b),top(c),top(e),color)},
 prism(x,y,z,r,h,color,n=12,topR=r){for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,P=(a,r,y)=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r];this.quad(P(a,r,y),P(b,r,y),P(b,topR,y+h),P(a,topR,y+h),mul(color,.64+.34*(1+Math.cos(a))/2));this.tri([x,y+h,z],P(a,topR,y+h),P(b,topR,y+h),color)}}
 }}
function scenery(){const m=mesh(),dark=[.13,.14,.21],road=[.19,.2,.29],pave=[.28,.27,.36],white=[.92,.88,.99];
 m.box(0,-.3,0,284,.25,104,dark);
 for(const d of districts){m.box(d.x,-.045,0,54,.08,103,pave);for(const z of [-51,-27,-3,21,45]){m.box(d.x,.035,z,54,.025,5.4,road);for(let x=d.x-24;x<d.x+25;x+=6)m.box(x,.065,z,2,.014,.12,mul(white,.65))}
 for(const x of [d.x-24,d.x-8,d.x+8,d.x+24])m.box(x,.03,0,3.8,.025,102,road)}
 for(const x of [-140,-84,-28,28,84,140])m.box(x,.06,0,3.5,.025,104,road);
 m.box(0,.1,0,282,.035,3.8,road);
 for(const b of buildings){const {x,z,w,depth:d,height:h,color:c,shape}=b;const base=mul(c,.56),glass=[.16,.22,.35],light=mul(c,1.35);
  m.box(x,.11,z,w+1,.18,d+1,base);
  if(['parliament','arena','globe','observatory','fountain'].includes(shape)){
   m.prism(x,.3,z,4.7,h*.6,c,shape==='parliament'?16:12);
   m.prism(x,h*.6+.3,z,4.4,h*.3,light,12,shape==='arena'?3.8:1.9);
   if(shape==='parliament'){for(let i=0;i<8;i++){const a=i*Math.PI/4;m.prism(x+4*Math.cos(a),.3,z+4*Math.sin(a),.28,h*.57,white,6)}}
   if(shape==='observatory'||shape==='globe')m.prism(x,h*.9+.3,z,1.9,h*.16,glass,10,.5);
  }else if(['spire','tower','network','exchange','command'].includes(shape)){
   m.box(x,.3,z,w*.77,h*.8,d*.77,c);
   m.box(x,h*.8+.3,z,w*.48,h*.15,d*.48,glass);
   m.prism(x,h*.95+.3,z,1.15,h*.13,light,4,.1);
   if(shape==='network')for(const s of [-1,1])m.box(x+s*3.4,2,z,1.15,h*.55,2.4,light);
   if(shape==='command')m.box(x,h*.43,z,w*.92,.8,d*.85,light);
  }else if(shape==='twin'){
   for(const s of [-1,1])m.box(x+s*2.35,.3,z,w*.4,h*(s===1?.96:.74),d*.76,c);
   m.box(x,h*.57,z,5,1.2,2.6,light);
  }else if(shape==='portal'){
   for(const s of [-1,1])m.box(x+s*3.5,.3,z,2,h,d*.72,c);
   m.box(x,h-2,z,w,2,d*.72,light);
   m.box(x,.3,z-2.8,3.8,h-2,1.4,glass);
  }else{
   m.box(x,.3,z,w*.94,h*.76,d*.93,c);
   if(['museum','campus','bank','archives','vault'].includes(shape)){
    m.box(x,h*.76+.3,z,w,h*.12,d,light);
    for(const s of [-1,1])m.box(x+s*w*.32,.3,z+d*.44,.65,h*.76,.65,white);
    if(shape==='bank'||shape==='museum')m.prism(x,h*.88+.3,z,3.8,h*.16,light,4,0);
   }else if(['factory','atelier','lab'].includes(shape)){
    for(let i=0;i<3;i++)m.box(x-3+i*3,h*.76+.3,z,2.35,h*(.12+i*.045),d*.67,mul(c,.7+i*.15));
    if(shape==='factory')m.prism(x+3.8,h*.76,z-2.8,.5,h*.45,light,8);
   }else if(['market','billboard','press'].includes(shape)){
    m.box(x,h*.76+.3,z,w*.96,.7,d,light);
    m.box(x,h*.55,z+d*.49,w*.72,1.45,.16,glass);
    if(shape==='billboard')m.box(x,h*.84,z,w*.72,2.5,.4,light);
   }else{m.prism(x,h*.76+.3,z,4,h*.22,light,4,0)}
  }
  for(let i=0;i<Math.floor(h*.55/2);i++){const y=2+i*2;if(['parliament','arena','globe','observatory','fountain','portal','twin'].includes(shape))continue;for(let j=-1;j<=1;j++)m.box(x+j*w*.24,y,z+d*(h>16?.385:.47),w*.14,.55,.08,glass)}
  m.box(x,.3,z+d*.48,1.9,2.65,.18,glass);
  m.box(b.door.x,.17,b.door.z,2.1,.07,1.9,light);
  m.box(b.door.x-1.6,.2,b.door.z,.12,2.3,.12,light);
 }
 return m;
}
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function camera(eye,t){const z=norm(eye.map((x,i)=>x-t[i])),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
function perspective(aspect){const f=1/Math.tan(Math.PI/6),n=.1,far=850;return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0])}
const vec=(m,v)=>[0,1,2,3].map(i=>m[i]*v[0]+m[4+i]*v[1]+m[8+i]*v[2]+m[12+i]*v[3]);
function shader(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o}
function upload(m,usage){const b={p:gl.createBuffer(),c:gl.createBuffer(),count:0};return update(b,m,usage)}
function update(b,m,usage){gl.bindBuffer(gl.ARRAY_BUFFER,b.p);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.p),usage);gl.bindBuffer(gl.ARRAY_BUFFER,b.c);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.c),usage);b.count=m.p.length/3;return b}
function init(){gl=canvas.getContext('webgl',{antialias:true});if(!gl)throw Error('WebGL indisponible');program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec3 c;uniform mat4 v;uniform mat4 proj;varying vec3 color;varying float fog;void main(){vec4 q=v*vec4(p,1.);gl_Position=proj*q;color=c;fog=clamp((-q.z-50.)/180.,0.,.75);}'));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 color;varying float fog;void main(){gl_FragColor=vec4(mix(color,vec3(.11,.08,.19),fog),1.);}'));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Programme WebGL invalide');gl.useProgram(program);gl.enable(gl.DEPTH_TEST);world=upload(scenery(),gl.STATIC_DRAW);actor=upload(mesh(),gl.DYNAMIC_DRAW)}
function drawMesh(b){for(const [key,name] of [['p','p'],['c','c']]){gl.bindBuffer(gl.ARRAY_BUFFER,b[key]);const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0)}gl.drawArrays(gl.TRIANGLES,0,b.count)}
function actorMesh(){const m=mesh();if(!driving){m.box(player.x,.2,player.z,.75,1.15,.62,[.82,.64,.98]);m.prism(player.x,1.36,player.z,.39,.45,[.98,.8,.67],8);m.box(player.x,.13,player.z,.9,.13,.8,[.34,.2,.5])}m.box(car.x,.18,car.z,2.4,.65,3.6,[.65,.3,.96]);m.box(car.x,.83,car.z,1.7,.58,1.65,[.19,.23,.37]);for(const x of [-.85,.85])for(const z of [-1.17,1.17])m.box(car.x+x,.12,car.z+z,.48,.4,.7,[.1,.09,.13]);if(target)m.prism(target.door.x,.25,target.door.z,.55,2.8,[.86,1,.48],5,.05);return m}
function render(){if(!gl||!program)return;const w=canvas.width,h=canvas.height;gl.viewport(0,0,w,h);gl.clearColor(.11,.08,.19,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const distance=overview?255:24;const center=overview?[0,0,0]:[player.x,2,player.z];const eye=[center[0]+Math.sin(yaw)*distance,center[1]+distance*(overview?.88:.51),center[2]+Math.cos(yaw)*distance];const v=camera(eye,center),p=perspective(w/h);gl.uniformMatrix4fv(gl.getUniformLocation(program,'v'),false,v);gl.uniformMatrix4fv(gl.getUniformLocation(program,'proj'),false,p);drawMesh(world);update(actor,actorMesh(),gl.DYNAMIC_DRAW);drawMesh(actor);lc.clearRect(0,0,w,h);
 if(!overview){const sorted=buildings.filter(b=>Math.hypot(b.x-player.x,b.z-player.z)<38).sort((a,b)=>Math.hypot(b.x-player.x,b.z-player.z)-Math.hypot(a.x-player.x,a.z-player.z));for(const b of sorted){const q=vec(p,vec(v,[b.x,b.height+2,b.z,1]));if(q[3]<=0)continue;const x=(q[0]/q[3]*.5+.5)*w,y=(.5-q[1]/q[3]*.5)*h;if(x<20||x>w-20||y<20||y>h-20)continue;lc.font='600 13px system-ui';const text=b.name,tw=lc.measureText(text).width;lc.fillStyle='rgba(12,9,23,.88)';lc.fillRect(x-tw/2-6,y-13,tw+12,21);lc.fillStyle=b===target?'#e1ff9d':'#fff';lc.textAlign='center';lc.fillText(text,x,y+2)}}
}
const mx=x=>(x-bounds.minX)/(bounds.maxX-bounds.minX)*map.width,mz=z=>(z-bounds.minZ)/(bounds.maxZ-bounds.minZ)*map.height;
function minimap(){mc.fillStyle='#181424';mc.fillRect(0,0,map.width,map.height);for(const d of districts){mc.fillStyle='rgba(255,255,255,.035)';mc.fillRect(mx(d.x-26),0,mx(d.x+26)-mx(d.x-26),map.height)}for(const b of buildings){mc.fillStyle='rgb('+b.color.map(v=>Math.round(v*255)).join(',')+')';mc.fillRect(mx(b.x-b.w/2),mz(b.z-b.depth/2),b.w/284*map.width,b.depth/104*map.height)}if(target){mc.strokeStyle='#e1ff9d';mc.lineWidth=2;mc.beginPath();mc.moveTo(mx(player.x),mz(player.z));mc.lineTo(mx(target.door.x),mz(target.door.z));mc.stroke()}mc.fillStyle='#fff';mc.beginPath();mc.arc(mx(player.x),mz(player.z),4,0,Math.PI*2);mc.fill()}
function clear(){keys.clear();touch.clear()}
function updateHud(){const n=nearest(player),d=districtAt(player.x);$('district').textContent=d.name;$('mode').textContent=driving?'Véhicule':'À pied';$('near').textContent=n?'E · Entrer : '+n.building.name:'Approche une entrée lumineuse';$('enter').disabled=!n;$('waypoint').textContent=target?target.name+' · '+Math.round(Math.hypot(player.x-target.door.x,player.z-target.door.z))+' m':'Aucune destination';}
function open(b){opened=b;clear();$('buildingName').textContent=b.name;$('buildingArea').textContent=districts.find(d=>d.id===b.group).name;$('moduleLink').href=b.path+'/';$('portal').showModal()}
function enter(){const n=nearest(player);if(n)open(n.building)}
function vehicle(){if(driving){const p=[{x:car.x+2.6,z:car.z},{x:car.x-2.6,z:car.z},{x:car.x,z:car.z+2.6},{x:car.x,z:car.z-2.6}].find(p=>!blocked(p.x,p.z));if(!p)return;Object.assign(player,p);driving=false}else if(Math.hypot(player.x-car.x,player.z-car.z)<5.5&&!blocked(car.x,car.z,1.9)){Object.assign(player,car);driving=true}updateHud()}
function frame(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;if(!opened){let x=0,z=0;for(const k of new Set([...keys,...touch.values()])){const d=dir[k];if(d){x+=d[0];z+=d[1]}}if(x||z){const l=Math.hypot(x,z),speed=driving?20:keys.has('shift')?11:6.5;const dx=(x*Math.cos(yaw)+z*Math.sin(yaw))/l*speed*dt,dz=(-x*Math.sin(yaw)+z*Math.cos(yaw))/l*speed*dt;Object.assign(player,move(player,dx,dz,driving?1.9:.65));if(driving)Object.assign(car,player)}}render();minimap();updateHud();requestAnimationFrame(frame)}
window.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey||opened||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(dir[k]||k==='shift'){e.preventDefault();keys.add(k)}else if(k==='e'&&!e.repeat){e.preventDefault();enter()}else if(k==='f'&&!e.repeat){e.preventDefault();vehicle()}});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{clear();last=0});
for(const b of document.querySelectorAll('[data-dir]')){b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch.set(e.pointerId,b.dataset.dir)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>touch.delete(e.pointerId))}
canvas.addEventListener('pointerdown',e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(drag!==null){yaw-=(e.clientX-drag)*.008;drag=e.clientX}});for(const n of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,()=>{drag=null});
$('enter').onclick=enter;$('vehicle').onclick=vehicle;$('rotateLeft').onclick=()=>yaw-=.35;$('rotateRight').onclick=()=>yaw+=.35;$('overview').onclick=()=>{overview=!overview;$('overview').setAttribute('aria-pressed',String(overview))};$('reset').onclick=()=>{Object.assign(player,{x:0,z:0});Object.assign(car,{x:5,z:0});driving=false;target=null;yaw=.65;overview=false;$('overview').setAttribute('aria-pressed','false');clear()};
$('closePortal').onclick=()=>$('portal').close();$('portal').addEventListener('close',()=>{opened=null;clear()});
function directory(){const group=$('filter').value,q=$('search').value.toLowerCase().trim(),list=$('directory');list.replaceChildren();for(const b of buildings.filter(b=>(group==='all'||group===b.group)&&(!q||[b.name,b.id,b.path].some(s=>s.toLowerCase().includes(q))))){const el=document.createElement('li'),button=document.createElement('button'),link=document.createElement('a');button.type='button';button.textContent=b.name;button.onclick=()=>{target=b;$('waypoint').textContent=b.name};link.textContent='Ouvrir';link.href=b.path+'/';link.setAttribute('aria-label','Ouvrir '+b.name);el.append(button,link);list.append(el)}$('count').textContent=list.children.length+' bâtiments affichés / '+buildings.length}
$('search').addEventListener('input',directory);$('filter').addEventListener('change',directory);directory();
try{init();$('renderStatus').textContent='Ville 3D locale · aucune transaction'}catch(e){gl=null;program=null;$('renderStatus').textContent='WebGL indisponible : la carte et les accès directs restent utilisables.'}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;program=null;$('renderStatus').textContent='Rendu interrompu : carte et accès directs disponibles.'});canvas.addEventListener('webglcontextrestored',()=>{try{init();$('renderStatus').textContent='Rendu rétabli'}catch{gl=null;program=null}});
updateHud();requestAnimationFrame(frame);
