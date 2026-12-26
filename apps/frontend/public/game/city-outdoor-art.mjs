// Original virtual sculptures for Culture City. No borrowed model, image,
// physical artwork, artist attribution, NFT, ownership or price claim.
export const outdoorArtWalk=Object.freeze({name:'Jardin des formes · parcours artistique',rect:Object.freeze([-42,-102,-6,-92])});
export const outdoorArtWorks=Object.freeze([
 {id:'outdoor-echo',name:'01 · Écho',subtitle:'Ruban de bronze',x:-36,z:-98,shape:'ribbon',description:'Un ruban continu se retourne dans l’espace : la lumière révèle successivement son intérieur et son extérieur.',observation:'Tournez autour du socle : le profil devient tantôt large, tantôt presque invisible.'},
 {id:'outdoor-orbit',name:'02 · Orbites',subtitle:'Anneaux entrelacés',x:-24,z:-98,shape:'rings',description:'Deux anneaux inclinés se traversent visuellement. Le vide central fait partie de la composition.',observation:'Depuis un autre angle, observez les ouvertures et les ombres entre les anneaux.'},
 {id:'outdoor-strata',name:'03 · Strates',subtitle:'Pierre et métal',x:-12,z:-98,shape:'strata',description:'Des couches de pierre colorées et des stries de métal évoquent une mémoire géologique imaginaire.',observation:'Comparez la matière rugueuse des couches à la finesse des lignes métalliques.'}
].map(w=>Object.freeze({...w,openAir:true,door:Object.freeze({x:w.x,z:-94.5}),source:'Création procédurale originale pour Culture City · modèle 3D fictif',radius:2.1})));
export function outdoorArtBlocked(x,z,r=0,vehicle=false){
 const [x0,z0,x1,z1]=outdoorArtWalk.rect;
 if(vehicle&&x>x0-r&&x<x1+r&&z>z0-r&&z<z1+r)return true;
 return outdoorArtWorks.some(w=>Math.hypot(x-w.x,z-w.z)<w.radius+r);
}
export function outdoorArtNear(p){
 if(!p||![p.x,p.z].every(Number.isFinite))return null;
 return outdoorArtWorks.find(w=>Math.hypot(p.x-w.door.x,p.z-w.door.z)<1.9)||null;
}
