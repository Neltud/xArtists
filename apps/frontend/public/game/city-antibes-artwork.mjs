import {ANTIBES,antibesCartelNear,antibesTransform,antibesUntransform,antibesBlocked} from './city-antibes.mjs';
import {materialColor} from './city-luxury.mjs';
// Existing authorised local catalogue preview, never fetched from external NFT media.
// Frame size is a display decision, not a claim about the physical artwork.
export const ANTIBES_ARTWORK=Object.freeze({symbol:'antibes-original-preview',width:.919,height:1.3,bottom:.95,faceX:-3.435,localZ:ANTIBES.cartel.z,imageWidth:919,imageHeight:1300,path:ANTIBES.previewPath,sha256:ANTIBES.previewSha256});
const A=ANTIBES_ARTWORK;
export function antibesArtworkRect(placement){
 // Registered yaw -π/2 transforms the east-facing local frame to world -Z.
 if(!placement||Math.abs(placement.yaw+Math.PI/2)>1e-8)return null;
 const q=antibesTransform({x:A.faceX,y:A.bottom,z:A.localZ},placement);
 return {x:q.x,y:q.y,z:q.z,w:A.width,h:A.height,facing:-1};
}
export function antibesArtworkNear(player,state,placement,{walking=true}={}){
 if(!state?.active||!walking||!player||![player.x,player.z].every(Number.isFinite))return false;
 const q=antibesUntransform(player,placement);
 return !antibesBlocked(q.x,q.z,.65)&&antibesCartelNear(q);
}
export function antibesArtworkImageReady(image){
 return !!image?.complete&&image.naturalWidth===A.imageWidth&&image.naturalHeight===A.imageHeight;
}
export function addAntibesArtworkFrame(m){
 const wood=materialColor([.25,.17,.10],'wood'),bronze=materialColor([.45,.32,.18],'metal');
 // All solids remain strictly west of x=-3.4 pedestrian boundary. Image
 // is the only texture plane, 2 triangles at x=-3.435 facing the path.
 m.box(-3.65,0,A.localZ,.19,2.1,.20,bronze);
 // A continuous 80mm wooden margin surrounds the exact image plane.
 m.box(-3.54,.87,A.localZ,.20,1.46,1.079,wood);
}
const artworkCopy=Object.freeze({
 fr:['Dessin au crayon d’Antibes par Nelson Tuduri, 2021, arcs et escaliers en perspective.','Aperçu numérique intact du dessin original réalisé sur place. L’extension 3D est une interprétation, non une carte de la ville réelle.'],
 en:['Pencil drawing of Antibes by Nelson Tuduri, 2021, arches and stairs in perspective.','Unaltered digital preview of the original drawing made on site. The 3D extension is an interpretation, not a map of the real city.'],
 es:['Dibujo a lápiz de Antibes de Nelson Tuduri, 2021, arcos y escaleras en perspectiva.','Vista digital intacta del dibujo original realizado in situ. La extensión 3D es una interpretación, no un mapa de la ciudad real.'],
 de:['Bleistiftzeichnung von Antibes von Nelson Tuduri, 2021, Bögen und Treppen in Perspektive.','Unveränderte digitale Vorschau der vor Ort entstandenen Originalzeichnung. Die 3D-Erweiterung ist eine Interpretation, keine Karte der realen Stadt.'],
 ru:['Рисунок Антиба карандашом, Нельсон Тудури, 2021, арки и лестницы в перспективе.','Неизменённая цифровая копия оригинального рисунка, созданного на месте. 3D-расширение — интерпретация, а не карта реального города.'],
 uk:['Олівцевий малюнок Антіба, Нельсон Тудурі, 2021, арки та сходи в перспективі.','Незмінене цифрове прев’ю оригінального малюнка, створеного на місці. 3D-розширення — інтерпретація, а не карта реального міста.'],
 zh:['Nelson Tuduri 于2021年创作的昂蒂布铅笔画，描绘透视拱门和楼梯。','原画现场创作，数字预览未经改动。3D场景是艺术诠释，并非真实城市地图。'],
 ar:['رسم بالقلم الرصاص لأنتيب من نيلسون تودوري، 2021، أقواس وسلالم بمنظور.','معاينة رقمية غير معدّلة للرسم الأصلي المنجز في الموقع. المشهد ثلاثي الأبعاد تفسير فني وليس خريطة للمدينة الحقيقية.']
});
export function antibesArtworkCopy(lang){const [alt,caption]=artworkCopy[lang]??artworkCopy.fr;return {alt,caption};}
