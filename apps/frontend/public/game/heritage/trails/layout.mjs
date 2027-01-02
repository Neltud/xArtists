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
 for(let i=0;i<96;i++){
  const a=i*2*Math.PI/96,r=79+random()*33,h=(andes?38:14)*(1+random());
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
 return {masonry,grass,peaks,trunks,leaves,seed};
}
