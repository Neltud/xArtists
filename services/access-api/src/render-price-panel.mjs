import {deflateSync} from 'node:zlib';

const W=512,H=256,BYTES=W*3+1;
const allowed=new Set(['BTC','ETH','EGLD']);
const font={
 A:'0E11111F111111',B:'1E11111E11111E',C:'0E11101010110E',D:'1E11111111111E',
 E:'1F10101E10101F',F:'1F10101E101010',G:'0E11101711110F',H:'1111111F111111',
 I:'1F04040404041F',J:'1F02020202120C',K:'11121418141211',L:'1010101010101F',
 M:'111B1515111111',N:'11191513111111',O:'0E11111111110E',P:'1E11111E101010',
 Q:'0E11111115120D',R:'1E11111E141211',S:'0F10100E01011E',T:'1F040404040404',
 U:'1111111111110E',V:'11111111110A04',W:'1111111515150A',X:'11110A040A1111',
 Y:'11110A04040404',Z:'1F01020408101F',
 '0':'0E11131519110E','1':'040C040404040E','2':'0E11010204081F','3':'1E01010E01011E',
 '4':'02060A121F0202','5':'1F101E0101110E','6':'0608101E11110E','7':'1F010204080808',
 '8':'0E11110E11110E','9':'0E11110F01020C','.':'00000000000C0C',':':'000C0C000C0C00',
 '/':'01010204081010',' ':'00000000000000','-':'0000001F000000'
};
const rows=Object.fromEntries(Object.entries(font).map(([k,v])=>[k,v.match(/../g).map(s=>parseInt(s,16))]));
const sig=Buffer.from([137,80,78,71,13,10,26,10]);
const crcTable=Uint32Array.from({length:256},(_,i)=>{
 for(let q=0;q<8;q++)i=i&1?(0xedb88320^(i>>>1))>>>0:i>>>1;
 return i;
});
function chunk(type,data){
 const b=Buffer.alloc(data.length+12);
 b.writeUInt32BE(data.length,0);b.write(type,4,4,'ascii');data.copy(b,8);
 let crc=0xffffffff;
 for(let i=4;i<8+data.length;i++)crc=crcTable[(crc^b[i])&255]^(crc>>>8);
 b.writeUInt32BE((crc^0xffffffff)>>>0,b.length-4);return b;
}

export function renderPricePanel({symbol,price,observedAt}={}){
 const when=typeof observedAt==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(observedAt)||
  typeof observedAt==='number'&&Number.isFinite(observedAt)?new Date(observedAt):null;
 if(!allowed.has(symbol)||typeof price!=='number'||!Number.isFinite(price)||price<=0||price>=1e9||!when||!Number.isFinite(+when))throw new TypeError('Invalid price-panel input');
 const digits=new Intl.NumberFormat('en-GB',{minimumFractionDigits:2,maximumFractionDigits:price<1?4:2}).format(price).replace(/,/g,' ');
 const stamped=when.toISOString().slice(11,16)+' UTC';
 const p=Buffer.alloc(H*BYTES);
 function box(x,y,w,h,rgb){
  for(let yy=Math.max(0,y);yy<Math.min(H,y+h);yy++){
   let i=yy*BYTES+1+Math.max(0,x)*3;
   for(let xx=Math.max(0,x);xx<Math.min(W,x+w);xx++){
    p[i++]=rgb[0];p[i++]=rgb[1];p[i++]=rgb[2];
   }
  }
 }
 function print(s,x,y,scale,color){
  for(const c of s){
   for(const [yy,bits] of rows[c].entries())for(let xx=0;xx<5;xx++)
    if(bits&(1<<(4-xx)))box(x+xx*scale,y+yy*scale,scale,scale,color);
   x+=6*scale;
  }
 }
 const white=[250,246,255],pale=[207,184,250],violet=[172,116,255];
 box(0,0,W,H,[22,15,39]);box(0,0,W,7,violet);
 for(let x=28;x<W;x+=36)box(x,61,1,125,[36,24,57]);
 for(let y=64;y<191;y+=30)box(24,y,464,1,[36,24,57]);
 box(25,20,225,32,[54,32,89]);print(symbol+' / EUR',34,26,3,white);
 print(stamped,324,30,3,pale);
 const scale=Math.min(8,Math.floor(435/(digits.length*6)));
 print(digits,34,90,scale,white);print('EUR',34,164,3,pale);
 box(25,197,462,2,[113,72,178]);
 print('COINMARKETCAP.COM',33,218,3,pale);
 const h=Buffer.alloc(13);h.writeUInt32BE(W,0);h.writeUInt32BE(H,4);h[8]=8;h[9]=2;
 return Buffer.concat([sig,chunk('IHDR',h),chunk('IDAT',deflateSync(p,{level:6})),chunk('IEND',Buffer.alloc(0))]);
}
