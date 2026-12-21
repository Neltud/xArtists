// Fictional local arcade. Credits cannot be redeemed or converted.
const machine=(name,symbols,lines)=>Object.freeze({name,symbols:Object.freeze(symbols),lines:Object.freeze(lines.map(line=>Object.freeze(line)))});
export const MACHINES=Object.freeze({
 primordial:machine('Primordial',['Fossile','Ambre','Météore','Volcan','Quartz'],[[3,4,5]]),
 'lune-argent':machine('Lune d’argent',['Croissant','Éclipse','Aigle','Tour','Étoile'],[[3,4,5],[0,4,8],[2,4,6]]),
 'atelier-neon':machine('Atelier néon',['Prisme','Palette','Brosse','Pixel','Laser'],[[0,1,2],[3,4,5],[6,7,8]])
});
export const START_CREDITS=30;
export const SPIN_COST=1;
const LIMIT=9999;
export function initialSlotState(){return {credits:START_CREDITS}}
export function spinMachine(id,state,random=Math.random){
 if(typeof id!=='string'||!Object.hasOwn(MACHINES,id))throw new RangeError('Machine inconnue');
 if(!state||!Number.isInteger(state.credits)||state.credits<0||state.credits>LIMIT)throw new RangeError('Solde de démonstration invalide');
 if(state.credits<SPIN_COST)throw new RangeError('Crédits de démonstration épuisés');
 if(typeof random!=='function')throw new TypeError('Source aléatoire invalide');
 const machine=MACHINES[id];
 const grid=Array.from({length:9},()=>{
  const n=random();
  if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>=1)throw new RangeError('Tirage attendu dans [0,1[');
  return machine.symbols[Math.floor(n*machine.symbols.length)];
 });
 const winningLines=machine.lines.filter(([a,b,c])=>grid[a]===grid[b]&&grid[b]===grid[c]);
 const remaining=state.credits-SPIN_COST;
 const win=Math.min(LIMIT-remaining,winningLines.length*4);
 return {credits:remaining+win,grid,win,winningLines:winningLines.map(l=>[...l])};
}
