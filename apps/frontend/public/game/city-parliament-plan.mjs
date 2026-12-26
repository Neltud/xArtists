// Original semicircular assembly layout. Six ascending rows, two blocks of
// three benches; conservative world-aligned collision bounds match the
// rotated seat volumes. Central and peripheral promenade stay at floor level.
export function parliamentBenches(){
 const seats=[];
 for(let tier=0;tier<6;tier++)for(const side of [-1,1])for(let col=0;col<3;col++){
  const theta=side*[26,46,66][col]*Math.PI/180,r=6+tier*1.72,seatW=1.62,seatD=.92;
  const x=r*Math.sin(theta),z=-8.6+r*Math.cos(theta),h=.44+tier*.16;
  const c=Math.abs(Math.cos(theta)),s=Math.abs(Math.sin(theta));
  seats.push({kind:'assembly-bench',x,z,tier,theta,seatW,seatD,w:seatW*c+seatD*s,d:seatW*s+seatD*c,h,color:col});
 }
 return seats;
}
