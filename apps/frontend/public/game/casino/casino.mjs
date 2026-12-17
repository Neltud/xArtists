// Original non-monetary arcade. No storage, network calls, wallet or payment bridge.
export const machines=Object.freeze([
 {id:'lune',name:'La Lune d’argent',accent:'#d8c49b',description:'Héraldique et ciel nocturne.',symbols:[['☾','Lune'],['✦','Étoile'],['♜','Tour'],['◆','Cristal'],['☉','Soleil'],['✧','Éclat']]},
 {id:'renaissance',name:'Sfumato',accent:'#d9a89a',description:'Cabinet d’art de la Renaissance.',symbols:[['✿','Fleur'],['◈','Mosaïque'],['✎','Crayon'],['◉','Camée'],['✺','Rosace'],['△','Pyramide']]},
 {id:'dimension',name:'X Dimension',accent:'#87dce8',description:'Géométrie futuriste et lumière.',symbols:[['⬡','Hexagone'],['◇','Prisme'],['✕','Dimension'],['◎','Orbite'],['⊕','Nœud'],['▣','Matrice']]}
]);
export function drawSymbols(machine,randomIndex){
 if(!machines.includes(machine)||typeof randomIndex!=='function')throw new TypeError('Invalid machine');
 return Array.from({length:3},()=>{const i=randomIndex(machine.symbols.length);if(!Number.isInteger(i)||i<0||i>=machine.symbols.length)throw new RangeError('Invalid draw');return machine.symbols[i]});
}
function secureIndex(length){
 const ceiling=Math.floor(2**32/length)*length,n=new Uint32Array(1);
 do{crypto.getRandomValues(n)}while(n[0]>=ceiling);
 return n[0]%length;
}
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id);
 if(window.parent!==window)document.body.classList.add('embedded');
 let selected=machines[0];
 function show(values){$('reels').replaceChildren();for(const [glyph,name] of values){const el=document.createElement('div'),icon=document.createElement('span'),label=document.createElement('small');el.className='reel';icon.className='symbol';icon.textContent=glyph;icon.setAttribute('aria-hidden','true');label.textContent=name;el.append(icon,label);$('reels').append(el)}}
 function select(){selected=machines.find(m=>m.id===$('theme').value)||machines[0];$('machine').style.setProperty('--accent',selected.accent);$('description').textContent=selected.description;show(selected.symbols.slice(0,3));$('result').textContent=''}
 for(const m of machines){const o=document.createElement('option');o.value=m.id;o.textContent=m.name;$('theme').append(o)}
 $('theme').addEventListener('change',select);$('spin').addEventListener('click',()=>{try{const values=drawSymbols(selected,secureIndex);show(values);$('result').textContent='Combinaison : '+values.map(v=>v[1]).join(' · ')}catch{$('result').textContent='Tirage indisponible sur cet appareil.'}});select();
}
