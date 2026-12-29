import {BUCEGI_SET,bucegiWalkable,bucegiHeightAt} from './mission-21-terres-bucegi.mjs';
export const BUCEGI_OBJECTIVES=Object.freeze([
 Object.freeze({id:'arrival',x:0,z:30,radius:5,label:'Atteindre le plateau'}),
 Object.freeze({id:'entrance',x:0,z:-34,radius:5,label:'Examiner l’entrée'}),
 Object.freeze({id:'gallery',x:0,z:-60,radius:4,label:'Explorer la galerie'})
]);
export function createBucegiPlayer(){return {x:BUCEGI_SET.entry.x,z:BUCEGI_SET.entry.z,y:bucegiHeightAt(BUCEGI_SET.entry.x,BUCEGI_SET.entry.z),heading:Math.PI,completed:[],seconds:0};}
export function bucegiNextObjective(player){return BUCEGI_OBJECTIVES[player.completed.length]||null;}
export function stepBucegiPlayer(player,{forward=0,strafe=0,turn=0,dt=0,interact=false}={}){
 const elapsed=Math.min(Math.max(Number(dt)||0,0),.05);
 const heading=player.heading+Math.max(-1,Math.min(1,Number(turn)||0))*2.2*elapsed;
 const f=Math.max(-1,Math.min(1,Number(forward)||0)),s=Math.max(-1,Math.min(1,Number(strafe)||0));
 const norm=Math.max(1,Math.hypot(f,s)),speed=8;
 const dx=(Math.sin(heading)*f+Math.cos(heading)*s)/norm*speed*elapsed;
 const dz=(Math.cos(heading)*f-Math.sin(heading)*s)/norm*speed*elapsed;
 let x=player.x,z=player.z;
 if(bucegiWalkable(x+dx,z))x+=dx;
 if(bucegiWalkable(x,z+dz))z+=dz;
 const completed=[...player.completed];
 const target=BUCEGI_OBJECTIVES[completed.length];
 if(interact&&target&&Math.hypot(x-target.x,z-target.z)<=target.radius)completed.push(target.id);
 return {x,z,y:bucegiHeightAt(x,z),heading,completed,seconds:player.seconds+elapsed};
}
