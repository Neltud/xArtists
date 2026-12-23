// Adaptation of the original DAILY artwork "Les Archives des civilisations".
// Metres, x unchanged, Blender Y becomes -0.87*z and height is scaled 0.80.
// The room remains the established Academy upper floor, with its same doorway.
export const archiveSceneId='academy-archives-of-civilizations';
export const archiveStations=Object.freeze([
 {kind:'archive-manuscript',x:-.4,z:3.393,w:3.28,d:1.584,h:1.33,label:'Manuscrit enluminé · transmission du savoir'},
 {kind:'archive-armillary',x:2.42,z:2.697,w:1.42,d:1.35,h:2.28,label:'Sphère armillaire · histoire des sciences'},
 {kind:'archive-ceramic',x:-3.2,z:-2.958,w:1.40,d:1.22,h:2.05,label:'Céramique d’étude · conservation du patrimoine'}
]);
export const archiveLightRows=Object.freeze([5.22,0,-5.22,-9.57]);
export function archiveRoom(base){
 const objects=archiveStations.map(({label,...o})=>({...o}));
 const fixtures=[];
 for(const side of [-1,1]){
  // Continuous stone backing closes the real side walls; shelves and columns
  // have independently collidable physical footprints.
  fixtures.push({kind:'wall',x:side*7.36,z:0,w:1.30,d:23.8,h:5.0});
  for(const z of [6.09,.87,-4.35,-9.57]){
   fixtures.push({kind:'column',x:side*5.45,z,w:1.25,d:1.10,h:5.13});
   fixtures.push({kind:'shelf',x:side*6.13,z,w:1.00,d:3.72,h:2.79});
  }
 }
 for(const [x,z] of [[3.2,-5.916],[-3.45,-8.178]])fixtures.push({kind:'ceramic-case',x,z,w:1.40,d:1.20,h:2.05});
 fixtures.push({kind:'podium',x:0,z:-9.135,w:3.1,d:1.349,h:1.10});
 return {...base,archiveScene:archiveSceneId,height:10.45,objects,fixtures,
  terminal:{x:0,z:-6.9},treasureSpot:{x:-3.9,z:8.7},stationLabels:archiveStations.map(o=>o.label),stationLocations:[{x:-.4,z:5.25},{x:3.85,z:2.70},{x:-1.6,z:-2.96}],
  title:'Bibliothèque des savoirs · Archives des civilisations',desk:'Archives des civilisations'};
}
