import {occupation,relation} from './city-community.mjs';

export function residentPanel(world,p,hour,venues,name){
 const panel=document.createElement('details');
 panel.id='residentLife';panel.lang='fr';panel.dir='ltr';
 const {work,home,start,end,duty,job,task}=occupation(p,hour,venues);
 const add=(tag,text)=>{
  const el=document.createElement(tag);el.textContent=text;panel.append(el);return el;
 };
 const title=add('summary','');
 add('p',job+' · '+task+' · '+start+' h – '+end+' h');
 add('p','Domicile près de '+home.name+' · Travail près de '+work.name);
 if(p.work)add('p','Navette vers '+(venues.find(v=>v.id===p.destination)?.name||work.name)+' · Voyages disponibles sur la carte mondiale.');
 const info=add('p',''),event=add('p',''),actions=add('div',''),status=add('p','');
 status.setAttribute('role','status');
 actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
 function button(label,act,disabled=false){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=disabled;
  b.onclick=()=>{const result=act();refresh();status.textContent=result||'La situation a changé.';title.focus();};
  actions.append(b);
 }
 function refresh(){
  actions.replaceChildren();
  const c=world.contact(p.id),rep=world.reputation(p.id),incident=world.incident(p.id);
  title.textContent=(incident?'Conflit de quartier':'Vie de quartier')+' · Réputation '+rep;
  info.textContent=c?relation(c.value)+' avec '+name(c.id)+' ('+c.value+')':'Première rencontre';
  if(incident){
   const [a,b,...rest]=incident.members;
   info.textContent+=' · Différend entre '+name(a)+' et '+name(b)+
    (rest.length?' · Témoins — '+rest.map(name).join(', '):'')+
    (incident.mediator?' · Intervention de '+name(incident.mediator):'');
   button('Réconcilier',()=>world.intervene(p.id,true)&&'La tension retombe. Les témoins s’en souviendront.');
   button('Attiser la dispute',()=>world.intervene(p.id,false)&&'La dispute détériore votre réputation.');
  }
  const m=world.market(p.id,work.id);
  event.textContent=m.cycle+' · '+m.event+' · '+m.produced+' produites · '+m.customers+' achetées par les habitants · '+m.stock+' estampes disponibles · '+m.coins+' jetons fictifs · Collection de '+world.prints()+' estampes'+
   (world.persistent()?'':' · Session temporaire');
  button(m.helped?'Participation enregistrée':'Aider le quartier (+3)',()=>world.trade(p.id,work.id,'help',m.slot)&&'Merci pour le coup de main !',m.helped);
  button(duty?'Acheter une estampe (−'+m.price+')':'Vente dès '+start+' h',()=>world.trade(p.id,work.id,'buy',m.slot,m.price)&&'Estampe ajoutée à votre collection.',!duty||!m.stock||m.coins<m.price);
 }
 refresh();return panel;
}
