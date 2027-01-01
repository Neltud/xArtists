// Compact presentation only. No routing, movement, progress or service mutation.
import {hudText,HUD_LOCALES} from './city-hud-locale.mjs';
const dirs={'↑':'north','↗':'northEast','→':'east','↘':'southEast','↓':'south','↙':'southWest','←':'west','↖':'northWest'};
const copy={
 fr:['Objectif','Exploration libre','Choisis un lieu sur le plan','Suis les flèches vertes','Ouvre le plan','Avance face à l’entrée','Rejoins le terminal du lieu','Rejoins la sortie','Plan','Joystick : avancer · glisse la scène pour tourner','Flèches / ZQSD : avancer · glisse la scène pour tourner','Librairie Horizon','Mission','m','prochain passage','Itinéraire · Librairie Horizon'],
 en:['Objective','Free exploration','Choose a place on the map','Follow the green arrows','Open the map','Walk towards the entrance','Reach the room terminal','Reach the exit','Map','Joystick: move · drag the scene to turn','Arrow keys / WASD: move · drag the scene to turn','Horizon Bookshop','Mission','m','next turn','Route · Horizon Bookshop'],
 es:['Objetivo','Exploración libre','Elige un lugar en el mapa','Sigue las flechas verdes','Abre el mapa','Avanza de frente hacia la entrada','Acércate al terminal del lugar','Ve hacia la salida','Mapa','Joystick: avanzar · arrastra la escena para girar','Flechas / WASD: avanzar · arrastra la escena para girar','Librería Horizon','Misión','m','próximo paso','Ruta · Librería Horizon'],
 de:['Ziel','Freies Erkunden','Wähle einen Ort auf der Karte','Folge den grünen Pfeilen','Öffne die Karte','Gehe auf den Eingang zu','Gehe zum Terminal des Ortes','Gehe zum Ausgang','Karte','Joystick: bewegen · Szene ziehen zum Drehen','Pfeile / WASD: bewegen · Szene ziehen zum Drehen','Buchhandlung Horizon','Mission','m','nächste Passage','Route · Buchhandlung Horizon'],
 ru:['Цель','Свободное исследование','Выбери место на карте','Следуй зелёным стрелкам','Открой карту','Иди прямо к входу','Подойди к терминалу','Найди выход','Карта','Джойстик: движение · свайп по сцене: поворот','Стрелки / WASD: движение · свайп по сцене: поворот','Книжный магазин Horizon','Миссия','м','следующий проход','Маршрут · книжный магазин Horizon'],
 uk:['Ціль','Вільне дослідження','Обери місце на карті','Йди за зеленими стрілками','Відкрий карту','Йди прямо до входу','Підійди до термінала','Знайди вихід','Карта','Джойстик: рух · свайп по сцені: поворот','Стрілки / WASD: рух · свайп по сцені: поворот','Книгарня Horizon','Місія','м','наступний прохід','Маршрут · книгарня Horizon'],
 zh:['目标','自由探索','在地图上选择地点','沿绿色箭头前进','打开地图','朝入口走去','前往场所终端','前往出口','地图','摇杆：移动 · 拖动场景：转向','方向键 / WASD：移动 · 拖动场景：转向','Horizon 书店','任务','米','下一通道','路线 · Horizon 书店'],
 ar:['الهدف','استكشاف حر','اختر مكانًا على الخريطة','اتبع الأسهم الخضراء','افتح الخريطة','تقدّم باتجاه المدخل','توجّه إلى محطة المكان','توجّه إلى المخرج','الخريطة','عصا الحركة: تحرّك · اسحب المشهد لتستدير','الأسهم / WASD: تحرّك · اسحب المشهد لتستدير','مكتبة Horizon','المهمة','م','الممر التالي','المسار · مكتبة Horizon']
};
export const quickGuideLocales=Object.freeze(Object.keys(copy));
const row=lang=>copy[HUD_LOCALES.includes(lang)?lang:'fr'];
export function quickGuideLabels(lang,touch=false){
 const r=row(lang);return {map:r[8],controls:touch?r[9]:r[10],book:r[11],bookAction:r[15]};
}
export function compactCityGuidance({target=null,name='',insideId=null,insideName='',cue=null,arrived=false,routeReady=false,mission=null,exitCue='',terminalCue=''}={},lang='fr'){
 const r=row(lang),where=target?.id==='book-hall'?r[11]:name;
 if(!target)return {title:insideId?(insideName||r[1]):r[1],action:insideId?(terminalCue||hudText(lang,'markers')):r[2]};
 const index=mission?.id===target.id&&Number.isInteger(mission.index)&&mission.index>0&&mission.index<=48?mission.index:null;
 // Mission ordinal is displayed only when it is this actual narrative target.
 const title=index?r[12]+' '+index+'/48 · '+where:r[0]+' · '+where;
 if(insideId)return {title,action:insideId===target.id?(terminalCue||r[6]):(exitCue||r[7])};
 if(arrived)return {title,action:r[5]};
 if(cue&&Object.hasOwn(dirs,cue.direction)&&Number.isFinite(cue.distance)&&cue.distance>=0)return {title,action:cue.direction+' '+hudText(lang,dirs[cue.direction])+' · '+r[14]+' '+cue.distance+' '+r[13]};
 return {title,action:routeReady?r[3]:r[4]};
}
