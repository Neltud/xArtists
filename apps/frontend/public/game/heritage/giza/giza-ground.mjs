// Triangle-exact height for the existing RGE/SRTM mesh's chosen diagonal.
// a=(i,j), b=(i+1,j), c=(i,j+1), d=(i+1,j+1); triangles a,c,b and b,c,d.
export function triangleGround(t,x,z,datum=0){
 if(!t||![x,z,datum,t.xmin,t.zmin,t.spacing].every(Number.isFinite)||t.spacing<=0||!Number.isInteger(t.nx)||!Number.isInteger(t.nz)||t.nx<2||t.nz<2)return NaN;
 const ix=Math.max(0,Math.min(t.nx-1.00001,(x-t.xmin)/t.spacing)),iz=Math.max(0,Math.min(t.nz-1.00001,(z-t.zmin)/t.spacing));const i=Math.floor(ix),j=Math.floor(iz),a=ix-i,b=iz-j,e=(i,j)=>t.elevation[j*t.nx+i]-datum;
 return a+b<=1?e(i,j)*(1-a-b)+e(i+1,j)*a+e(i,j+1)*b:e(i+1,j)*(1-b)+e(i,j+1)*(1-a)+e(i+1,j+1)*(a+b-1)
}
