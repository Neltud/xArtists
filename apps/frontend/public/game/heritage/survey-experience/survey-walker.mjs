// Canonical metric terrain walk; same exact interpolated triangle heights as render.
export function makeSurveyWalker(tile){const y=tile.groundAt(0,0);if(y===null)throw Error('Centre non mesuré');return Object.freeze({x:0,z:0,y})}
export function walkSurvey(tile,player,{forward=0,strafe=0,yaw=0,dt=0}={}){
 if(![player.x,player.z,player.y,forward,strafe,yaw,dt].every(Number.isFinite)||dt<=0||dt>.05)return player;
 const l=Math.max(1,Math.hypot(forward,strafe)),speed=2.2*dt/l;
 const x=player.x+speed*(-Math.sin(yaw)*forward+Math.cos(yaw)*strafe),z=player.z+speed*(-Math.cos(yaw)*forward-Math.sin(yaw)*strafe);
 if(!tile.contains(x,z,.35))return player;const y=tile.groundAt(x,z);if(y===null)return player;
 return Object.freeze({x,z,y});
}
