import {beginAcademyDialogue,studyAcademyTopic,answerAcademyTopic} from './city-academy-npcs.mjs';
import {dialogueText,dialogueTemplate,dialogueFallbackNotice,localizedScriptedDialogue,localizedAcademyLesson} from './city-dialogue-locale.mjs';
// Uses the existing talk dialog, not another modal. No innerHTML, scripts,
// free-form input or external calls. Sources are explicit user-activated links.
export function createAcademyNpcDialogue(dialog,{onMemory=()=>{},onDestination=()=>{},onVoiceText=()=>{},getLocale=()=>'fr'}={}){
 const doc=dialog.ownerDocument,section=doc.createElement('section'),actions=dialog.querySelector('.citizen-actions');
 section.hidden=true;section.setAttribute('aria-label',dialogueText('Conversation pédagogique de l’Académie',getLocale()).text);
 dialog.insertBefore(section,actions);
 let citizen=null,memory=null,source=null,conversation=null,first=null;
 const copy=source=>dialogueText(source,getLocale());const mark=(a,c)=>{a.lang=c.language;a.dir=c.language==='ar'?'rtl':'ltr';return a};
 const node=(tag,text,className)=>{const a=doc.createElement(tag);if(text){const c=typeof text==='string'?copy(text):text;a.textContent=c.text;mark(a,c)}if(className)a.className=className;return a};
 const button=(label,action)=>{const b=node('button',label);b.type='button';b.addEventListener('click',action);return b};
 function updateMemory(next){memory=next;onMemory(next)}
 function reset(){section.hidden=true;section.replaceChildren();citizen=memory=source=conversation=first=null}
 function topics(focus=false){
  if(conversation)onVoiceText(localizedScriptedDialogue(conversation,getLocale()).text);section.replaceChildren();section.hidden=false;
  section.append(node('p','Simulation locale scénarisée · personnage fictif, sources pédagogiques vérifiables.','muted'));
  if(!conversation.available){section.append(node('p','Catalogue pédagogique indisponible. Reviens plus tard ; aucune information ne sera inventée.'));first=null;onDestination('academy');return}
  const group=node('div',null,'citizen-actions');
  group.setAttribute('aria-label',copy('Sujets à étudier').text);
  for(const t of conversation.topics){
   const b=button(copy(t.title),()=>study(t.id));if(memory?.[citizen.id]?.mastered?.includes(t.id))b.append(doc.createTextNode(' · '),node('span','acquis'));group.append(b);
  }
  section.append(group);first=group.firstElementChild;onDestination('academy');if(focus)first?.focus();
 }
 function study(id){
  const lesson=studyAcademyTopic(citizen,id,memory,source);if(!lesson){topics(true);return}
  const view=localizedAcademyLesson(lesson,getLocale());updateMemory(lesson.memory);onVoiceText(view.voice);section.replaceChildren();
  section.append(node('h3',view.title),node('p',view.fact),node('p','Personnage fictif · conversation scénarisée locale.','muted'));if(view.voice.language!==getLocale())section.append(node('small',dialogueFallbackNotice(getLocale()),'muted'));
  const links=node('p',null,'muted'),link=node('a',dialogueTemplate('Source : '+lesson.source.name,'Source : {name}',{name:lesson.source.name},getLocale()));
  link.href=lesson.source.url;link.target='_blank';link.rel='noopener noreferrer';links.append(link,doc.createTextNode(' · '),node('span',dialogueTemplate('Revue : '+lesson.reviewedOn+' · reformulation originale.','Revue : {date} · reformulation originale.',{date:lesson.reviewedOn},getLocale())));
  section.append(links,node('p',view.question));
  const answers=node('div',null,'citizen-actions'),feedback=node('p');
  feedback.setAttribute('role','status');
  view.answers.forEach((text,i)=>{
   const b=button(text,()=>{
    const reply=answerAcademyTopic(citizen,id,i,memory,source);if(!reply)return;
    const spoken=copy(reply.text);updateMemory(reply.memory);onVoiceText(spoken);feedback.textContent=spoken.text;mark(feedback,spoken);b.disabled=true;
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
