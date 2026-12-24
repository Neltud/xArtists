import {beginAcademyDialogue,studyAcademyTopic,answerAcademyTopic} from './city-academy-npcs.mjs';
// Uses the existing talk dialog, not another modal. No innerHTML, scripts,
// free-form input or external calls. Sources are explicit user-activated links.
export function createAcademyNpcDialogue(dialog,{onMemory=()=>{},onDestination=()=>{}}={}){
 const doc=dialog.ownerDocument,section=doc.createElement('section'),actions=dialog.querySelector('.citizen-actions');
 section.hidden=true;section.setAttribute('aria-label','Conversation pédagogique de l’Académie');
 dialog.insertBefore(section,actions);
 let citizen=null,memory=null,source=null,conversation=null,first=null;
 const node=(tag,text,className)=>{const a=doc.createElement(tag);if(text)a.textContent=text;if(className)a.className=className;return a};
 const button=(label,action)=>{const b=node('button',label);b.type='button';b.addEventListener('click',action);return b};
 function updateMemory(next){memory=next;onMemory(next)}
 function reset(){section.hidden=true;section.replaceChildren();citizen=memory=source=conversation=first=null}
 function topics(focus=false){
  section.replaceChildren();section.hidden=false;
  section.append(node('p','Simulation locale scénarisée · personnage fictif, sources pédagogiques vérifiables.','muted'));
  if(!conversation.available){section.append(node('p','Catalogue pédagogique indisponible. Reviens plus tard ; aucune information ne sera inventée.'));first=null;onDestination('academy');return}
  const group=node('div',null,'citizen-actions');
  group.setAttribute('aria-label','Sujets à étudier');
  for(const t of conversation.topics){
   const b=button(t.title+(memory?.[citizen.id]?.mastered?.includes(t.id)?' · acquis':''),()=>study(t.id));group.append(b);
  }
  section.append(group);first=group.firstElementChild;onDestination('academy');if(focus)first?.focus();
 }
 function study(id){
  const lesson=studyAcademyTopic(citizen,id,memory,source);if(!lesson){topics(true);return}
  updateMemory(lesson.memory);section.replaceChildren();
  section.append(node('h3',lesson.title),node('p',lesson.fact),node('p','Personnage fictif · conversation scénarisée locale.','muted'));
  const links=node('p',null,'muted'),link=node('a','Source : '+lesson.source.name);
  link.href=lesson.source.url;link.target='_blank';link.rel='noopener noreferrer';links.append(link,doc.createTextNode(' · Revue : '+lesson.reviewedOn+' · reformulation originale.'));
  section.append(links,node('p',lesson.question));
  const answers=node('div',null,'citizen-actions'),feedback=node('p');
  feedback.setAttribute('role','status');
  lesson.answers.forEach((text,i)=>{
   const b=button(text,()=>{
    const reply=answerAcademyTopic(citizen,id,i,memory,source);if(!reply)return;
    updateMemory(reply.memory);feedback.textContent=reply.text;b.disabled=true;
    if(reply.correct){for(const other of answers.querySelectorAll('button'))other.disabled=true;returnToTopics.focus()}
   });answers.append(b);
  });
  const returnToTopics=button('Autre sujet',()=>topics(true));section.append(answers,feedback,returnToTopics);
  onDestination(lesson.destination);first=answers.firstElementChild;first?.focus();
 }
 function open(p,progress,rawMemory,catalog){
  reset();const result=beginAcademyDialogue(p,progress,rawMemory,catalog);if(!result)return null;
  citizen=p;source=catalog;conversation=result;updateMemory(result.memory);topics();
  return {role:result.role,text:result.text,focus:()=>first?.focus()};
 }
 return {open,reset};
}
