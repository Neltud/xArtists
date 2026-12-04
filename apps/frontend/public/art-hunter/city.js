'use strict';
// Each cell is one city block. Open intersecting streets also serve as collision geometry.
const districtGrid=[
  '1111111111111','1000000000001','1022202333201','1022202333201',
  '1000000000001','1044402555201','1044402555201','1000000000001',
  '1033302222201','1033302222201','1000000000001','1111111111111'
];
const venues=[...spaces.map(s=>s.name),"Belvédère orbital","Place de la DAO"];
const gates=[{x:1.55,y:4.5},{x:5.5,y:1.6},{x:11.35,y:7.5},{x:5.5,y:10.4},{x:1.55,y:7.5}];
const cityCanvas=byId('street'),cityCtx=cityCanvas.getContext('2d',{alpha:false});
const motion=new Set(),textures=new Map();
let px,py,angle,driving=false,frame=0,lastTime=0,clock=0,near=-1,rooftop=false;
function facade(index){
  if(textures.has(index))return textures.get(index);
  const texture=document.createElement('canvas');texture.width=192;texture.height=384;
  const c=texture.getContext('2d');c.fillStyle=['','#574c4a','#635646','#384951','#565053','#304753'][index];c.fillRect(0,0,192,384);
  for(let y=5;y<318;y+=21){
    c.fillStyle='#192329';c.fillRect(0,y+15,192,3);
    for(let x=3;x<192;x+=15){
      const lit=((x*7+y*13+index)%17)<7;
      c.fillStyle=lit?['#d7ad75','#dfc59c','#9bb9ad'][(x+y)%3]:'#26373e';
      c.fillRect(x,y,10,12);c.fillStyle='#4b4d48';c.fillRect(x+4,y,1,13);
    }
  }
  c.fillStyle='#141e23';c.fillRect(0,318,192,66);c.fillStyle='#dfbe80';c.font='bold 14px sans-serif';c.textAlign='center';
  c.fillText(['','SEINE • 2056','xArtists DAILY','LIBRAIRIE','GALERIE','CREATOR STUDIO'][index],96,335);
  for(let x=6;x<192;x+=29){c.fillStyle=x%2?'#b59868':'#758887';c.fillRect(x,344,23,30);}
  textures.set(index,texture);return texture;
}
function cell(x,y){return Number(districtGrid[Math.floor(y)]?.[Math.floor(x)]??1);}
function passable(x,y){return [-.14,.14].every(dx=>[-.14,.14].every(dy=>!cell(x+dx,y+dy)));}
function moveCity(dt){
  angle+=((motion.has('right')?1:0)-(motion.has('left')?1:0))*dt*1.65;
  if(rooftop)return;
  const speed=((motion.has('up')?1:0)-(motion.has('down')?1:0))*dt*(driving?2.45:1.05);
  const x=px+Math.cos(angle)*speed,y=py+Math.sin(angle)*speed;
  if(passable(x,py))px=x;if(passable(px,y))py=y;
}
function paint(){
  const w=cityCanvas.width,h=cityCanvas.height,mid=h*.49;
  const light=(1+Math.cos(clock*.018))/2;
  const sky=cityCtx.createLinearGradient(0,0,0,mid);sky.addColorStop(0,'rgb('+Math.round(11+35*light)+',36,63)');sky.addColorStop(1,'rgb('+Math.round(63+148*light)+','+Math.round(83+60*light)+',123)');
  cityCtx.fillStyle=sky;cityCtx.fillRect(0,0,w,mid+1);
  for(let i=0;i<60;i++){
    const sx=((i*.618-angle/6.283)%1+1)%1*w,sy=((i*43)%97)/97*mid*.8;
    cityCtx.fillStyle='rgba(233,245,255,'+(.08+.7*(1-light))+')';cityCtx.fillRect(sx,sy,1.3,1.3);
  }
  const moonX=((.5-angle/(2*Math.PI))%1+1)%1*w;
  cityCtx.fillStyle='#ffddb4';cityCtx.beginPath();cityCtx.arc(moonX,h*.19,h*.032,0,Math.PI*2);cityCtx.fill();
  for(let i=0;i<36;i++){const x=((i/36-angle/6.283)%1+1)%1*w;const tower=h*(.035+.13*(1+Math.sin(i*31.7))/2);cityCtx.fillStyle='#3e4d59';cityCtx.fillRect(x,mid-tower,w/42,tower);}
  const road=cityCtx.createLinearGradient(0,mid,0,h);road.addColorStop(0,'#616668');road.addColorStop(.4,'#41494b');road.addColorStop(1,'#192a32');cityCtx.fillStyle=road;cityCtx.fillRect(0,mid,w,h-mid);
  const vx=Math.cos(angle),vy=Math.sin(angle),focal=w*.72;
  for(let col=0;col<w;col+=2){
    const lateral=(col-w/2)/focal,dx=vx-vy*lateral,dy=vy+vx*lateral;
    let mx=Math.floor(px),my=Math.floor(py),side=0,id=0,depth=.01;
    const sx=dx<0?-1:1,sy=dy<0?-1:1,tx=1/Math.max(1e-8,Math.abs(dx)),ty=1/Math.max(1e-8,Math.abs(dy));
    let bx=(dx<0?px-mx:mx+1-px)*tx,by=(dy<0?py-my:my+1-py)*ty;
    for(let n=0;n<40&&!id;n++){
      if(bx<by){depth=bx;bx+=tx;mx+=sx;side=0;}else{depth=by;by+=ty;my+=sy;side=1;}
      id=cell(mx,my);
    }
    const wallKey=mx+','+my+','+(side?(sy>0?'N':'S'):(sx>0?'W':'E'));
    if(col===Math.floor(w/4)*2) aimedWall=depth<=1.65&&!driving&&!rooftop?wallKey:null;
    const texture=paintedWalls.get(wallKey)||facade(id||1);
    const hit=side?px+dx*depth:py+dy*depth;
    const sample=Math.min(191,Math.floor((hit-Math.floor(hit))*192));
    const scale=focal/Math.max(.05,depth),bottom=mid+(rooftop?1.45:.20)*scale;
    const height=scale*(.48+id*.135);
    cityCtx.drawImage(texture,sample,0,1,384,col,bottom-height,2,height);
    cityCtx.fillStyle='rgba(15,28,40,'+Math.min(.6,(side?.13:.03)+depth*.025)+')';cityCtx.fillRect(col,bottom-height,2,height);
    const refl=Math.min(h-bottom,height*.22);
    if(refl>0){cityCtx.globalAlpha=.16;cityCtx.drawImage(texture,sample,329,1,45,col,bottom,2,refl);cityCtx.globalAlpha=1;}
  }
  if(rooftop){cityCtx.fillStyle='#15333a';cityCtx.fillRect(0,h*.84,w,h*.016);cityCtx.fillStyle='#526669';for(let i=0;i<6;i++)cityCtx.fillRect(w*i/5,h*.84,4,h*.16);}
  if(driving&&!rooftop){
    const hood=cityCtx.createLinearGradient(0,h*.79,0,h);hood.addColorStop(0,'#9bafac');hood.addColorStop(.3,'#334850');hood.addColorStop(1,'#101c24');cityCtx.fillStyle=hood;
    cityCtx.beginPath();cityCtx.moveTo(w*.13,h);cityCtx.lineTo(w*.30,h*.85);cityCtx.quadraticCurveTo(w*.5,h*.80,w*.70,h*.85);cityCtx.lineTo(w*.87,h);cityCtx.fill();
  }
  // Heading-up indicator and north-up street map use the same coordinates as collisions.
  const unit=Math.max(3,Math.min(w,h)*.009),ox=w-14-districtGrid[0].length*unit,oy=h-14-districtGrid.length*unit;
  districtGrid.forEach((row,y)=>[...row].forEach((value,x)=>{cityCtx.fillStyle=value==='0'?'#9ca8a3':'#16242b';cityCtx.fillRect(ox+x*unit,oy+y*unit,unit+.2,unit+.2);}));
  gates.forEach((g,i)=>{cityCtx.fillStyle='#e2f879';cityCtx.fillRect(ox+g.x*unit-2,oy+g.y*unit-2,4,4);});
  cityCtx.strokeStyle='#ff775a';cityCtx.lineWidth=3;cityCtx.beginPath();cityCtx.moveTo(ox+px*unit,oy+py*unit);cityCtx.lineTo(ox+(px+vx*.8)*unit,oy+(py+vy*.8)*unit);cityCtx.stroke();
}
function tick(time){
  const dt=Math.min(.05,(time-lastTime)/1000);lastTime=time;clock+=dt;moveCity(dt);paint();
  byId("spray").title=aimedWall?"Dessiner sur la façade en face":"À pied, approchez-vous d’une façade et regardez-la";
  near=gates.findIndex(g=>Math.hypot(g.x-px,g.y-py)<.85);
  byId('roadName').textContent=rooftop?'Belvédère orbital':near<0?'Rues de Seine':venues[near];
  byId('skyTime').textContent=(driving?'Véhicule':'À pied')+' · '+((1+Math.cos(clock*.018))/2>.5?'crépuscule':'nuit');
  byId('enterPlace').hidden=near<0;if(near>=0)byId('enterPlace').textContent=rooftop?'Redescendre':'Entrer · '+venues[near];
  frame=requestAnimationFrame(tick);
}
function sizeCity(){
  const box=byId('drive').getBoundingClientRect();const scale=Math.min(1,900/box.width);
  cityCanvas.width=Math.max(1,Math.round(box.width*scale));cityCanvas.height=Math.max(1,Math.round(box.height*scale));
}
byId('city').onclick=()=>{
  px=gates[area].x;py=gates[area].y;angle=area===2?Math.PI:0;
  byId('drive').hidden=false;sizeCity();byId('vehicle').focus();lastTime=performance.now();frame=requestAnimationFrame(tick);
};
function exitCity(){rooftop=false;byId('vehicle').hidden=false;cancelAnimationFrame(frame);motion.clear();byId('drive').hidden=true;byId('city').focus();}
byId('leave').onclick=exitCity;
byId('enterPlace').onclick=()=>{if(near<0)return;
  if(near===3){rooftop=!rooftop;byId('vehicle').hidden=rooftop;return;}
  if(near===4){motion.clear();card('PLACE PUBLIQUE','Place de la DAO','Le bâtiment du conseil donne accès à la gouvernance xArtists.',[['Ouvrir la gouvernance ↗','https://xartists.art/finance/governance']]);return;}
  exitCity();travel(near);};
byId('vehicle').onclick=()=>{driving=!driving;byId('vehicle').textContent=driving?'Descendre':'Prendre le véhicule';};
const directionKeys={ArrowUp:'up',w:'up',z:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',q:'left',ArrowRight:'right',d:'right'};
for(const event of ['keydown','keyup'])window.addEventListener(event,e=>{
  if(byId('drive').hidden||panel.open||byId("tagEditor").open)return;
  if(e.key==='Escape'){exitCity();return;}
  const dir=directionKeys[e.key];if(!dir)return;e.preventDefault();e.stopImmediatePropagation();
  if(event==='keydown')motion.add(dir);else motion.delete(dir);
},true);
for(const control of document.querySelectorAll('[data-move]')){
  control.onpointerdown=e=>{control.setPointerCapture(e.pointerId);motion.add(control.dataset.move);};
  control.onlostpointercapture=()=>motion.delete(control.dataset.move);
}
window.addEventListener('blur',()=>motion.clear());
window.addEventListener('resize',()=>{if(!byId('drive').hidden)sizeCity();});
loadWalls();
