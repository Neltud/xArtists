/** Optional original procedural materials for a local WebGL/GLES preview.
 * 10 floats/vertex remain compatible with the collector. No textures or external assets.
 * This renderer's final attribute identifies surface class, not the legacy emission channel.
 */
const SURFACE_CLASS={stone:1,brick:1,plaster:2,concrete:2,floor:3,marble:3,wood:4,woodlight:4,water:5,grass:6,earth:6,leaves:6,leaves2:6,sand:7,road:7,rock:7,snow:7,steel:8,rust:8,gold:8,glass:8,cloth:9,redfabric:9,navy:9,teal:9,pink:9,paper:9,screen:10,lamp:10,coldlamp:10,amber:10,electric:10};
export function campaignSurfaceClass(o){return o.shape==='pyramid'?1:(SURFACE_CLASS[o.material]||0);}
export function createCampaignSurfaceMesh(scene,materials,makeCollector,emitSet,{detail=true}={}){
 const byClass=new Map();
 for(const o of scene.objects){const code=campaignSurfaceClass(o);if(!byClass.has(code))byClass.set(code,[]);byClass.get(code).push(o);}
 const buffers=[];let total=0;
 for(const [code,objects] of byClass){const c=makeCollector();emitSet(c,{...scene,objects},materials,{detail});const data=c.data();for(let i=9;i<data.length;i+=10)data[i]=code;buffers.push(data);total+=data.length;}
 const joined=new Float32Array(total);let offset=0;for(const b of buffers){joined.set(b,offset);offset+=b.length;}return joined;
}
export const CAMPAIGN_SURFACE_VERTEX='attribute vec3 p,n,c;attribute float e;uniform mat4 vp;varying vec3 pos,norm,col;varying float surface;void main(){pos=p;norm=n;col=c;surface=e;gl_Position=vp*vec4(p,1.);}';
export const CAMPAIGN_SURFACE_FRAGMENT=`precision highp float;
varying vec3 pos,norm,col;varying float surface;
uniform vec3 lp[6],lc[6];uniform float power[6];uniform vec3 amb,eye,sky;uniform float daylight;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);}
float mortar(vec2 p,vec2 scale){vec2 v=p*scale;v.x+=.5*mod(floor(v.y),2.);vec2 f=fract(v);float a=min(f.x,1.-f.x),b=min(f.y,1.-f.y);return smoothstep(.015,.056,min(a,b));}
void main(){
 vec3 n=normalize(norm);vec3 v=normalize(eye-pos);
 vec2 uv=abs(n.y)>.78?pos.xz:(abs(n.x)>abs(n.z)?pos.zy:pos.xy);
 float dist=length(eye-pos),fade=1.-smoothstep(8.,34.,dist);
 float low=noise(uv*1.9),grain=noise(uv*19.),grain2=noise(uv*52.);
 float relief=1.,spec=0.,glow=0.;vec3 tint=vec3(1.);
 if(surface>.5&&surface<1.5){float joints=mortar(uv,vec2(1.7,3.8));relief=mix(.56,1.,joints)*(.78+.36*noise(floor(uv*vec2(1.7,3.8))));relief=mix(1.,relief, .90*fade+.10);tint=vec3(1.03,1.,.94);}
 else if(surface<2.5&&surface>1.5){relief=.86+.19*low+.08*grain;}
 else if(surface<3.5&&surface>2.5){float seam=mortar(uv,vec2(1.35,1.35));relief=mix(.63,1.,seam)*(.92+.14*low);spec=.11;}
 else if(surface<4.5&&surface>3.5){float stripe=noise(uv*vec2(4.,.23));relief=.72+.35*stripe+.12*grain;spec=.08;}
 else if(surface<5.5&&surface>4.5){float ripple=sin(uv.x*9.+sin(uv.y*4.)*2.);relief=.87+.12*ripple;spec=.48;tint=vec3(.85,1.05,1.12);}
 else if(surface<6.5&&surface>5.5){relief=.68+.41*low+.18*grain;}
 else if(surface<7.5&&surface>6.5){float ripple=sin(uv.x*18.+uv.y*6.+4.*low);relief=.88+.16*low+.09*grain+.045*ripple;}
 else if(surface<8.5&&surface>7.5){relief=.88+.12*grain;spec=.27;}
 else if(surface<9.5&&surface>8.5){relief=.91+.11*grain;}
 else if(surface>9.5){glow=.60;spec=.07;}
 relief*=1.+(grain2-.5)*.11*fade;
 vec3 sun=normalize(vec3(-.72,.82,.39));float direct=max(dot(n,sun),0.);
 float bounced=.14*max(-n.y,0.)+.055;
 vec3 lit=amb+mix(vec3(.16,.18,.20),vec3(.88,.70,.48),daylight)*direct+vec3(bounced);
 for(int i=0;i<6;i++){vec3 d=lp[i]-pos;float l=length(d);lit+=lc[i]*power[i]*(.18+.82*max(dot(n,normalize(d)),0.))/(1.+l*l);}
 float sheen=pow(max(dot(n,normalize(sun+v)),0.),22.)*spec*(.25+.75*daylight);
 float contact=mix(.77,1.,smoothstep(.0,.45,max(pos.y,0.)))*(.93+.07*max(n.y,0.));
 vec3 base=max(vec3(.0),col*lit*tint*relief*contact+col*glow+sheen*vec3(1.,.89,.72));
 vec3 color=pow(base/(.87+base*.32),vec3(.4545));
 float fog=clamp(1.-exp(-dist*mix(.031,.018,daylight)),0.,.78);
 gl_FragColor=vec4(mix(color,sky,fog),1.);
}`;
