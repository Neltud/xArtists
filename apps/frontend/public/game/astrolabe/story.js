export const stages=[
 ['museum','Gavrinis','Alma appelle dans la pierre. « Suis les traces, de la mer au sommet en passant par les étoiles. »','201'],
 ['makers-house','Pont du Gard','Le reflet du pont lit étoile, pic, vague. Inverse cet ordre pour ouvrir le passage.','210'],
 ['academy','Gizeh','Alma a caché un pic entre deux signes. L’étoile se lève avant la vague.','012'],
 ['daily','Sacsayhuamán','Sur le mur, le pic précède immédiatement la vague. L’étoile vient en dernier.','120'],
 ['lia','Bucegi','Alma murmure « Retiens le premier signe des trois étapes précédentes. » Pont ≈ · Gizeh ✦ · Andes △','201']
]
const glyph=['✦','△','≈'],key='xa.astro.walk.1'
export function campaign(store){
 let i=-1,digits=[0,0,0],end='',notice=''
 try{
  const v=JSON.parse(store.getItem(key))
  if(Number.isInteger(v.i)&&v.i>=0&&v.i<=5&&/^[012]{3}$/.test(v.d)){
   i=v.i;digits=String(v.d).split('').map(Number)
   if(i===5&&['home','sky'].includes(v.end))end=v.end
  }
 }catch{}
 function persist(){try{store.setItem(key,JSON.stringify({i,d:digits.join(''),end}))}catch{notice+=' · Session sans sauvegarde'}}
 function act(n,near){
  notice=''
  if(i<0){if(n!==3)return;i=0}
  else if(!near||end)return
  else if(i===5){if(n!==0&&n!==1)return;end=n?'sky':'home'}
  else if([0,1,2].includes(n))digits[n]=(digits[n]+1)%3
  else if(n===3){
   if(stages[i][3]===digits.join('')){i++;digits=[0,0,0]}
   else notice=digits.filter((d,j)=>String(d)===stages[i][3][j]).length+'/3 bien placés'
  }
  persist()
 }
 return {get i(){return i},get digits(){return digits.slice()},get end(){return end},get notice(){return notice},act,
 reset(){i=-1;digits=[0,0,0];end=notice='';try{store.removeItem(key)}catch{}}}
}
export function instruments(m,p,state,time,mat){
 const gold=mat([.95,.62,.22],'metal'),dark=mat([.12,.16,.22],'stone'),light=mat([.35,.96,1],'light')
 const shaft=(x,y,r,h,c,t=r)=>m.prism(p.x+x,y,p.z,r,h,c,10,t)
 const ring=(x,y,r,turn,c)=>{
  const point=(a,d)=>[p.x+x+Math.cos(a)*d*Math.cos(turn),y+Math.sin(a)*d,p.z+Math.cos(a)*d*Math.sin(turn)]
  for(let k=0;k<24;k++){
   const a=k*Math.PI/12,b=a+Math.PI/12
   m.quad(point(a,r),point(b,r),point(b,r-.04),point(a,r-.04),c)
  }
 }
 if(state.end){for(let j=0;j<4;j++)ring(0,2,1.3,time*.5+j*.79,state.end==='sky'?light:gold);return}
 for(let j=0;j<3;j++){
  const x=(j-1)*1.12,y=1.62+.05*Math.sin(time*2+j)
  shaft(x,.05,.31,1.04,dark,.18);shaft(x,1.09,.24,.065,gold)
  ring(x,y,.49,0,gold);ring(x,y,.46,time*.65+j,light)
  const d=state.digits[j]
  if(d===0){shaft(x,y-.29,.025,.29,light,.21);shaft(x,y,.21,.29,light,.025)}
  if(d===1)shaft(x,y-.21,.25,.49,gold,.01)
  if(d===2)for(let k=0;k<2;k++)for(let a=-3;a<=3;a++)m.box(p.x+x+a*.073,y+k*.14-.08+.05*Math.sin(a),p.z,.078,.06,.12,light)
 }
 shaft(0,2.4,.045,4.6,light,.01)
 ring(0,2.68,.22,time,light)
}
export function controls(state,host,go){
 const hud=document.createElement('div')
 hud.id='xa-astro-hud'
 hud.style.cssText='position:absolute;z-index:6;left:50%;transform:translateX(-50%);top:clamp(48px,9vh,98px);width:min(490px,80%);pointer-events:none;color:white;text-align:center;font:600 14px/1.35 system-ui;text-shadow:0 1px 5px #000'
 host.append(hud)
 const line=document.createElement('div')
 line.style.cssText='padding:5px 10px;background:linear-gradient(90deg,transparent,#111629dd 14%,#111629dd 86%,transparent);white-space:pre-line'
 hud.append(line)
 let near=false,last='',prev='',confirm=false
 const buttons=Array.from({length:5},(_,n)=>{
  const b=document.createElement('button')
  b.type='button';b.style.cssText='pointer-events:auto;touch-action:manipulation;min-width:44px;min-height:44px;margin:3px;padding:6px 10px;border:1px solid #f3cb8b;border-radius:20px;background:#15172be8;color:#ffe2ae;font:600 16px system-ui'
  b.onclick=()=>press(n);hud.append(b);return b
 })
 function press(n){
  if(hud.hidden||buttons[n]?.hidden!==false)return
  if(n===4){if(confirm){state.reset();go(-1)}confirm=!confirm;prev='';return}
  confirm=false
  if(!near&&state.i>=0){go(state.i);return}
  const before=state.i;state.act(n,near)
  if(state.i!==before){near=false;go(state.i)}
 }
 window.addEventListener('keydown',e=>{
  if(hud.hidden||e.repeat||e.ctrlKey||e.altKey||e.metaKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return
  const n=['1','2','3','4'].indexOf(e.key)
  if(n>=0&&!buttons[n].hidden){e.stopImmediatePropagation();e.preventDefault();press(n)}
 },true)
 return (distance,visible=true,label='')=>{
  hud.hidden=!visible
  if(!visible)return
  near=distance<=5.5||state.i===5
  const i=state.i,s=stages[i],end=state.end
  const hint=i<0?'Ta sœur a disparu. Le dernier feu du port bat au rythme de son cœur.':end?(end==='home'?'Alma rentre au port. Ensemble, vous dessinerez un ciel nouveau.':'Alma devient la gardienne des passages. Sa voix accompagne les voyageurs.'):
   i===5?'Alma est libre. Où guider la lumière ?':
   (i+1)+'/5 · '+s[1]+' · '+(near?s[2]+'\n✦ étoile · △ pic · ≈ vague':label+' · '+Math.ceil(distance)+' m')
  const text=hint+(state.notice?' '+state.notice:'')
  if(last!==text){line.textContent=text;line.hidden=!text;last=text}
  const actions=i<0?['','','','✦ Retrouver Alma']:end?['','','','',confirm?'Confirmer la reprise à zéro':'Rejouer']:i===5?['Au port','Dans le ciel']:near?[...state.digits.map(d=>glyph[d]),'Valider']:['','','','GPS']
  const signature=actions.join('|')
  if(signature!==prev){prev=signature;buttons.forEach((b,j)=>{
   b.hidden=!actions[j];b.style.display=actions[j]?'inline-block':'none'
   b.textContent=actions[j]||'';b.setAttribute('aria-label',(j<3&&s?'Anneau '+(j+1)+' · ':'')+b.textContent)
  })}
 }
}

// Pick the closest projected ring. A camera drag must never change a seal.
export function ringInput(canvas,state,points){
 let start=null
 canvas.addEventListener('pointerdown',e=>{
  start=e.isPrimary!==false&&e.button===0?[e.pointerId,e.clientX,e.clientY]:null
 })
 canvas.addEventListener('pointermove',e=>{
  if(start&&Math.hypot(e.clientX-start[1],e.clientY-start[2])>8)start=null
 })
 canvas.addEventListener('pointercancel',()=>{start=null})
 canvas.addEventListener('pointerup',e=>{
  const a=start;start=null
  if(!a||e.pointerId!==a[0]||Math.hypot(e.clientX-a[1],e.clientY-a[2])>8||state.i<0||state.i>=5)return
  const rect=canvas.getBoundingClientRect()
  let selected=-1,limit=Infinity
  points().forEach((p,j)=>{
   if(!p)return
   const d=Math.hypot(e.clientX-rect.left-p.x,e.clientY-rect.top-p.y)
   if(d<limit&&d<Math.max(23,p.radius||0)){limit=d;selected=j}
  })
  if(selected>=0)state.act(selected,true)
 })
}
