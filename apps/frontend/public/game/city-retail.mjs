// Original 2056 retail architecture. All solid details stay inside the existing
// 1.88 x .86 kiosk collision envelope; no external brands, media or prices.
const themes=Object.freeze({
 gallery:{shell:[.18,.20,.27],trim:[.77,.62,.40],glow:[.99,.76,.44],display:'art'},
 design:{shell:[.23,.26,.30],trim:[.65,.71,.76],glow:[.36,.94,1],display:'objects'},
 academy:{shell:[.20,.28,.31],trim:[.54,.67,.67],glow:[.58,1,.75],display:'books'},
 books:{shell:[.28,.19,.16],trim:[.72,.49,.30],glow:[1,.79,.51],display:'books'},
 travel:{shell:[.12,.24,.31],trim:[.39,.67,.76],glow:[.40,.86,1],display:'globe'},
 auction:{shell:[.24,.17,.28],trim:[.77,.62,.43],glow:[1,.67,.84],display:'art'},
 press:{shell:[.24,.23,.27],trim:[.68,.70,.73],glow:[.98,.96,.81],display:'books'},
 stage:{shell:[.17,.16,.29],trim:[.52,.40,.73],glow:[.83,.56,1],display:'stage'}
});
const glyphs={
 A:['010','101','111','101','101'],B:['110','101','110','101','110'],C:['011','100','100','100','011'],
 D:['110','101','101','101','110'],E:['111','100','110','100','111'],F:['111','100','110','100','100'],G:['011','100','101','101','011'],
 H:['101','101','111','101','101'],I:['111','010','010','010','111'],J:['001','001','001','101','010'],K:['101','101','110','101','101'],L:['100','100','100','100','111'],
 M:['101','111','111','101','101'],N:['101','111','111','111','101'],O:['010','101','101','101','010'],
 P:['110','101','110','100','100'],Q:['010','101','101','011','001'],R:['110','101','110','101','101'],S:['011','100','010','001','110'],T:['111','010','010','010','010'],
 U:['101','101','101','101','111'],V:['101','101','101','101','010'],W:['101','101','111','111','101'],X:['101','101','010','101','101'],Y:['101','101','010','010','010'],Z:['111','001','010','100','111']
};
export function retailTheme(style){return themes[style]||themes.gallery}
export function signPixels(text){
 const word=String(text).slice(0,8),pixels=[];
 for(let i=0;i<word.length;i++)for(let row=0;row<5;row++)for(let col=0;col<3;col++)
  if(glyphs[word[i]]?.[row]?.[col]==='1')pixels.push([i*4+col,row]);
 return {width:Math.max(1,word.length*4-1),pixels};
}
// Monumental nameplates can extend across several of the compact kiosk glyphs.
// Preserve signPixels' eight-character bound for retail and its existing callers.
export function monumentSignPixels(text){
 const word=String(text).toUpperCase().replace(/[^A-Z ]/g,'').slice(0,32),pixels=[];
 for(let offset=0;offset<word.length;offset+=8){const chunk=signPixels(word.slice(offset,offset+8));for(const [x,y] of chunk.pixels)pixels.push([x+offset*4,y]);}
 return {width:Math.max(1,word.length*4-1),pixels};
}
export function addRetailShop(m,shop,M){
 const {x,z}=shop.kiosk,s=shop.sign,theme=retailTheme(shop.style);
 const shell=M(theme.shell,'stone'),metal=M(theme.trim,'metal'),light=M(theme.glow,'light'),glass=M([.12,.23,.30],'glass'),black=M([.055,.065,.09],'stone');
 const box=(dx,y,dz,w,h,d,c)=>m.box(x+dx*s,y,z+dz*s,w,h,d,c);
 // Plinth, rear wall, two end pillars, roof and a recessed illuminated display.
 box(0,.03,0,1.88,.15,.86,shell);
 box(0,.18,-.34,1.78,1.98,.15,shell);
 for(const side of [-1,1]){
  box(side*.84,.18,0,.18,1.98,.78,shell);
  box(side*.73,.24,.35,.035,1.84,.06,metal);
  box(side*.84,.26,.39,.09,.055,.04,light);
 }
 box(0,2.16,0,1.88,.20,.86,metal);
 // Distinct silhouettes: stepped gallery cornices, travel fins, stage crown,
 // bookshop awnings and compact design-lab skylights.
 if(theme.display==='art'){
  box(0,2.36,-.05,1.64,.075,.65,shell);
  box(0,2.435,-.07,1.34,.075,.53,metal);
 }else if(theme.display==='globe'){
  for(const dx of [-.57,0,.57])box(dx,2.36,-.10,.09,.29,.48,light);
 }else if(theme.display==='stage'){
  box(0,2.36,-.10,1.38,.13,.50,black);
  for(const dx of [-.60,-.30,0,.30,.60])box(dx,2.49,-.10,.12,.10+(dx===0?.12:.03),.36,light);
 }else if(theme.display==='books'){
  box(0,2.36,-.05,1.62,.075,.65,shell);
  for(let i=0;i<7;i++)box(-.72+i*.24,2.36,.32,.19,.055,.14,i%2?metal:light);
 }else{
  box(0,2.36,-.05,1.55,.09,.60,glass);
  for(const dx of [-.62,.62])box(dx,2.45,-.05,.10,.08,.56,light);
 }
 box(0,2.12,.39,1.52,.045,.06,light);
 box(0,.18,.08,1.50,.65,.56,shell);
 box(0,.83,.08,1.58,.075,.64,metal);
 box(0,.91,-.20,1.45,.82,.08,glass);
 box(0,.89,.34,1.50,.035,.07,light);
 box(0,1.74,.34,1.50,.035,.07,light);
 // Individual merchandise silhouettes, not products advertised as real inventory.
 if(theme.display==='books'){
  for(let i=0;i<7;i++)box(-.60+i*.20,.93,.02,.13,.25+(i%3)*.10,.18,i%2?metal:light);
  box(0,1.39,.03,1.39,.045,.29,metal);
  for(let i=0;i<5;i++)box(-.52+i*.26,1.44,.02,.17,.19,.16,i%2?shell:light);
 }else if(theme.display==='art'){
  for(const side of [-1,1]){
   box(side*.36,.96,.02,.56,.63,.12,metal);
   box(side*.36,1.01,.10,.46,.53,.04,black);
   box(side*.36-.10,1.10,.13,.10,.29,.025,light);
   box(side*.36+.09,1.18,.13,.18,.15,.025,metal);
  }
 }else if(theme.display==='globe'){
  m.prism(x, .95,z,.27,.12,metal,12);
  m.prism(x,1.07,z,.30,.31,light,12,.24);
  m.prism(x,1.38,z,.24,.17,glass,12,.05);
  for(const side of [-1,1])box(side*.54,1.01,.04,.22,.52,.11,metal);
 }else if(theme.display==='stage'){
  for(const side of [-1,1]){
   box(side*.52,.94,.02,.27,.65,.25,black);
   for(const y of [1.01,1.31])box(side*.52,y,.17,.18,.17,.035,light);
  }
  box(0,.96,.02,.54,.48,.20,metal);
  for(let i=0;i<5;i++)box(-.20+i*.10,1.08,.14,.045,.22+(i%2)*.10,.025,light);
 }else{
  for(let i=0;i<3;i++){const dx=(i-1)*.44;box(dx,.94,0,.34,.11,.29,metal);m.prism(x+dx*s,1.05,z,.12+i*.02,.27+i*.09,i%2?light:glass,6+i*2,.07)}
 }
 // Contactless-style reader and ventilation details. Reader is a visual prop.
 box(.56,.94,.27,.19,.18,.13,black);
 box(.56,1.12,.27,.14,.035,.09,light);
 for(let i=0;i<5;i++)box(-.57+i*.09,.36,.38,.045,.19,.045,metal);
 box(0,1.82,.35,1.58,.28,.12,black);
 const {width,pixels}=signPixels(shop.signText),unit=Math.min(.052,1.40/width);
 for(const [col,row] of pixels){
  const px=x+s*(col-(width-1)/2)*unit,py=1.96+(2-row)*unit,pz=z+s*.417,r=unit*.40;
  m.quad([px-r,py-r,pz],[px+r,py-r,pz],[px+r,py+r,pz],[px-r,py+r,pz],light);
 }
 // Flush approach marker; no solid street obstacle.
 m.box(shop.approach.x,.04,shop.approach.z,1.42,.012,.67,light);
}
