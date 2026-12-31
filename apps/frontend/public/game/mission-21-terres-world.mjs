// Standalone visual prototype. Original procedural artwork; no private manuscript text.
export const WORLD21=Object.freeze({
 width:960,height:620,
 zones:Object.freeze([
  {id:'street',label:'Rue nocturne',x:0,w:320,ground:'#253342'},
  {id:'workshop',label:'Atelier',x:320,w:320,ground:'#403a37'},
  {id:'shelter',label:'Refuge',x:640,w:320,ground:'#303c39'}
 ]),
 obstacles:Object.freeze([
  {x:78,y:190,w:54,h:72},{x:170,y:365,w:88,h:36},
  {x:376,y:170,w:86,h:55},{x:520,y:390,w:62,h:80},
  {x:694,y:205,w:76,h:65},{x:824,y:345,w:65,h:65}
 ]),
 targets:Object.freeze([
  {id:'signal',x:250,y:140,r:34,label:'Repérer le signal'},
  {id:'tools',x:485,y:300,r:34,label:'Examiner l’établi'},
  {id:'gate',x:872,y:135,r:40,label:'Atteindre le refuge'}
 ])
});
export function createMission21State(){return {x:62,y:490,done:[],active:true,elapsed:0,velocity:0};}
export function mission21Step(state,{dx=0,dy=0,dt=1/60,interact=false}={}){
 const safeDt=Math.min(Math.max(Number(dt)||0,0),.05);
 const length=Math.hypot(dx,dy),speed=190;
 const ux=length?dx/length:0,uy=length?dy/length:0;
 const next={...state,done:[...state.done],elapsed:state.elapsed+safeDt,velocity:length?speed:0};
 function free(x,y){return x>=15&&x<=WORLD21.width-15&&y>=60&&y<=WORLD21.height-15&&!WORLD21.obstacles.some(o=>x>o.x-13&&x<o.x+o.w+13&&y>o.y-13&&y<o.y+o.h+13)}
 const nx=state.x+ux*speed*safeDt,ny=state.y+uy*speed*safeDt;
 if(free(nx,state.y))next.x=nx;
 if(free(next.x,ny))next.y=ny;
 const target=WORLD21.targets[next.done.length];
 if(interact&&target&&Math.hypot(next.x-target.x,next.y-target.y)<target.r+23)next.done.push(target.id);
 if(next.done.length===WORLD21.targets.length)next.active=false;
 return next;
}
export function mission21Objective(state){return WORLD21.targets[state.done.length]??null;}
