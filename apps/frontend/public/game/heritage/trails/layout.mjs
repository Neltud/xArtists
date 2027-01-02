export function terrainLayout(andes){
 let seed=andes?311:907;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 // Keep placement identical to the original scene after its 256² grain map.
 for(let i=0;i<256*256;i++)random();
 const masonry=[],grass=[],peaks=[],leaves=[],trunks=[];
 const stone=andes?0x928e80:0xb78a67;
 function block(x,y,z,w,h,d,color=stone,angle=0){
  masonry.push([x,y,z,w,h,d,color,angle]);
 }
 // The central promenade is clear of solid scenery throughout the playable bounds.
 for(let i=-13;i<14;i++)for(let j=-2;j<2;j++)
  block(j*1.65+.825,-.095,-i*1.65,1.62,.21+random()*.018,1.62,andes?0xa9a48c:0xdbb685);
 function pyramid(x,z,size,levels){
  for(let i=0;i<levels;i++){
   const w=size-3*i,y=i*2.35;
   block(x,y+1,z,w,2,w);
   block(x,y+2.12,z,w+.45,.26,w+.45,0x88573f);
   for(let j=0;j<4;j++)block(x,y+.3+j*.58,z+w/2+.92-j*.4,5,.61,1.9,0xc79973);
   for(let j=0;j<Math.floor(w/2);j++)block(x-w/2+1+j*2,y+1.62,z+w/2,1.94,.45,.22,0xddb78c);
  }
 }
 if(!andes){
  pyramid(0,-46,36,9);
  for(const sign of [-1,1])for(const z of [-14,6,26])pyramid(sign*26,z,16,4);
 }else{
  // Interlocking courses along three folded terraces.
  for(let tier=0;tier<3;tier++)for(let i=-4;i<4;i++){
   const a=i%2===0?1:-1,angle=Math.atan2(4*a,9);
   for(let row=0;row<3;row++){
    const count=row+3,w=Math.hypot(9,4)/count;
    for(let k=0;k<count;k++){
     const t=(k+.5)/count;
     block((i+t)*9,tier*3.75+row*1.25+.62,-24-tier*4+a*(2-t*4),
      w-.035,1.24,2.1,stone,angle);
    }
   }
  }
  for(const sign of [-1,1])for(let i=-8;i<=8;i++)for(let row=0;row<2;row++)
   block(sign*(17+Math.cos(i)),row*1.22+.61,i*2.6,2.1,1.21,2.62);
 }
 // The plaza frames the walking area without blocking a route.
 const jade=andes?0x2d7571:0x168581,red=andes?0x90352b:0xab3e27,gold=0xe1aa45;
 function frieze(x,y,z,n){
  block(x,y,z,n*.54+.24,.82,.22,red);
  for(let j=0;j<n;j++){
   const u=x+(j-(n-1)/2)*.54;
   block(u,y,z+.13,.45,.58,.08,j%2?jade:0xe9cb92);
   block(u,y,z+.19,.24,.31,.06,j%2?gold:red);
  }
  for(const sign of [-1,1])block(x,y+sign*.47,z,n*.54+.42,.12,.43,0xe5c696);
 }
 if(!andes){
  // Stair edges and painted panels stepped back at each level.
  for(let level=0;level<9;level++){
   const width=36-level*3,z=-46+width/2;
   for(const side of [-1,1]){
    for(let i=0;i<6;i++)block(side*2.83,level*2.35+.3+i*.39,z+1.55-i*.25,.55,.68,1.1,0x854431);
    const count=Math.floor((width/2-3.85)/.54);
    if(count>1)frieze(side*width*.25+side*1.6,level*2.35+.86,z+.14,count);
   }
  }
  for(const side of [-1,1]){
   block(side*3.1,22.7,-46,2.4,3.3,6,0xb45639);
   block(side*1.9,22.7,-43,.48,3.4,.62,jade);
  }
  block(0,24.45,-46,9.6,.6,6.6,0x70372b);
  frieze(0,24.9,-42.6,16);
 }else{
  // Layered lintels, narrow niches and a high lookout on the upper terrace.
  for(let row=0;row<8;row++){
   for(const side of [-1,1]){
    block(side*(3-row*.09),row*.68+.34,-20.3,2.6,.66,1.45,0x857867);
   }
  }
  block(0,5.78,-20.3,8.5,.72,1.7,0xb09d7c);
  block(0,6.34,-20.3,9,.44,1.86,0x665f55);
  for(let j=-3;j<=3;j++){
   block(j*1.1,5.79,-19.42,.46,.39,.09,0x5d5141);
   block(j*1.1,5.79,-19.35,.22,.21,.08,gold);
  }
  for(let j=0;j<20;j++){
   const angle=j*Math.PI/10;
   for(let level=0;level<5;level++){
    if(level>2&&j%3===0)continue;
    block(9+Math.sin(angle)*4,11.67+level*.85,-33+Math.cos(angle)*4,1.29,.83,1,0x80766b,angle);
   }
  }
 }
 for(const side of [-1,1]){
  for(let i=0;i<6;i++){
   const x=side*15.3,z=16-i*6.4;
   block(x,.25,z,1.8,.52,1.72);
   block(x,.67,z,1.48,.35,1.44,0xd1ae78);
   for(let k=0;k<6;k++)block(x,1.1+k*.52,z,1.05,.51,1.06,andes?0x867969:k%2?red:0xbc5a37);
   block(x,4.14,z,1.4,.46,1.4,0xd2ac7a);
   block(x,4.52,z,1.72,.31,1.72,andes?0x66564c:jade);
   for(const sign of [-1,1])block(x,2.36,z+sign*.54,.36,2.66,.08,andes?red:jade);
   for(let j=0;j<4;j++)block(x,1.55+j*.53,z+.61,.23,.23,.09,gold);
  }
  // Lit stone pedestals at the end of the central causeway.
  for(const z of [-19.6,20.2]){
   const x=side*5.7;
   for(let k=0;k<5;k++)block(x,.24+k*.48,z,1.8-k*.19,.47,1.8-k*.19);
   block(x,2.55,z,1.48,.32,1.48,red);
   block(x,2.88,z,1.05,.35,1.05,gold);
   block(x,3.2,z,.66,.3,.66,0xffdb91);
  }
 }
 for(let i=0;i<96;i++){

  const a=i*2*Math.PI/96,r=79+random()*33,h=(andes?26:14)*(1+random());
  peaks.push([r*Math.cos(a),-2,r*Math.sin(a),20+random()*25,h,28,andes?0x4d635b:0x9b7058,a]);
 }
 for(let i=0;i<2200;i++){
  const x=(random()<.5?-1:1)*(3.6+random()*13),z=random()*41-20;
  grass.push([x,.07,z,.04+random()*.08,.14+random()*.32,.04,andes?0x9fa34e:0xb8a054,random()*6,random()-.5]);
 }
 for(let i=0;i<58;i++){
  const x=(random()<.5?-1:1)*(16+random()*18),z=random()*46-22,h=2+random()*5;
  trunks.push([x,h/2,z,.24,h,.24,0x664938]);
  for(let j=0;j<6;j++)leaves.push([x+random()*2-1,h+random()*2-1,z+random()*2-1,1.4,andes?2.4:1,1.4,andes?0x466344:0x65743c,random()*6]);
 }
 const plants=[];
 for(let i=0;i<85;i++){
  const x=(random()>.5?1:-1)*(4+random()*10),z=random()*36-18;
  for(let j=0;j<9;j++){
   const a=j*2.4,h=.26+random()*.42;
   plants.push([x+.14*Math.cos(a),h*.35,z+.14*Math.sin(a),.075,h,.075,
    andes?(j===0?0xffba39:0x83913d):0x42796a,-a,.4+random()*.75]);
  }
 }
 return {plants,masonry,grass,peaks,trunks,leaves,seed};
}
