// Fictional logic puzzle. No wallet, secrets, financial value, network I/O or persistence.
export const symbols = Object.freeze(['Lune','Soleil','Étoile']);
const steps = Object.freeze([
  Object.freeze({clue:'Premier sceau : je veille sur la nuit.',answer:'Lune'}),
  Object.freeze({clue:'Deuxième sceau : je donne sa lumière au jour.',answer:'Soleil'}),
  Object.freeze({clue:'Troisième sceau : je scintille dans le ciel lointain.',answer:'Étoile'})
]);
export function newVault(){return {step:0,opened:false}}
export function vaultClue(state){return state.opened?'Les trois sceaux sont ouverts.':steps[state.step]?.clue??''}
export function chooseSeal(state,symbol){
  if(!state||!Number.isInteger(state.step)||state.step<0||state.step>=steps.length||state.opened||!symbols.includes(symbol))return {state,accepted:false};
  if(symbol!==steps[state.step].answer)return {state,accepted:false};
  const step=state.step+1;return {state:{step,opened:step===steps.length},accepted:true};
}
export function mountVault(doc){
  const get=id=>doc.getElementById(id);
  const choices=get('choices'),clue=get('clue'),progress=get('progress'),feedback=get('feedback'),door=get('vaultDoor'),restart=get('restart');
  if(![choices,clue,progress,feedback,door,restart].every(Boolean))return;
  let state=newVault();
  const buttons=symbols.map(symbol=>{const b=doc.createElement('button');b.type='button';b.textContent=symbol;b.addEventListener('click',()=>{const result=chooseSeal(state,symbol);state=result.state;render(result.accepted?(state.opened?'Relique découverte ! Succès symbolique.':'Sceau validé.'):'Observe de nouveau l’indice.');if(state.opened)restart.focus()});choices.append(b);return b});
  function render(message=''){clue.textContent=vaultClue(state);progress.textContent=state.step+' / 3 sceaux';feedback.textContent=message;door.classList.toggle('open',state.opened);buttons.forEach(b=>b.disabled=state.opened)}
  restart.addEventListener('click',()=>{state=newVault();render('Nouvelle partie.');buttons[0].focus()});render();
}
if(typeof document!=='undefined')mountVault(document);
