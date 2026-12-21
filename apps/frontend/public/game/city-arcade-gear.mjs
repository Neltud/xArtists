// Device-local arcade collectibles. These credits are not money, NFTs or server entitlements.
export const arsenal=Object.freeze([
 {id:'prisme',name:'Lance-prisme',level:1,cost:30,detail:'Un accessoire lumineux aux couleurs du musée.'},
 {id:'echo',name:'Projecteur d’écho',level:2,cost:60,detail:'Un accessoire sonore imaginé pour les défis de l’arcade.'},
 {id:'lune',name:'Arc Sélène',level:3,cost:90,detail:'Une pièce de collection inspirée de la Lune d’argent.'},
].map(Object.freeze));
const order=new Map(arsenal.map(item=>[item.id,item]));
export const arcadeGearKey='culture-city-arcade-gear-v1';
export function arcadeGear(progress,quests,saved){
 const solved=[...new Set(Array.isArray(progress?.solved)?progress.solved:[])].filter(id=>typeof id==='string'&&Object.hasOwn(quests,id)).length;
 const level=1+Math.floor(solved/3);
 const earned=solved*30;
 const ids=new Set(saved?.version===1&&Array.isArray(saved.owned)?saved.owned.slice(0,arsenal.length):[]);
 const owned=[];let balance=earned;
 for(const item of arsenal)if(ids.has(item.id)&&item.level<=level&&item.cost<=balance){owned.push(item.id);balance-=item.cost}
 return {level,earned,balance,owned};
}
export function collectArcadeGear(id,progress,quests,saved){
 const current=arcadeGear(progress,quests,saved),item=order.get(id);
 if(!item||item.level>current.level||item.cost>current.balance||current.owned.includes(id))return null;
 return {version:1,owned:[...current.owned,id]};
}
