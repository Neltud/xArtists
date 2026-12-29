import {household,finishes,studios,hubs,departure} from './city-households.mjs';

function add(el,tag,text=''){
 const child=document.createElement(tag);child.textContent=text;el.append(child);return child;
}
function control(el,label,act){
 const button=add(el,'button',label);
 button.type='button';button.onclick=act;button.style.margin='3px';
 return button;
}
function section(panel,label){
 const details=add(panel,'details');
 add(details,'summary',label);return details;
}

function apartment(panel,world,p,label){
 const family=household(p.id);
 const room=section(panel,'Famille '+family.name+' · étage '+family.floor);
 for(const member of family.members)add(room,'div',member.role+' · '+label(member.id));
 const canvas=add(room,'canvas');
 canvas.width=480;canvas.height=240;
 canvas.style.cssText='display:block;width:100%;max-width:480px;margin:8px auto;border-radius:10px';
 const description=add(room,'p');description.setAttribute('aria-live','polite');
 function draw(option){
  const {color,studio,mirrored}=world.apartment(p.id,option);
  const [palette,floor,accent]=finishes[color];
  description.textContent=palette+' · '+studios[studio]+' · Chambre à '+(mirrored?'gauche':'droite');
  const g=canvas.getContext('2d');if(!g)return;
  g.save();
  if(mirrored){g.translate(480,0);g.scale(-1,1);}
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  rect(0,0,480,240,'#151826');rect(8,8,464,224,floor);
  for(let i=12;i<230;i+=12)rect(8,i,464,1,'#ffffff0d');
  rect(296,8,7,138,'#141829');rect(296,202,7,30,'#141829');
  rect(38,63,222,141,'#0003');rect(44,69,210,129,'#ffffff18');
  rect(51,76,45,113,accent);rect(56,81,35,48,floor);rect(56,135,35,48,floor);
  rect(126,107,78,53,'#bf916e');rect(132,112,65,41,'#daaf8c');
  for(let i=0;i<3;i++){
   rect(330,26+i*65,116,52,accent);rect(335,31+i*65,23,42,'#fff6df');
   rect(366,31+i*65,75,42,floor);
  }
  rect(32,16,232,34,'#352935');
  if(studio===0)for(let i=0;i<26;i++)rect(37+i*8.6,20+i%3*3,7,26-i%3*3,[accent,'#dd9667','#8acbb4'][i%3]);
  if(studio===1)for(let i=0;i<4;i++){rect(40+i*56,19,48,28,'#fff1c8');rect(44+i*56,23,40,20,finishes[i][1]);}
  if(studio===2)for(let i=0;i<6;i++){g.beginPath();g.arc(54+37*i,32,14,0,Math.PI*2);g.fillStyle=i%2?'#7cab67':'#509a83';g.fill();}
  g.restore();
 }
 control(room,'Palette',()=>draw('color'));control(room,'Aménagement',()=>draw('studio'));
 control(room,'Inverser le plan',()=>draw('mirror'));draw();
}

function shuttle(panel,venues,ride){
 const menu=section(panel,'Navette express gratuite · 6 quartiers');
 const stop=add(menu,'select');stop.setAttribute('aria-label','Arrêt de destination');
 for(const id of hubs)add(stop,'option',venues.find(b=>b.id===id).name).value=id;
 const status=add(menu,'p');status.setAttribute('role','status');
 const dialog=panel.closest('dialog');
 let timer;
 function cancel(){
  clearInterval(timer);timer=null;stop.disabled=false;go.textContent='Prendre la navette';
  status.textContent='';
 }
 const go=control(menu,'Prendre la navette',()=>{
  if(timer){cancel();return;}
  const at=departure(hubs.indexOf(stop.value),Date.now()+1000);
  stop.disabled=true;go.textContent='Annuler';
  function tick(){
   if(!panel.isConnected||!panel.open||!menu.open||!dialog.open||document.hidden){cancel();return;}
   const left=Math.ceil((at-Date.now())/1000);
   if(left>0){status.textContent='Départ dans '+left+' s';return;}
   cancel();status.textContent=ride(stop.value)||'';
  }
  timer=setInterval(tick,250);tick();
 });
 dialog.addEventListener('close',cancel,{once:true});
}

function shared(panel,id){
 const box=section(panel,'Mémoire commune · salon privé');
 add(box,'p','Sur serveur compatible, partagez un avis par habitant et par jour. Les avis du salon restent visibles 30 jours.');
 const secret=add(box,'input');secret.type='password';secret.autocomplete='off';
 secret.placeholder='Code personnel du salon';secret.setAttribute('aria-label',secret.placeholder);
 const status=add(box,'p');status.setAttribute('role','status');
 let token='',busy=false;
 async function sync(action=''){
  if(busy)return;
  if(secret.value){token=secret.value.trim();secret.value='';}
  if(!/^[a-zA-Z0-9_-]{32,128}$/.test(token)){status.textContent='Code personnel requis.';return;}
  busy=true;status.textContent='Connexion…';
  try{
   const r=await fetch('/api/city-memory/'+id+action,{method:action?'POST':'GET',
    headers:{Authorization:'Bearer '+token},credentials:'omit',cache:'no-store',redirect:'error',
    signal:AbortSignal.timeout(6000)});
   if(!r.ok){status.textContent=r.status===401?'Code refusé.':'Salon indisponible. Partie locale préservée.';return;}
   const data=await r.json();
   if(![data.players,data.encounters,data.mood,data.today].every(Number.isInteger))throw Error();
   status.textContent=data.players+' joueurs · '+data.encounters+' avis · confiance '+data.mood+
    (data.today?' · Avis du jour enregistré':'');
   for(const b of [yes,no])b.disabled=!!data.today;
  }catch{status.textContent='Salon indisponible. Partie locale préservée.';}
  finally{busy=false;}
 }
 control(box,'Consulter',()=>sync());
 const yes=control(box,'Soutenir',()=>sync('/support')),no=control(box,'Contester',()=>sync('/oppose'));
 yes.disabled=no.disabled=true;
 panel.closest('dialog').addEventListener('close',()=>{secret.value='';token='';},{once:true});
}
export function attachDistrict(panel,world,p,venues,label,ride){
 if(!household(p.id))return;
 apartment(panel,world,p,label);shuttle(panel,venues,ride);shared(panel,p.id);
}
