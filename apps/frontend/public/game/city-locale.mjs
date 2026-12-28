// Native game locale, intentionally incremental. Canonical React services own
// their own translation catalogs, and untranslated authored city content remains French.
export const GAME_LOCALES=Object.freeze([
 ['fr','Français','fr-FR'],['en','English','en-US'],['es','Español','es-ES'],['de','Deutsch','de-DE'],['ru','Русский','ru-RU'],['uk','Українська','uk-UA'],['zh','中文','zh-CN'],['ar','العربية','ar']
].map(([id,native,voiceLocale])=>Object.freeze({id,native,voiceLocale,dir:id==='ar'?'rtl':'ltr'})));
export const GAME_LANGUAGE_KEY='xartists_lang';
const ids=GAME_LOCALES.map(l=>l.id);
const row=s=>Object.freeze(s.split('|'));
export const gameCopy=Object.freeze({
 language:row('Langue|Language|Idioma|Sprache|Язык|Мова|语言|اللغة'),
 partial:row('Commandes, 48 missions, dialogues principaux et informations des lieux traduits. Certains contenus restent en français.|Controls, 48 missions, main dialogues and place information translated. Some content remains in French.|Controles, 48 misiones, diálogos principales e información de lugares traducidos. Algunos contenidos siguen en francés.|Steuerung, 48 Missionen, Hauptdialoge und Ortsinformationen übersetzt. Einige Inhalte bleiben auf Französisch.|Управление, 48 заданий, основные диалоги и сведения о местах переведены. Некоторые материалы остаются на французском.|Керування, 48 завдань, основні діалоги й відомості про місця перекладено. Деякі матеріали лишаються французькою.|操作、48项任务、主要对话和地点信息已翻译。部分内容仍为法语。|تمت ترجمة أدوات التحكم و48 مهمة والحوارات الرئيسية ومعلومات الأماكن. تبقى بعض المحتويات بالفرنسية.'),
 visit:row('Visite|Tour|Visita|Besuch|Экскурсия|Екскурсія|导览|جولة'),
 notebook:row('Carnet|Journal|Cuaderno|Notizbuch|Журнал|Щоденник|手册|دفتر'),
 cityNotebook:row('Carnet de ville|City journal|Cuaderno de ciudad|Stadtbuch|Городской журнал|Міський щоденник|城市手册|دفتر المدينة'),
 objects:row('Objets|Items|Objetos|Gegenstände|Предметы|Предмети|物品|الأغراض'),
 settings:row('Réglages|Settings|Ajustes|Einstellungen|Настройки|Налаштування|设置|الإعدادات'),
 controls:row('Commandes|Controls|Controles|Steuerung|Управление|Керування|操作|التحكم'),
 routes:row('Parcours|Routes|Rutas|Routen|Маршруты|Маршрути|路线|المسارات'),
 parcels:row('Parcelles|Plots|Parcelas|Grundstücke|Участки|Ділянки|地块|قطع الأراضي'),
 explore:row('Explorer|Explore|Explorar|Erkunden|Исследовать|Досліджувати|探索|استكشف'),
 discovered:row('Découverts|Discovered|Descubiertos|Entdeckt|Открытые|Відкриті|已发现|المكتشفة'),
 services:row('Services|Services|Servicios|Dienste|Сервисы|Послуги|服务|الخدمات'),
 accessible:row('Visite accessible sans déplacement 3D|Accessible tour without 3D movement|Visita accesible sin movimiento 3D|Barrierefreier Besuch ohne 3D-Bewegung|Доступная экскурсия без 3D-перемещения|Доступна екскурсія без 3D-руху|无需3D移动的无障碍导览|جولة ميسّرة دون حركة ثلاثية الأبعاد'),
 choose:row('Choisir un lieu|Choose a place|Elige un lugar|Ort wählen|Выбрать место|Обрати місце|选择地点|اختر مكانًا'),
 visitPlace:row('Visiter ce lieu|Visit this place|Visitar este lugar|Diesen Ort besuchen|Посетить это место|Відвідати це місце|参观此地点|زر هذا المكان'),
 quiz:row('Quiz du lieu|Place quiz|Cuestionario del lugar|Ortsquiz|Викторина места|Вікторина місця|地点测验|اختبار المكان'),
 exit:row('Sortir|Leave|Salir|Verlassen|Выйти|Вийти|离开|خروج'),
 enter:row('Entrer · E|Enter · E|Entrar · E|Betreten · E|Войти · E|Увійти · E|进入 · E|دخول · E'),
 exitKey:row('Sortir · E|Leave · E|Salir · E|Verlassen · E|Выйти · E|Вийти · E|离开 · E|خروج · E'),
 interact:row('Interagir · E|Interact · E|Interactuar · E|Interagieren · E|Действие · E|Взаємодія · E|互动 · E|تفاعل · E'),
 discover:row('Découvrir · E|Discover · E|Descubrir · E|Entdecken · E|Открыть · E|Відкрити · E|发现 · E|اكتشف · E'),
 observe:row('Observer · E|Observe · E|Observar · E|Betrachten · E|Осмотреть · E|Оглянути · E|观察 · E|لاحظ · E'),
 pass:row('Passer · E|Pass through · E|Pasar · E|Durchgehen · E|Пройти · E|Пройти · E|通过 · E|مرور · E'),
 advance:row('Avancer · E|Move forward · E|Avanzar · E|Weitergehen · E|Вперёд · E|Вперед · E|前进 · E|تقدّم · E'),
 door:row('Porte auto · E|Auto door · E|Puerta automática · E|Automatische Tür · E|Автодверь · E|Автодвері · E|自动门 · E|باب تلقائي · E'),
 guide:row('Guide · E|Guide · E|Guía · E|Führung · E|Гид · E|Гід · E|向导 · E|مرشد · E'),
 walk:row('À pied|On foot|A pie|Zu Fuß|Пешком|Пішки|步行|سيرًا'),
 vehicle:row('Véhicule · F|Vehicle · F|Vehículo · F|Fahrzeug · F|Транспорт · F|Транспорт · F|车辆 · F|مركبة · F'),
 run:row('Course · Maj|Run · Shift|Correr · Mayús|Laufen · Umschalt|Бег · Shift|Біг · Shift|奔跑 · Shift|ركض · Shift'),
 brake:row('Frein · Maj|Brake · Shift|Freno · Mayús|Bremse · Umschalt|Тормоз · Shift|Гальмо · Shift|刹车 · Shift|فرامل · Shift'),
 jump:row('Sauter · Espace|Jump · Space|Saltar · Espacio|Springen · Leertaste|Прыжок · Пробел|Стрибок · Пробіл|跳跃 · 空格|قفز · مسافة'),
 jumpAria:row('Sauter avec Espace|Jump with Space|Saltar con Espacio|Mit Leertaste springen|Прыгать пробелом|Стрибати пробілом|按空格跳跃|اقفز بمفتاح المسافة'),
 flap:row('Battre · maintenir|Flap · hold|Batir · mantener|Flattern · halten|Взмахи · удерживать|Змахи · утримувати|振翅 · 长按|رفرفة · اضغط مطولًا'),
 flapAria:row('Maintenir ce bouton ou Espace pour battre des ailes|Hold this button or Space to flap wings|Mantén este botón o Espacio para batir las alas|Taste oder Leertaste halten, um die Flügel zu schlagen|Удерживайте кнопку или пробел для взмахов|Утримуйте кнопку або пробіл для змахів|长按按钮或空格振翅|اضغط مطولًا على الزر أو المسافة لرفرفة الجناحين'),
 talk:row('Parler · G|Talk · G|Hablar · G|Sprechen · G|Говорить · G|Говорити · G|交谈 · G|تحدث · G'),
 talkAria:row('Parler à un habitant|Talk to a resident|Hablar con un habitante|Mit Einwohner sprechen|Поговорить с жителем|Поговорити з мешканцем|与居民交谈|تحدث إلى أحد السكان'),
 study:row('Étudier · G|Study · G|Estudiar · G|Lernen · G|Учиться · G|Навчатися · G|学习 · G|ادرس · G'),
 aerial:row('Vue aérienne|Aerial view|Vista aérea|Luftansicht|Вид сверху|Вид згори|俯瞰视图|منظر علوي'),
 wide:row('Vue large · V|Wide view · V|Vista amplia · V|Weitwinkel · V|Широкий вид · V|Широкий вид · V|广角视图 · V|منظر واسع · V'),
 reset:row('Retour au départ|Return to start|Volver al inicio|Zum Start|Вернуться к началу|Повернутися на початок|返回起点|العودة إلى البداية'),
 backPlace:row('Retour au lieu|Back to place|Volver al lugar|Zurück zum Ort|Назад к месту|Назад до місця|返回地点|العودة إلى المكان'),
 backGame:row('Retour au jeu|Back to game|Volver al juego|Zurück zum Spiel|Назад в игру|Назад до гри|返回游戏|العودة إلى اللعبة'),
 backEsc:row('Retour au lieu · Échap|Back to place · Esc|Volver al lugar · Esc|Zurück zum Ort · Esc|Назад к месту · Esc|Назад до місця · Esc|返回地点 · Esc|العودة إلى المكان · Esc'),
 classic:row('Page classique|Classic page|Página clásica|Klassische Seite|Обычная страница|Звичайна сторінка|经典页面|الصفحة التقليدية'),
 visit3d:row('Visiter en 3D|Visit in 3D|Visitar en 3D|In 3D besuchen|Посетить в 3D|Відвідати в 3D|3D参观|زيارة ثلاثية الأبعاد'),
 continue:row('Continuer à explorer|Keep exploring|Seguir explorando|Weiter erkunden|Продолжить изучение|Продовжити дослідження|继续探索|تابع الاستكشاف'),
 graphics:row('Graphismes · résolution|Graphics · resolution|Gráficos · resolución|Grafik · Auflösung|Графика · разрешение|Графіка · роздільність|画质 · 分辨率|الرسومات · الدقة'),
 auto:row('Automatique · adaptative|Auto · adaptive|Automático · adaptativo|Automatisch · adaptiv|Авто · адаптивно|Авто · адаптивно|自动 · 自适应|تلقائي · تكيفي'),
 quality:row('HD · haute définition|HD · high definition|HD · alta definición|HD · hohe Auflösung|HD · высокое разрешение|HD · висока роздільність|HD · 高清|HD · دقة عالية'),
 fluid:row('Fluidité · économique|Smooth · lower GPU load|Fluidez · ahorro GPU|Flüssig · GPU-sparend|Плавно · экономия GPU|Плавно · економія GPU|流畅 · 节省GPU|سلاسة · توفير GPU'),
 quizWrong:row('Essaie une autre réponse.|Try another answer.|Prueba otra respuesta.|Versuche eine andere Antwort.|Попробуй другой ответ.|Спробуй іншу відповідь.|请尝试其他答案。|جرّب إجابة أخرى.'),
 quizDone:row('Mission accomplie.|Mission completed.|Misión completada.|Mission abgeschlossen.|Задание выполнено.|Завдання виконано.|任务完成。|اكتملت المهمة.'),
 quizFree:row('Mission de culture générale · gratuite, sans compte.|General knowledge mission · free, no account.|Misión de cultura general · gratis, sin cuenta.|Allgemeinwissen-Mission · kostenlos, ohne Konto.|Задание на общие знания · бесплатно, без аккаунта.|Завдання на загальні знання · безкоштовно, без акаунта.|常识任务 · 免费，无需账号。|مهمة ثقافة عامة · مجانية، بلا حساب.'),
 clue:row('Indice|Clue|Pista|Hinweis|Подсказка|Підказка|提示|تلميح'),
 source:row('Source|Source|Fuente|Quelle|Источник|Джерело|来源|المصدر'),
 closeNotebook:row('Fermer le carnet|Close journal|Cerrar cuaderno|Notizbuch schließen|Закрыть журнал|Закрити щоденник|关闭手册|أغلق الدفتر'),
 fullScreen:row('Plein écran|Full screen|Pantalla completa|Vollbild|Полный экран|Повний екран|全屏|ملء الشاشة'),
 joystick:row('Joystick de déplacement|Movement joystick|Joystick de movimiento|Bewegungsjoystick|Джойстик движения|Джойстик руху|移动摇杆|عصا الحركة'),
 exploreAria:row('Découvrir la ville en 3D|Explore the city in 3D|Explora la ciudad en 3D|Stadt in 3D erkunden|Исследовать город в 3D|Дослідити місто в 3D|探索3D城市|استكشف المدينة ثلاثية الأبعاد'),
});
export function isGameLocale(value){return typeof value==='string'&&ids.includes(value)}
export function resolveGameLocale(search='',stored=null){let query=null;try{query=new URLSearchParams(search).get('lang')}catch{};return isGameLocale(query)?{lang:query,explicit:true}:isGameLocale(stored)?{lang:stored,explicit:true}:{lang:'fr',explicit:false};}
export function gameText(lang,key,fallback=''){const values=Object.hasOwn(gameCopy,key)?gameCopy[key]:null;return values?.[ids.indexOf(lang)]||values?.[0]||fallback;}
export function localizeGameHref(raw,selection,origin){if(!selection?.explicit||!isGameLocale(selection.lang)||typeof raw!=='string')return raw;try{const u=new URL(raw,origin);if(u.origin!==origin||!['http:','https:'].includes(u.protocol)||u.username||u.password)return raw;u.searchParams.set('lang',selection.lang);return u.pathname+u.search+u.hash}catch{return raw}}
const staticTexts={'.play-more>summary':'settings','[data-game-copy=controls]':'controls','#menuToggle span':'notebook','#cityNotebookTitle':'cityNotebook','#introOpen':'visit','#wardrobeOpen':'objects','#notebookRoutes':'routes','#notebookParcels':'parcels','[data-notebook-view=map]':'explore','[data-notebook-view=notebook]':'discovered','[data-notebook-view=services]':'services','#accessibleTour>summary':'accessible','#fallbackOpen':'choose','#accessibleVisit':'visitPlace','#accessibleQuiz':'quiz','#leaveBuilding':'exit','#vehicle':'vehicle','#brake':'run','#jumpAction':'jump','#talk':'talk','#enter':'enter','#overview':'aerial','#cameraView':'wide','#reset':'reset','#screenClose':'backPlace','#screenClassic':'classic','#inspectionClose':'backEsc','#talkClose':'backGame','#visitInterior':'visit3d','#closePortal':'continue','#serviceClose':'backPlace','label[for=qualityMode]':'graphics','#qualityMode option[value=auto]':'auto','#qualityMode option[value=quality]':'quality','#qualityMode option[value=performance]':'fluid','[data-game-copy=language]':'language','[data-game-copy=partial]':'partial'};
const staticAria={'#introOpen':'exploreAria','#menuClose':'closeNotebook','#fullscreenToggle':'fullScreen','#moveJoystick':'joystick','#jumpAction':'jumpAria','#talk':'talkAria'};
export function mountGameLocale({document,location,storage,history,onChange=()=>{}}){let saved;try{saved=storage()?.getItem(GAME_LANGUAGE_KEY)}catch{}let selection=resolveGameLocale(location.search,saved);const elements=[...document.querySelectorAll('[data-game-language]')];
 const t=(key,fallback)=>gameText(selection.lang,key,fallback);const mark=el=>{el.lang=selection.lang;el.dir=GAME_LOCALES.find(l=>l.id===selection.lang).dir};
 function apply(){document.documentElement.dataset.gameLocale=selection.lang;document.documentElement.dataset.gameLocaleCoverage='partial';for(const el of elements){if(!el.options.length)for(const l of GAME_LOCALES){const option=document.createElement('option');option.value=l.id;option.textContent=l.native;option.lang=l.id;el.append(option)}el.value=selection.lang;mark(el)}for(const [selector,key] of Object.entries(staticTexts))for(const el of document.querySelectorAll(selector)){el.textContent=t(key);mark(el)}for(const [selector,key] of Object.entries(staticAria))for(const el of document.querySelectorAll(selector)){el.setAttribute('aria-label',t(key));mark(el)}}
 function choose(lang){if(!isGameLocale(lang))return false;selection={lang,explicit:true};try{storage()?.setItem(GAME_LANGUAGE_KEY,lang)}catch{}try{const u=new URL(location.href);u.searchParams.set('lang',lang);history.replaceState(history.state,'',u.pathname+u.search+u.hash)}catch{}apply();onChange();return true}
 for(const el of elements)el.addEventListener('change',()=>choose(el.value));apply();return {get lang(){return selection.lang},t,mark,choose,href:raw=>localizeGameHref(raw,selection,location.origin),target:target=>target?{...target,classic:localizeGameHref(target.classic,selection,location.origin),immersive:localizeGameHref(target.immersive,selection,location.origin)}:target};
}
