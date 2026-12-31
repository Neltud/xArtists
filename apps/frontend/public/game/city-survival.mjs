// Pure gameplay rules. No payment, contest admission or wallet authority.
export const SURVIVAL_RULES=Object.freeze({maxLives:5,recoverySeconds:1800,maxHealth:100,maxBreath:20,jumpSpeed:5.8,gravity:14});
export function newSurvival(){return {health:100,lives:5,breath:20,y:0,vy:0,dead:false,recovery:0}}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function damage(s,amount){if(s.dead||!Number.isFinite(amount)||amount<=0)return s;const health=Math.max(0,s.health-amount);return {...s,health,dead:health===0,lives:health===0?Math.max(0,s.lives-1):s.lives}}
export function vehicleDamage(speed){return Number.isFinite(speed)?clamp((Math.abs(speed)-2)*8,0,100):0}
export function respawn(s){return s.dead&&s.lives>0?{...s,health:100,breath:20,y:0,vy:0,dead:false}:s}
export function recoverLives(s,seconds){if(!Number.isFinite(seconds)||seconds<=0)return s;const total=s.recovery+seconds,earned=Math.floor(total/1800),lives=Math.min(5,s.lives+earned);return {...s,lives,recovery:lives===5?0:total%1800}}
export function stepSurvival(s,dt,{jump=false,water=false,submerged=false}={}){if(s.dead||!Number.isFinite(dt)||dt<=0)return s;dt=Math.min(.1,dt);let {y,vy,breath}=s;if(water){y=0;vy=0;breath=clamp(breath+(submerged?-dt:dt*4),0,20)}else{if(jump&&y===0)vy=5.8;vy-=14*dt;y=Math.max(0,y+vy*dt);if(y===0)vy=0;breath=Math.min(20,breath+dt*4)}const next={...s,y,vy,breath};return water&&submerged&&breath===0?damage(next,dt*12):next}
