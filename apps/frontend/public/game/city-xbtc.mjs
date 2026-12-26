// The notebook reads existing quiz results. The print never changes XP or wallet state.
const key='xa:city:xbtc:print:v1';
let collected=false;
try{collected=localStorage.getItem(key)==='1'}catch{}

function paint(canvas,solved){
 const ctx=canvas.getContext('2d');
 if(!ctx)return;
 ctx.fillStyle='#100e29';
 ctx.fillRect(0,0,840,420);
 ctx.fillStyle='#f9e8ca';
 ctx.font='bold 19px monospace';
 ctx.fillText('xArtists   /   XBTC',32,40);
 ctx.fillText('LES TROIS ENCRES      01',536,40);
 if(solved.includes('wallet')){
  ctx.fillStyle='#ffae52';
  for(let y=-104;y<104;y+=6){
   const w=Math.sqrt(104**2-y*y);
   ctx.fillRect(420-w,182+y,2*w,y<0?6:4);
  }
 }
 if(solved.includes('simulation')){
  ctx.save();
  ctx.beginPath();
  ctx.rect(28,60,784,302);
  ctx.clip();
  ctx.strokeStyle='#bc8aff';
  for(let i=0;i<34;i++){
   ctx.beginPath();
   for(let x=28;x<=812;x+=4){
    const y=215+i*4+32*Math.sin(x/69+i/12)+15*Math.sin(x/28-i/9);
    ctx.lineTo(x,y);
   }
   ctx.stroke();
  }
  ctx.restore();
 }
 if(solved.includes('museum')){
  for(let i=0;i<35;i++){
   const x=35+i*22,h=26+(i*73%109);
   ctx.fillStyle='#161236';
   ctx.fillRect(x,362-h,21,h);
   ctx.fillStyle='#67ead9';
   ctx.fillRect(x,362-h,21,3);
   for(let j=10;j<h;j+=10)ctx.fillRect(x+4,362-h+j,j%3?4:12,3);
  }
 }
 ctx.fillStyle='#f9e8ca';
 ctx.fillText('ART HUNTER   /   CULTURE CITY',32,397);
}

export function renderPrint(route,progress){
 const panel=document.getElementById('xbtcPrint');
 if(!panel)return;
 panel.hidden=route?.id!=='xbtc';
 if(panel.hidden)return;
 const canvas=panel.querySelector('canvas'),labels=panel.querySelector('#xbtcLabels');
 const save=panel.querySelector('#xbtcSave'),feedback=panel.querySelector('#xbtcFeedback');
 const ready=route.stops.every(id=>progress.solved.includes(id));
 paint(canvas,progress.solved);
 labels.hidden=!ready||collected;
 save.hidden=!ready||!collected;
 feedback.textContent=ready&&collected?'Cartel validé · Estampe débloquée.':'';
 labels.onclick=event=>{
  if(!ready||!event.target.matches('button'))return;
  if(!event.target.hasAttribute('data-local')){
   feedback.textContent='Aucun bitcoin n’a été déposé. Essaie l’autre cartel.';
   return;
  }
  collected=true;
  try{localStorage.setItem(key,'1')}catch{}
  renderPrint(route,progress);
  save.focus();
 };
 save.onclick=()=>{
  if(!ready||!collected)return;
  const link=document.createElement('a');
  link.href=canvas.toDataURL('image/png');
  link.download='xArtists-XBTC-Les-trois-encres.png';
  link.click();
 };
}
