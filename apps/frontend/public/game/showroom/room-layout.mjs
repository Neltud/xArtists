import {createNavigationWalker,createSceneDiscCollision,orientToObjective,look360,turnHeading} from './navigation.mjs';
export const ROOM=Object.freeze({width:18,length:26,height:4.8,bounds:Object.freeze({minX:-8.9,maxX:8.9,minZ:-12.9,maxZ:12.9}),spawn:Object.freeze({x:0,z:10.8}),overview:Object.freeze({x:0,z:9.0,eyeY:1.65,yaw:0,pitch:-.035}),preview:Object.freeze({x:0,z:-2.8}),initialTarget:2,eyeHeight:1.65,cardRadius:4.5,cardWidth:2.38,cardHeight:1.45,pageSize:16});
export const SOLIDS=Object.freeze([
 {id:'left-grid-envelope',x:-8.0,z:0,halfX:.48,halfZ:10.4},
 {id:'right-grid-envelope',x:8.0,z:0,halfX:.48,halfZ:10.4},
 {id:'preview-plinth',x:0,z:-2.8,halfX:1.35,halfZ:1.35},
 {id:'left-glass-case',x:-3.55,z:1.5,halfX:1.05,halfZ:.7},
 {id:'right-glass-case',x:3.55,z:1.5,halfX:1.05,halfZ:.7},
 {id:'left-salon-wall',x:-4.0,z:-8.7,halfX:3.55,halfZ:.20},
 {id:'right-salon-wall',x:4.0,z:-8.7,halfX:3.55,halfZ:.20},
 {id:'left-bench',x:-4.8,z:8.4,halfX:1.3,halfZ:.55},
 {id:'right-bench',x:4.8,z:8.4,halfX:1.3,halfZ:.55}
].map(Object.freeze));
export const cardSlots=Object.freeze([-1,1].flatMap(side=>Array.from({length:8},(_,i)=>Object.freeze({slot:side===-1?i:8+i,side,x:side*7.51,y:i<4?1.32:2.94,z:-5.25+(i%4)*3.5,yaw:side===-1?Math.PI/2:-Math.PI/2}))));
export const salonSlots=Object.freeze([-1,1].flatMap((side,k)=>Array.from({length:3},(_,i)=>Object.freeze({slot:16+k*3+i,side,x:side*4+(i-1)*2.21,y:2.32,z:-8.46,yaw:0,width:2.05,height:1.64}))));
export const allCardSlots=Object.freeze([...cardSlots,...salonSlots]);
export const roomBlocked=createSceneDiscCollision({boxes:SOLIDS});
export function createShowroomWalker(){return createNavigationWalker({floorAt:()=>0,blocked:roomBlocked,bounds:ROOM.bounds,origin:ROOM.spawn,eyeHeight:ROOM.eyeHeight,radius:.35,speed:4.2});}
export function cardDistance(player,card){return Math.hypot(player.x-card.x,player.z-card.z)}
export function validCardInteraction(player,slot,rayId,entry){return !!(entry&&slot&&rayId===entry.entryId&&player&&Number.isFinite(player.x)&&Number.isFinite(player.z)&&cardDistance(player,slot)<=ROOM.cardRadius)}
export {orientToObjective,look360,turnHeading};

// Editorial camera-only framing; never changes the walker or physical interaction.
export function showroomFov(width,height,overview=false){return width<height?(overview?86:82):(overview?61:65)}

// Separate editorial mobile framing; the wide overview remains available.
export const PORTRAIT_OVERVIEW=Object.freeze({x:0,z:6.7,eyeY:1.75,yaw:0,pitch:.035});
export function overviewView(width,height,wide=false){return width<height&&!wide?PORTRAIT_OVERVIEW:ROOM.overview}
export function editorialFov(width,height,wide=false){return width<height&&!wide?72:showroomFov(width,height,true)}
