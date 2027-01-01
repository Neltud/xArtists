import {materialColor} from './city-luxury.mjs';
import {residentForm} from './city-resident-form.mjs';
import {archivistExpression} from './city-archivist.mjs';
// Original procedural character mesh, articulated in local space.
// Low-detail NPCs and high-detail close actors share the same gait and proportions.
const TAU=Math.PI*2
const shade=(c,k)=>c.map(v=>Math.max(0,Math.min(1,v*k)))
export function gait(seconds,speed=0,phase=0){
 const s=Math.max(0,Math.min(1,Number.isFinite(speed)?speed:0)),t=(Number.isFinite(seconds)?seconds:0)*(6+3*s)+phase
 const wave=Math.sin(t),lift=Math.max(0,Math.cos(t))
 return {stride:wave*.23*s,lift:lift*.10*s,oppositeLift:Math.max(0,-Math.cos(t))*.10*s,bob:s*Math.abs(wave)*.028,arm:wave*.20*s}
}
// Smoothly blend listening/observation into the walk pose, without extra
// joints, triangles, per-actor timers or modifications of collision/locomotion.
export function idleAttention(gesture,speed,seconds,phase,sign){
 const s=Number.isFinite(speed)?Math.max(0,speed):1;
 const u=Math.max(0,Math.min(1,1-s/.25)),weight=u*u*(3-2*u);
 const wave=Math.sin((Number.isFinite(seconds)?seconds:0)*2.3+(Number.isFinite(phase)?phase:0));
 if(gesture==='sketch'){
  // Keep the existing held tablet pose and visibility contract.
  const active=s<.1?1:0;return {reach:active*(.12+.035*wave),forward:active*.21,height:active*(1.12-.811+.035*wave)};
 }
 if(sign!==1||gesture==='none')return {reach:0,forward:0,height:0};
 if(gesture==='listen')return {reach:weight*.027,forward:weight*(.045+.012*wave),height:weight*(.075+.012*wave)};
 return {reach:weight*(.12+.035*wave),forward:weight*.21,height:weight*((gesture==='observe'?1.285:1.12)-.811+.035*wave)};
}
// Per-vertex normals remove the angular appearance without increasing polygon count.
function smoothSurface(m,start,normals){if(normals.length)(m.normalOverrides??=[]).push({start,normals:new Float32Array(normals)})}
function oval(m,center,radii,color,segments,rings){
 const [x,y,z]=center,[rx,ry,rz]=radii,start=m.p.length,normals=[];
 const normal=p=>{const v=[(p[0]-x)/(rx*rx),(p[1]-y)/(ry*ry),(p[2]-z)/(rz*rz)],len=Math.hypot(...v)||1;return v.map(n=>n/len)};
 const tri=(a,b,c)=>{m.tri(a,b,c,color);normals.push(...normal(a),...normal(b),...normal(c))};
 const point=(j,i)=>{const a=j*Math.PI/rings,b=i*TAU/segments;return [x+rx*Math.sin(a)*Math.cos(b),y+ry*Math.cos(a),z+rz*Math.sin(a)*Math.sin(b)]}
 for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){
  const a=point(j,i),b=point(j+1,i),c=point(j+1,i+1),d=point(j,i+1)
  if(j===0)tri(a,c,b);else if(j===rings-1)tri(a,d,b);else{tri(a,c,b);tri(a,d,c)}
 }
 smoothSurface(m,start,normals)
}
// Elliptical sections form one continuous surface, rather than stacked ball joints.
function loft(m,rows,color,n){
 const start=m.p.length,positions=[],normals=[],buffer=[];
 const normal=(a,b)=>{const v=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],l=Math.hypot(...v)||1;return v.map(x=>x/l)};
 for(let j=0;j<rows.length;j++){
  const [x,y,z,rx,rz]=rows[j],A=rows[Math.max(0,j-1)],B=rows[Math.min(rows.length-1,j+1)];
  for(let i=0;i<n;i++){
   const t=i*TAU/n,c=Math.cos(t),s=Math.sin(t);
   positions.push([x+rx*c,y,z+rz*s]);
   normals.push(normal([B[0]-A[0]+(B[3]-A[3])*c,B[1]-A[1],B[2]-A[2]+(B[4]-A[4])*s],[-rx*s,0,rz*c]));
  }
 }
 const tri=(a,b,c)=>{m.tri(positions[a],positions[b],positions[c],color);buffer.push(...normals[a],...normals[b],...normals[c])};
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){
  const a=j*n+i,b=j*n+(i+1)%n;tri(a,a+n,b+n);tri(a,b+n,b);
 }
 smoothSurface(m,start,buffer);
}
export const avatarOutfits=Object.freeze(['future','vintage','astral','eagle','nocturne','solar']);
export const avatarOutfitKey='culture-city-avatar-outfit-v1';
export const normalizeAvatarOutfit=value=>avatarOutfits.includes(value)?value:'future';
const profiles=Object.freeze({
 nocturne:{hair:[.08,.09,.13],hairLevel:1.72,shoulder:.285,hem:.235,hemY:.72,depth:.165,base:[.10,.13,.20],trim:[.54,.80,.96]},
 solar:{hair:[.23,.16,.08],hairLevel:1.72,shoulder:.305,hem:.195,hemY:.88,depth:.18,base:[.77,.68,.48],trim:[.96,.79,.32]},
 eagle:{hair:[.20,.22,.29],hairLevel:1.75,shoulder:.277,hem:.198,hemY:.79,depth:.17,base:[.20,.225,.31],trim:[.78,.82,.91]},
 astral:{hair:[.065,.27,.29],hairLevel:1.75,shoulder:.277,hem:.219,hemY:.79,depth:.181,base:[.08,.41,.42],trim:[.87,.76,.98]},
 future:{hair:[.095,.079,.12],hairLevel:1.715,shoulder:.293,hem:.188,hemY:.86,depth:.17,base:[.20,.135,.35],trim:[.54,.92,.97]},
 vintage:{hair:[.23,.14,.10],hairLevel:1.72,shoulder:.266,hem:.227,hemY:.77,depth:.15,base:[.40,.23,.17],trim:[.94,.76,.49]},
 explorer:{hair:[.105,.075,.09],hairLevel:1.72,shoulder:.279,hem:.188,hemY:.86,depth:.158,base:[.32,.22,.48],trim:[.79,.65,.95]},
 curator:{hair:[.095,.071,.074],hairLevel:1.75,shoulder:.245,hem:.216,hemY:.77,depth:.139,base:[.13,.34,.31],trim:[.89,.74,.50]},
 visitor:{hair:[.20,.12,.08],hairLevel:1.695,shoulder:.263,hem:.181,hemY:.91,depth:.151},
 mystery:{hair:[.45,.49,.51],hairLevel:1.75,shoulder:.265,hem:.235,hemY:.72,depth:.158,base:[.105,.145,.19],trim:[.50,.75,.70]},
 architect:{hair:[.14,.11,.14],hairLevel:1.708,shoulder:.258,hem:.194,hemY:.84,depth:.15,base:[.35,.27,.39],trim:[.85,.79,.69]}
});
// Distances in local metres. The voice envelope only drives the aperture.
export function facePose(seconds,phase,gesture,mouth,reduced=false){
 const t=Number.isFinite(seconds)?seconds:0,seed=Number.isFinite(phase)?phase:0;
 const talk=Number.isFinite(mouth)?Math.min(1,Math.max(0,mouth)):0;
 if(reduced)return {blink:1,gaze:0,rise:0,brow:0,tilt:0,smile:0,jaw:0};
 const clock=t+seed*.7,cycle=((clock%4.8)+4.8)%4.8;
 const attentive=gesture==='listen',curious=gesture==='observe';
 const glance=Math.tanh(5*Math.sin(clock*1.52));
 return {
  blink:1-.95*Math.exp(-(((cycle-4.64)/.073)**2)),
  gaze:.0031*glance+.0006*Math.sin(13*clock),
  rise:.0012*Math.sin(2.4*clock),
  brow:(curious?.0036:attentive?.002:0)+talk*.0024+.0008*Math.sin(2.6*clock),
  tilt:curious?.0023:attentive?-.0016:.0005,
  smile:(attentive?.0036:curious?.0014:0)+talk*.0013,
  jaw:talk*.009
 };
}

// Only the tagged eye, eyebrow and lip vertices move. The skull, skin weights,
// foot placement and triangle count stay unchanged.
export function poseFeatures(points,ranges,pose){
 for(const {start,end,part,x,y} of ranges){
  for(let i=start;i<end;i+=3){
   const dx=points[i]-x;
   if(part==='eye'||part==='iris'){
    points[i+1]=y+(points[i+1]-y)*pose.blink;
    if(part==='iris'){
     points[i]+=pose.gaze;
     points[i+1]+=pose.rise*pose.blink;
     points[i+2]-=.011*Math.max(0,1-pose.blink*2);
    }
   }else if(part==='brow'){
    points[i+1]+=pose.brow+pose.tilt*Math.sign(x)*dx/.023;
   }else if(part==='lip'){
    points[i+1]+=pose.smile*Math.min(1,(dx/.027)**2)-pose.jaw*Math.max(0,1-(points[i+1]-y)/.005)*.48;
   }else if(part==='chin')points[i+1]-=pose.jaw;
  }
 }
}
export function characterMesh(m,{x,z,color,seconds=0,speed=0,phase=0,facing=0,detail=true,skin=[.70,.47,.34],ground=0,style='explorer',gesture='none',portraitAccent=false,bodyScale=null,form=null,speechMouth=0,expressive=false}){
 const mystery=style==='mystery';
 // Only the ordinary street fallback supplies a fictional resident form.
 form=mystery?null:residentForm(form?.index);
 if(form)style=form.outfit;
 const start=m.p.length,normalStart=m.normalOverrides?.length||0,n=detail?(mystery?18:12):6
 const face=mystery?archivistExpression(seconds):null;
 if(mystery)skin=materialColor(skin,'skin');
 const originalProfile=Object.hasOwn(profiles,style)?profiles[style]:profiles.visitor;
 const profile=form?{...originalProfile,shoulder:Math.max(.235,Math.min(.288,originalProfile.shoulder+form.shoulder)),hem:Math.max(.165,Math.min(.266,originalProfile.hem+form.hem)),depth:Math.max(.125,Math.min(.205,originalProfile.depth+form.depth))}:originalProfile;
 const faceWidth=mystery?.92:.95+.05*Math.sin(phase*2.7),eyeColor=[[.23,.36,.33],[.30,.20,.12],[.19,.25,.40],[.38,.29,.15]][Math.abs(Math.floor(phase*10))%4];
 const {stride:baseStride,lift,oppositeLift,arm:baseArm,bob:stepBob}=gait(seconds*(form?.cadence||1),speed,phase);
 const stride=baseStride*(form?.stride||1),arm=baseArm*(form?.arm||1);
 const idle=Math.max(0,Math.min(1,1-(Number.isFinite(speed)?Math.max(0,speed):1)/.25));
 const bob=stepBob+(detail?Math.sin(seconds*2.15+phase)*.006*idle*idle*(3-2*idle):0);
 const baseCloth=profile.base||shade(color,.74),baseTrim=profile.trim||shade(color,1.15);
 const cloth=mystery?materialColor([.19,.25,.30],'worsted'):portraitAccent?baseCloth.map((v,i)=>v*.38+color[i]*.62):baseCloth,trim=mystery?materialColor([.65,.53,.32],'metal'):portraitAccent?baseTrim.map((v,i)=>v*.65+color[i]*.35):baseTrim;
 const future=style==='future',vintage=style==='vintage',astral=style==='astral',eagle=style==='eagle';
 const pants=eagle?shade(cloth,.79):astral?shade(cloth,.86):vintage?[.22,.19,.175]:shade(cloth,.44),boots=eagle?[.30,.26,.23]:astral?shade(cloth,.81):vintage?[.21,.13,.09]:[.083,.076,.12],shirt=shade(cloth,.52),hair=form?.hairColor||profile.hair;
 const volume=(p,r,c,count=n,rings=detail?5:3)=>oval(m,p,r,c,count,rings);
 const torso=(sections,c,count=n)=>loft(m,sections.map(([y,rx,rz,z=0])=>[0,y+bob,z,rx,rz]),c,count);
 // Microfeatures use four-triangle curved patches instead of full invisible
 // back surfaces, preserving the original mobile/rig triangle budgets.
 const channels=m.faceChannels || (expressive&&detail?[]:null);
 const facePatch=(x,y,z,rx,ry,c,part=null)=>{
  if(channels&&part)channels.push({start:m.p.length,end:m.p.length+(mystery?90:36),part,x,y:part==='iris'?1.618+bob:y+bob});
  const center=[x,y+bob,z+.001],top=[x,y+bob+ry,z],right=[x+rx,y+bob,z-.002],bottom=[x,y+bob-ry,z],left=[x-rx,y+bob,z-.002];
  if(mystery){
   const rim=Array.from({length:10},(_,i)=>{const a=i*TAU/10, u=Math.cos(a),v=Math.sin(a);return [x+u*rx,y+bob+v*ry,z-.002-.003*Math.abs(u)]});
   for(let i=0;i<rim.length;i++)m.tri(center,rim[i],rim[(i+1)%rim.length],c);
  }else{
   m.tri(center,right,top,c);m.tri(center,top,left,c);m.tri(center,left,bottom,c);m.tri(center,bottom,right,c);
  }
 };
 torso([[.79,.135,.088],[.85,.187,.12],[.99,.179,.121],[1.026,.08,.063]],pants);
 torso([[profile.hemY,.16,.12],[profile.hemY+.04,profile.hem,.134],[1.08,.191,.133],
  [1.25,profile.shoulder-.032,profile.depth],[1.335,profile.shoulder,.127],
  [1.409,.141,.097],[1.427,.087,.069]],cloth);
 torso([[1.397,.081,.071],[1.51,.069,.061]],skin);
 // Chin, cheekbones, temples and forehead form a shaped anatomical head.
 torso([[1.465,.052*faceWidth,.059,.022],[1.50,(mystery?.074:.085)*faceWidth,.091,.015],[1.545,.108*faceWidth,.105,.006],
  [1.58,.124*faceWidth,.123],[1.622,.130*faceWidth,.126,-.002],[1.657,.132*faceWidth,.13,-.003],
  [1.725,.118*faceWidth,.113,-.007],[1.778,.073,.073,-.015],[1.791,.009,.009,-.018]],skin,n);
 const h=profile.hairLevel;
 if(astral){
  // Plush cap follows the head, keeping the wearer's face exposed.
  torso([[1.46,.086,.081,-.027],[1.535,.145,.114,-.037],[1.66,.163,.136,-.038],
   [1.745,.151,.142,-.034],[1.814,.111,.094,-.032],[1.852,.020,.025,-.027]],cloth);
  for(const sign of [-1,1]){
   const y=sign===1?0:.018;
   loft(m,[[sign*.109,1.76+bob,-.028,.051,.035],
     [sign*.155,1.856+bob,-.036,.047,.03],
     [sign*.191,1.951-y+bob,-.046,.019,.017],
     [sign*.185,1.971-y+bob,-.045,.004,.004]],cloth,detail?8:5);
   m.tri([sign*.128,1.809+bob,-.002],[sign*.192,1.916-y+bob,-.026],[sign*.180,1.821+bob,-.002],[.96,.68,.56]);
  }
 }else if(eagle){
  const silver=[.83,.80,.72],amber=[.90,.66,.30],shadow=[.44,.32,.20];
  // Hawk-like costume hood: the wearer's face stays visible beneath the beak.
  torso([[1.46,.079,.084,-.041],[1.525,.134,.116,-.036],[1.641,.165,.141,-.041],
   [1.745,.165,.154,-.014],[1.819,.119,.101,-.017],[1.852,.015,.023,-.026]],silver);
  const L=[-.073,1.76+bob,.125],R=[.073,1.76+bob,.125],tip=[0,1.718+bob,.241],hook=[0,1.675+bob,.177];
  m.tri(L,tip,R,amber);
  m.tri(tip,hook,R,shadow);
  m.tri(L,hook,tip,shade(amber,.79));
  for(const s of [-1,1])m.tri([s*.051,1.78+bob,.115],[s*.128,1.788+bob,.076],[s*.092,1.743+bob,.109],[.20,.20,.27]);
 }else if(mystery){
  torso([[1.675,.113,.095,-.021],[1.705,.127,.121,-.010],[1.741,.137,.129,-.018],[1.78,.118,.123,-.028],[1.816,.073,.080,-.043],[1.827,.012,.018,-.058]],materialColor([.37,.38,.39],'worsted'));
  if(detail)for(let k=0;k<11;k++){
   const x=(k-5)*.018,y=1.768+Math.sin(k*.54)*.018;
   m.tri([x,y+bob,.088],[x+.013,y+.014+bob,.079],[x+.035,y-.061+bob,.107],shade(hair,.74+(k%4)*.061));
  }
 }else if(form){
  const hairN=detail?10:6;
  const cap=()=>torso([[1.675,.113,.092,-.026],[1.718,.122,.113,-.020],[1.759,.103,.106,-.025],[1.793,.046,.048,-.034],[1.804,.006,.007,-.035]],hair,hairN);
  switch(form.hair){
   case 'close':cap();break;
   case 'shaved':torso([[1.711,.116,.107,-.014],[1.758,.075,.077,-.017],[1.789,.008,.009,-.019]],shade(hair,.83),hairN);break;
   case 'swept':cap();loft(m,[[-.067,1.730+bob,-.011,.052,.084],[-.054,1.792+bob,-.013,.080,.098],[.033,1.829+bob,-.014,.077,.062],[.106,1.793+bob,-.017,.026,.022]],hair,hairN);break;
   case 'bob':torso([[1.49,.100,.071,-.055],[1.54,.148,.115,-.047],[1.675,.147,.130,-.037],[1.760,.116,.117,-.025],[1.805,.028,.037,-.023]],hair,hairN);for(const s of [-1,1])loft(m,[[s*.115,1.484+bob,-.015,.035,.057],[s*.128,1.57+bob,-.018,.034,.072],[s*.103,1.69+bob,-.017,.046,.069]],hair,hairN);break;
   case 'crest':cap();loft(m,[[0,1.73+bob,-.009,.070,.080],[0,1.819+bob,-.018,.065,.094],[0,1.863+bob,-.038,.033,.066],[0,1.875+bob,-.050,.005,.015]],hair,hairN);break;
   case 'braid':cap();loft(m,[[0,1.70+bob,-.107,.046,.052],[-.03,1.57+bob,-.136,.045,.045],[-.06,1.43+bob,-.135,.038,.036],[-.105,1.31+bob,-.116,.024,.026],[-.123,1.27+bob,-.111,.008,.008]],hair,hairN);if(detail)for(let k=0;k<4;k++)volume([-.03-k*.021,1.59-k*.07+bob,-.139],[.037-k*.004,.038,.035],shade(hair,.83+(k%2)*.22),6,3);break;
   case 'waves':cap();for(const [x,y,z,rx,ry,rz] of [[-.105,1.72,-.030,.051,.080,.078],[.10,1.73,-.032,.053,.079,.075],[-.07,1.795,-.025,.057,.044,.089],[.051,1.81,-.038,.063,.049,.075]])volume([x,y+bob,z],[rx,ry,rz],hair,detail?8:6,detail?4:3);break;
   case 'bun':cap();volume([0,1.754+bob,-.151],[.073,.076,.073],hair,detail?10:6,detail?4:3);break;
  }
 }else torso([[h-.062,.105,.080,-.046],[h-.011,.137,.116,-.021],[h+.032,.125,.129,-.017],
  [h+.079,.086,.092,-.031],[h+.103,.009,.011,-.043]],hair);
 // Collar and front seam are fitted to the jacket rather than hovering plates.
 torso([[1.357,.106,.091],[1.412,.095,.082],[1.44,.092,.076]],shirt);
 if(detail){
  const blinking=((seconds+phase*.70)%4.8+4.8)%4.8,open=expressive&&!face?1:face?face.blink:blinking>4.57?.13+Math.abs(blinking-4.68)*6:1;
  for(const sign of [-1,1]){
   if(!astral&&!eagle){
    volume([sign*.126*faceWidth,1.59+bob,-.015],[.018,.039,.022],skin,6,3);
    facePatch(sign*.136*faceWidth,1.593,.006,.007,.019,shade(skin,.69));
    m.tri([0,1.397+bob,.103],[sign*.123,1.353+bob,.114],[sign*.053,1.235+bob,.161],shade(cloth,1.34));
    m.tri([sign*.123,1.353+bob,.116],[sign*.091,1.323+bob,.148],[sign*.053,1.235+bob,.163],trim);
   }
   const ex=sign*.050*faceWidth;
   // Recessed orbital shapes, eyelids, iris, pupil and a small corneal catchlight.
   facePatch(ex,1.619,.127,mystery?.024:.030,mystery?.011:.015,shade(skin,.84));
   facePatch(ex,1.618,.130,mystery?.019:.024,(mystery?.0085:.0105)*open,mystery?[.81,.78,.73]:[.89,.86,.81],'eye');
   if(open>.45){
    const aim=ex+(face?.gaze||0);
    facePatch(aim,1.618,.134,.0084,.0084*open,mystery?[.20,.31,.32]:eyeColor,'iris');
    facePatch(aim,1.618,.137,.0042,.0042,[.025,.027,.029],'iris');
    facePatch(aim-.002,1.621,.140,.0019,.0019,[.99,.98,.92],'iris');
   }
   facePatch(ex,1.638+(face?.brow||0),.125,.023,.0046,shade(hair,mystery?.68:1.09),'brow');
  }
  volume([0,1.592+bob,.126],[.016,.031,.023],skin,6,3);
  volume([0,1.565+bob,.145],[.021,.014,.019],shade(skin,1.045),6,3);
  for(const sign of [-1,1])facePatch(sign*.014,1.556,.154,.005,.0035,shade(skin,.52));
  const lip=shade(skin,.73),talking=Number.isFinite(speechMouth)?Math.max(0,Math.min(1,speechMouth)):0;
  if(talking>.01){
   // Approximate open mouth on this procedural facial surface only. No
   // claim of phoneme-perfect rigging; source art and body remain untouched.
   const open=.004+talking*.012;
   facePatch(0,1.526-open*.22,.118,.026,open,shade(skin,.30));
   facePatch(0,1.526+open*.72,.120,.029,.0038,lip);
   facePatch(0,1.526-open*.94,.120,.026,.0044,shade(skin,.86));
  }else facePatch(0,1.526,.116,.028,face?.mouth||.0046,lip,'lip');
  if(mystery){
   facePatch(0,1.519,.113,.023,.006,[.43,.34,.30]);
   for(const side of [-1,1]){
    facePatch(side*.055,1.591,.116,.016,.005,shade(skin,.89));
    facePatch(side*.053,1.607,.121,.024,.002,shade(skin,.76));
    facePatch(side*.091,1.556,.096,.008,.013,[.47,.38,.32]);
   }
  }
  if(talking<=.01)facePatch(0,1.519,.116,.022,.0045,shade(skin,.91),'chin');
  if(!astral&&!eagle&&!mystery&&!form)for(let i=0;i<9;i++){
   const a=(i-4)*.24,px=Math.sin(a)*.091;
   m.tri([px,profile.hairLevel+.065+bob,.027],[px+.008,profile.hairLevel+.043+bob,.074],[px+.014,profile.hairLevel+.005+bob,.086],shade(hair,.87+(i%3)*.10));
  }
  if(!astral&&!eagle){m.box(0,profile.hemY+.06+bob,.133,.012,1.23-profile.hemY,.012,shirt);m.box(.126,1.23+bob,.131,.045,.055,.025,trim);}

 }
 // The back is the player's most common view. Silhouette and fittings
 // distinguish the two outfits even when the low-detail model is used.
 const P=(x,y,z)=>[x,y+bob,z];
 if(mystery){
  const lining=materialColor([.23,.29,.34],'worsted'), seam=materialColor([.35,.41,.42],'worsted');
  torso([[.49,.192,.135,-.034],[.63,.233,.141,-.031],[.82,.224,.141,-.024],[1.08,.191,.132,-.010]],cloth);
  for(const side of [-1,1]){
   const X=(x,y,z)=>P(side*x,y,z);
   m.quad(X(.09,1.405,.070),X(.168,1.333,.111),X(.075,1.10,.164),X(.030,1.288,.174),lining);
   m.quad(X(.037,1.273,.176),X(.054,1.276,.176),X(.030,.65,.131),X(.019,.65,.133),seam);
   m.quad(X(.205,.816,.061),X(.102,.846,.138),X(.098,.873,.139),X(.210,.845,.060),lining);
   if(detail)for(let k=0;k<9;k++){
    const y=.73+k*.039;
    m.tri(X(.019,y,.142),X(.028,y+.009,.144),X(.020,y+.015,.144),seam);
   }
  }
  m.box(-.111,1.239+bob,.157,.029,.037,.014,trim);
  m.quad(P(-.133,1.281,.170),P(-.092,1.281,.170),P(-.098,1.293,.170),P(-.128,1.293,.170),trim);
 }else if(future){
  for(const side of [-1,1]){
   const X=(x,y,z)=>P(x*side,y,z);
   m.quad(X(.104,1.342,-.145),X(.134,1.325,-.143),X(-.086,1.150,-.148),X(-.111,1.165,-.143),trim);
   const accent=shade(cloth,1.53);
   m.quad(X(.155,1.337,.118),X(.236,1.314,.095),X(.190,1.250,.139),X(.119,1.278,.156),accent);
   m.quad(X(.147,1.269,.144),X(.183,1.255,.143),X(.119,1.193,.153),X(.098,1.205,.161),trim);
  }
  m.box(0,1.07+bob,-.14,.058,.07,.045,shade(cloth,1.58));
  m.box(0,1.084+bob,-.168,.041,.04,.019,trim);
 }else if(vintage){
  const leather=[.23,.126,.085],lining=[.26,.14,.10];
  m.quad(P(-.101,1.385,.106),P(-.168,1.31,.12),P(-.052,1.146,.155),P(-.034,1.279,.152),shade(cloth,1.34));
  m.quad(P(.10,1.385,.106),P(.171,1.31,.12),P(.059,1.155,.155),P(.036,1.281,.152),shade(cloth,.72));
  m.quad(P(-.182,1.02,-.075),P(.182,1.02,-.075),P(.193,1.069,-.101),P(-.193,1.069,-.101),leather);
  m.box(0,1.018+bob,-.111,.079,.057,.043,trim);
  for(const side of [-1,1]){
   m.quad(P(side*.174,.89,.091),P(side*.072,.905,.138),P(side*.075,.931,.138),P(side*.171,.917,.097),lining);
   for(const y of detail?[.93,1.03,1.13]:[.94,1.075])volume([side*.055,y+bob,.132],[.014,.016,.009],trim,5,3);
  }
 }else if(astral){
  const cream=[.99,.84,.59],deep=[.055,.27,.32];
  volume([0,1.122+bob,.12],[.142,.232,.074],cream,detail?10:6,detail?5:3);
  m.quad(P(0,1.28,.179),P(.044,1.212,.199),P(0,1.146,.202),P(-.044,1.212,.199),deep);
  // Broad tail still fits safely through the existing collision capsule.
  loft(m,[[0,.824+bob,-.11,.072,.062],[.039,.84+bob,-.22,.089,.129],
   [.083,.928+bob,-.306,.083,.176],[.104,1.007+bob,-.371,.053,.141]],deep,detail?9:6);
  loft(m,[[.104,1.006+bob,-.371,.053,.141],[.124,1.035+bob,-.397,.047,.100],
   [.142,1.072+bob,-.417,.031,.062],[.141,1.095+bob,-.402,.005,.012]],trim,detail?9:6);
 }else if(eagle){
  const plume=[.34,.38,.50],silver=[.75,.79,.87],slate=[.14,.16,.24];
  // Folded cloth wings are a cosmetic mantle, not a movement or collision change.
  for(const side of [-1,1]){
   const W=(x,y,z)=>P(side*x,y,z);
   const feather=(a,b,c,color)=>side===1?m.tri(a,b,c,color):m.tri(a,c,b,color);
   const wingQuad=(a,b,c,d,color)=>{feather(a,b,c,color);feather(a,c,d,color)};
   wingQuad(W(.066,1.389,-.099),W(.280,1.338,-.082),W(.356,1.072,-.176),W(.120,.974,-.185),plume);
   for(let i=0;i<5;i++){
    const x=.127+i*.046,y=1.255-i*.024;
    const a=W(x,y,-.151),b=W(x+.07,y-.028,-.135),c=W(x+.048,y-.36,-.229),d=W(x+.003,y-.286,-.211);
    wingQuad(a,b,c,d,i%2?plume:slate);
    feather(W(x+.006,y-.212,-.196),W(x+.056,y-.248,-.198),c,silver);
   }
   feather(W(.085,1.39,.103),W(.124,1.227,.153),W(.230,1.324,.118),silver);
   feather(W(.131,1.247,.15),W(.187,1.175,.137),W(.226,1.27,.125),plume);
  }
  for(const side of [-1,0,1]){
   const x=side*.073;
   m.quad(P(x-.035,.866,-.14),P(x+.037,.866,-.14),P(x+.042,.66,-.226),P(x-.035,.635,-.233),side===0?silver:plume);
  }
 }else if(style==='nocturne'){
  // Tailored long coat, split rear panels and reflective geometric piping.
  for(const side of [-1,1]){
   const X=(x,y,z)=>P(x*side,y,z);
   m.quad(X(.045,1.04,-.133),X(.204,1.04,-.115),X(.242,.65,-.148),X(.035,.68,-.168),shade(cloth,.85));
   m.quad(X(.048,1.04,-.138),X(.068,1.04,-.139),X(.057,.69,-.172),X(.038,.69,-.171),trim);
   m.tri(X(.09,1.40,.11),X(.21,1.29,.12),X(.065,1.15,.167),shade(cloth,1.6));
   m.quad(X(.08,1.28,-.152),X(.17,1.30,-.128),X(.15,1.24,-.141),X(.07,1.22,-.159),trim);
  }
 }else if(style==='solar'){
  // Ivory technical jacket with sculpted shoulder panels and bronze sun motif.
  for(const side of [-1,1]){
   const X=(x,y,z)=>P(x*side,y,z);
   m.quad(X(.12,1.39,.10),X(.30,1.34,.075),X(.28,1.25,.12),X(.12,1.27,.174),shade(cloth,1.18));
   m.quad(X(.10,1.32,-.15),X(.25,1.32,-.09),X(.22,1.25,-.13),X(.09,1.25,-.17),trim);
  }
  const center=P(0,1.19,-.173),n=detail?12:6;
  for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n;m.tri(center,P(Math.cos(a)*.075,1.19+Math.sin(a)*.075,-.174),P(Math.cos(b)*.075,1.19+Math.sin(b)*.075,-.174),trim)}
 }else{
  for(const side of [-1,1]){
   const X=(x,y,z)=>P(x*side,y,z);
   m.quad(X(.104,1.340,-.136),X(.134,1.323,-.134),X(-.086,1.150,-.148),X(-.111,1.165,-.143),trim);
  }
 }
 // Independent clothing constructions are visible from the back and profile,
 // not just a tint or a decal on the same jacket. Player costumes stay intact.
 if(form){
  if(style==='curator'){
   torso([[.60,.188,.107],[.67,.226,.134],[.79,.215,.132]],shade(cloth,.87),detail?10:6);
   for(const side of [-1,1])m.quad(P(side*.035,.80,-.134),P(side*.168,.80,-.120),P(side*.181,.61,-.098),P(side*.024,.61,-.113),shade(cloth,.79));
   m.quad(P(-.12,.91,.142),P(.12,.91,.142),P(.12,.86,.143),P(-.12,.86,.143),trim);
  }else if(style==='architect'){
   const strap=shade(trim,.66),leather=shade(cloth,.56);
   m.quad(P(-.175,1.34,.116),P(-.134,1.36,.119),P(.139,.91,.142),P(.102,.89,.147),strap);
   m.quad(P(-.175,1.34,-.112),P(-.134,1.36,-.117),P(.139,.91,-.129),P(.102,.89,-.139),strap);
   m.box(.160,.82+bob,.113,.115,.22,.11,leather);
   m.box(.160,.996+bob,.171,.098,.037,.021,trim);
  }else if(style==='visitor'){
   torso([[.91,.163,.117],[.958,.192,.133],[1.015,.183,.131]],shade(cloth,.71),detail?10:6);
   for(const side of [-1,1])m.quad(P(side*.055,1.29,.155),P(side*.128,1.32,.132),P(side*.152,1.135,.143),P(side*.061,1.115,.151),shade(cloth,1.19));
  }else if(style==='explorer'){
   torso([[.91,.163,.117],[.95,.190,.13],[.98,.181,.126]],shade(cloth,.58),detail?10:6);
   for(const side of [-1,1]){m.quad(P(side*.073,1.31,-.144),P(side*.157,1.33,-.123),P(side*.125,1.08,-.138),P(side*.048,1.07,-.147),shade(cloth,1.28));m.box(side*.10,.97+bob,.137,.085,.075,.025,shade(cloth,.62));}
  }
 }
 for(const sign of [-1,1]){
  const offset=sign*stride,stepLift=sign===1?lift:oppositeLift;
  loft(m,[[sign*.125,.122+stepLift,offset,.063,.071],[sign*.13,.45+stepLift*.45,offset*.58,.078,.087],
   [sign*.125,.65+bob*.65,offset*.20,.096,.092],[sign*.125,.86+bob,0,.112,.105]],pants,n);
  const toe=offset+.048,k=astral||eagle?1.18:1;
  loft(m,[[sign*.13,.027+stepLift,toe,.091*k,.138*k],[sign*.13,.052+stepLift,toe,.096*k,.145*k],
   [sign*.13,.109+stepLift,offset+.024,.082*k,.114*k],[sign*.13,.177+stepLift,offset,.059,.069]],boots,detail?10:6);
  if(astral||eagle){
   for(const toeX of [-.048,0,.048])m.box(sign*.13+toeX,.045+stepLift,toe+.14,.023,.023,.042,eagle?[.87,.66,.35]:[.91,.73,.60]);
  }else if(detail)m.box(sign*.13,.042+stepLift,toe+.135,.09,.024,.021,shade(trim,.66));
  const attention=idleAttention(gesture,speed,seconds,phase,sign);
  const shoulder=profile.shoulder,elbow=sign*(shoulder+.056),wrist=sign*(shoulder+.033-attention.reach),dz=-sign*arm+attention.forward;
  const handY=.811+attention.height;
  loft(m,[[wrist,handY+.043+bob,dz,.054,.054],[elbow,1.078+bob,dz*.43,.068,.071],
   [sign*(shoulder-.011),1.252+bob,dz*.12,.087,.088],[sign*(shoulder-(mystery?.032:.01)),1.338+bob,0,.078,.076],
   ...(mystery?[[sign*(shoulder-.096),1.369+bob,0,.067,.067]]:[])],cloth,n);
  if(detail||future||vintage)loft(m,[[wrist,handY+.033+bob,dz,.054,.055],[wrist,handY+.070+bob,dz*.98,.057,.058]],future?trim:shirt,detail?8:5);
  volume([wrist+sign*.003,handY+bob,dz],astral||eagle?[.065,.067,.064]:[.045,.062,.047],astral||eagle?boots:skin,detail?8:5,3);
 }
 if(speed<.1&&gesture==='sketch'){
  // Small artist tablet, carried between raised hands.
  m.box(0,1.095+bob,.245,.31,.025,.18,[.30,.34,.39]);
  m.box(0,1.122+bob,.245,.265,.009,.145,[.68,.87,.82]);
 }
 if(channels&&expressive)poseFeatures(m.p,channels,facePose(seconds,phase,gesture,speechMouth));
 const co=Math.cos(facing),si=Math.sin(facing)
 const requestedScale=form?.scale||bodyScale;
 const scaled=Array.isArray(requestedScale)&&requestedScale.length===3&&requestedScale.every(v=>Number.isFinite(v)&&v>=.86&&v<=1.12);
 const [sx,sy,sz]=scaled?requestedScale:[1,1,1];
 const headScales=y=>{if(!form||y<1.46+bob)return null;const t=Math.max(0,Math.min(1,(y-bob-1.46)/.15));return [form.headWidth*(form.jaw+(1-form.jaw)*t),form.headHeight,form.headDepth]};
 for(const item of (m.normalOverrides||[]).slice(normalStart))for(let i=0;i<item.normals.length;i+=3){
  let dx=item.normals[i],dy=item.normals[i+1],dz=item.normals[i+2];
  const hs=headScales(m.p[item.start+i+1]);
  if(scaled||hs){dx/=sx*(hs?.[0]||1);dy/=sy*(hs?.[1]||1);dz/=sz*(hs?.[2]||1);const l=Math.hypot(dx,dy,dz)||1;dx/=l;dy/=l;dz/=l;item.normals[i+1]=dy}
  item.normals[i]=dx*co+dz*si;item.normals[i+2]=dz*co-dx*si
 }
 for(let i=start;i<m.p.length;i+=3){const hs=headScales(m.p[i+1]),dx=m.p[i]*sx*(hs?.[0]||1),dz=m.p[i+2]*sz*(hs?.[2]||1),y=hs?1.46+bob+(m.p[i+1]-1.46-bob)*hs[1]:m.p[i+1];m.p[i]=x+dx*co+dz*si;m.p[i+1]=ground+y*sy;m.p[i+2]=z-dx*si+dz*co}
 return (m.p.length-start)/9
}
// Ground contact disc is an approximation, not a ray-traced shadow.
// Only close actors use it; no collisions or physics are introduced.
export function contactShadow(m,x,z,ground,color,r=.40){
 const center=[x,ground+.006,z],n=12
 for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n;m.tri(center,[x+Math.cos(b)*r,center[1],z+Math.sin(b)*r*.64],[x+Math.cos(a)*r,center[1],z+Math.sin(a)*r*.64],color)}
}
