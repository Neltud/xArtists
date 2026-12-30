// Reviewed original UI translations; row order is locked to the original FR/EN dictionary.
export const LOCALES=Object.freeze(['fr','en','es','de','ru','uk','zh','ar']);
const raw=`xArtists · Expediciones|xArtists · Expeditionen|xArtists · Экспедиции|xArtists · Експедиції|xArtists · 探索|xArtists · الرحلات الاستكشافية
Mapa mundial|Weltkarte|Карта мира|Карта світу|世界地图|خريطة العالم
Prototipo de navegación|Navigationsprototyp|Прототип навигации|Прототип навігації|导航原型|نموذج الملاحة
Monumentos a escala real|Monumente in Originalgröße|Памятники в натуральную величину|Пам’ятки в натуральну величину|等比例古迹|معالم بالحجم الحقيقي
sitios documentados|dokumentierte Stätten|документированных объектов|задокументованих об’єктів|有文献依据的遗址|مواقع موثقة
destinos documentados|dokumentierte Ziele|документированных направлений|задокументованих місць|有文献依据的目的地|وجهات موثقة
terrenos medidos|vermessene Gelände|измеренных рельефов|виміряних рельєфів|实测地形|تضاريس مقيسة
modelo 3D|3D-Modell|3D-модель|3D-модель|三维模型|نموذج ثلاثي الأبعاد
Mapa mundial · WGS84|Weltkarte · WGS84|Карта мира · WGS84|Карта світу · WGS84|世界地图 · WGS84|خريطة العالم · WGS84
Mapa mundial interactivo: marcadores arqueológicos|Interaktive Weltkarte: archäologische Regionen|Интерактивная карта мира: археологические регионы|Інтерактивна карта світу: археологічні регіони|互动世界地图：考古区域标记|خريطة عالم تفاعلية: علامات المناطق الأثرية
Alejar|Verkleinern|Уменьшить|Зменшити|缩小|تصغير
Acercar|Vergrößern|Увеличить|Збільшити|放大|تكبير
Restablecer mapa|Karte zurücksetzen|Сбросить карту|Скинути карту|重置地图|إعادة ضبط الخريطة
Mundo|Welt|Мир|Світ|世界|العالم
Bretaña|Bretagne|Бретань|Бретань|布列塔尼|بريتاني
Marcador regional aproximado|Ungefährer regionaler Marker|Приблизительная отметка региона|Приблизна позначка регіону|近似区域标记|علامة إقليمية تقريبية
Centro del terreno georreferenciado|Georeferenziertes Geländezentrum|Геопривязанный центр рельефа|Геоприв’язаний центр рельєфу|地理配准地形中心|مركز التضاريس المحدد جغرافياً
Desplazar · acercar · elegir sitio|Verschieben · zoomen · Ort wählen|Перемещать · масштабировать · выбрать место|Переміщати · масштабувати · обрати місце|拖动 · 缩放 · 选择遗址|تحريك · تكبير · اختيار موقع
Diario de exploración|Erkundungstagebuch|Журнал исследований|Щоденник досліджень|探索日志|دفتر الاستكشاف
24 destinos|24 Ziele|24 направления|24 напрямки|24 个目的地|24 وجهة
Buscar un sitio|Ort suchen|Найти место|Знайти місце|搜索遗址|البحث عن موقع
Buscar un monumento…|Monument suchen…|Найти памятник…|Знайти пам’ятку…|搜索古迹…|البحث عن معلم…
Los sitios en preparación aún no son expediciones jugables.|Stätten in Vorbereitung sind noch nicht spielbar.|Готовящиеся объекты пока недоступны для игры.|Об’єкти в розробці поки недоступні для гри.|开发中的遗址尚不可游玩。|المواقع قيد التطوير ليست رحلات قابلة للعب بعد.
Mapa base:|Grundkarte:|Основа карты:|Основа карти:|底图：|الخريطة الأساسية:
Natural Earth, tierras 1:110m, dominio público|Natural Earth, Landflächen 1:110m, gemeinfrei|Natural Earth, суша 1:110m, общественное достояние|Natural Earth, суходіл 1:110m, суспільне надбання|Natural Earth，陆地 1:110m，公共领域|Natural Earth، اليابسة 1:110m، ملكية عامة
Proyección equirectangular esquemática, no apta para medir distancias. Terrenos locales: IGN RGE ALTI, licencia abierta 2.0. Sin servicios externos durante la navegación.|Schematische equirektanguläre Projektion, nicht zur Distanzmessung geeignet. Lokales Gelände: IGN RGE ALTI, offene Lizenz 2.0. Keine externen Dienste beim Navigieren.|Схематическая равнопромежуточная проекция, непригодная для измерения расстояний. Местный рельеф: IGN RGE ALTI, открытая лицензия 2.0. Без внешних сервисов при навигации.|Схематична рівнопроміжна проєкція, непридатна для вимірювання відстаней. Місцевий рельєф: IGN RGE ALTI, відкрита ліцензія 2.0. Без зовнішніх сервісів під час навігації.|示意等距圆柱投影，不适合距离测量。当地地形：IGN RGE ALTI，开放许可 2.0。导航时不使用外部服务。|إسقاط مستطيل تخطيطي غير مناسب لقياس المسافات. التضاريس المحلية: IGN RGE ALTI، ترخيص مفتوح 2.0. لا خدمات خارجية أثناء الملاحة.
Sur de Francia|Südfrankreich|Юг Франции|Південь Франції|法国南部|جنوب فرنسا
Leiden|Leiden|Лейден|Лейден|莱顿|لايدن
Roma / Campania|Rom / Kampanien|Рим / Кампания|Рим / Кампанія|罗马 / 坎帕尼亚|روما / كامبانيا
Inglaterra|England|Англия|Англія|英格兰|إنجلترا
Guiza|Gizeh|Гиза|Гіза|吉萨|الجيزة
Camboya|Kambodscha|Камбоджа|Камбоджа|柬埔寨|كمبوديا
Norte de Perú|Nordperu|Север Перу|Північ Перу|秘鲁北部|شمال بيرو
Atenas|Athen|Афины|Афіни|雅典|أثينا
Locmariaquer · monumentos|Locmariaquer · Monumente|Locmariaquer · памятники|Locmariaquer · пам’ятки|Locmariaquer · 古迹|Locmariaquer · المعالم
Regiones agrupadas|Gruppierte Regionen|Объединённые регионы|Згруповані регіони|区域分组|مناطق مجمعة
destinos|Ziele|направлений|напрямків|目的地|وجهات
terreno georreferenciado|georeferenziertes Gelände|геопривязанный рельеф|геоприв’язаний рельєф|地理配准地形|تضاريس محددة جغرافياً
centro del terreno|Geländezentrum|центр рельефа|центр рельєфу|地形中心|مركز التضاريس
marcador regional|regionaler Marker|отметка региона|позначка регіону|区域标记|علامة إقليمية
Fuente institucional ↗|Institutionelle Quelle ↗|Официальный источник ↗|Офіційне джерело ↗|机构来源 ↗|مصدر مؤسسي ↗
Vista previa del terreno IGN medido|Vorschau des vermessenen IGN-Geländes|Предпросмотр измеренного рельефа IGN|Попередній перегляд виміряного рельєфу IGN|IGN 实测地形预览|معاينة تضاريس IGN المقيسة
Explorar terreno 3D y fotografía IGN →|3D-Gelände und IGN-Fotografie erkunden →|Исследовать 3D-рельеф и фото IGN →|Дослідити 3D-рельєф і фото IGN →|探索三维地形与 IGN 影像 →|استكشاف التضاريس ثلاثية الأبعاد وصور IGN →
Ver fotografía aérea IGN · licencia abierta 2.0|IGN-Luftbild ansehen · offene Lizenz 2.0|Открыть аэрофото IGN · лицензия 2.0|Переглянути аерофото IGN · ліцензія 2.0|查看 IGN 航拍影像 · 开放许可 2.0|عرض صورة IGN الجوية · ترخيص مفتوح 2.0
Centrado en los tres puntos oficiales Mérimée, distintos del antiguo acceso CMN.|Auf die drei offiziellen Mérimée-Punkte zentriert, getrennt vom früheren CMN-Zugang.|Центр на трёх официальных точках Mérimée, отличных от прежнего входа CMN.|Центр на трьох офіційних точках Mérimée, відмінних від колишнього входу CMN.|以三个 Mérimée 官方点为中心，不同于原 CMN 入口标记。|متمركز على نقاط Mérimée الرسمية الثلاث، وهي مختلفة عن علامة دخول CMN القديمة.
Explorar la meseta 3D a escala real →|3D-Plateau in Originalgröße erkunden →|Исследовать 3D-плато в натуральную величину →|Дослідити 3D-плато у натуральну величину →|探索等比例三维高原 →|استكشاف الهضبة ثلاثية الأبعاد بالحجم الحقيقي →
Preparar una visita guiada a Guiza →|Geführten Besuch in Gizeh vorbereiten →|Подготовить экскурсию в Гизу →|Підготувати екскурсію до Гізи →|准备吉萨导览 →|إعداد جولة إرشادية في الجيزة →
Terreno IGN|IGN-Gelände|Рельеф IGN|Рельєф IGN|IGN 地形|تضاريس IGN
Modelo 3D|3D-Modell|3D-модель|3D-модель|三维模型|نموذج ثلاثي الأبعاد
Ruta virtual|Virtuelle Route|Виртуальный маршрут|Віртуальний маршрут|虚拟路线|مسار افتراضي
Sin resultados|Keine Ergebnisse|Нет результатов|Немає результатів|无结果|لا نتائج
Ruta virtual autónoma · formaciones naturales interpretadas, terreno regional Copernicus. Pasajes educativos y después ficticios. Sin venta, transacción ni viaje real.|Eigenständige virtuelle Route · interpretierte Naturformationen, regionales Copernicus-Gelände. Zunächst pädagogische, dann fiktive Passagen. Kein Verkauf, keine Transaktion, keine reale Reise.|Самостоятельный виртуальный маршрут · интерпретированные природные формы, региональный рельеф Copernicus. Учебные, затем вымышленные проходы. Без продаж, сделок или реального путешествия.|Самостійний віртуальний маршрут · інтерпретовані природні форми, регіональний рельєф Copernicus. Навчальні, потім вигадані проходи. Без продажу, транзакцій чи реальної подорожі.|独立虚拟路线 · 解释性自然地貌、Copernicus 区域地形。剧情通道先为教育演示，后为虚构。无销售、交易或真实旅行。|مسار افتراضي مستقل · تشكيلات طبيعية تفسيرية وتضاريس Copernicus إقليمية. الممرات تعليمية ثم خيالية. لا بيع أو معاملة أو رحلة حقيقية.
Expedición Bucegi en preparación · portal no disponible.|Bucegi-Expedition in Vorbereitung · Portal nicht verfügbar.|Экспедиция в Бучеджи готовится · портал недоступен.|Експедиція до Бучеджі готується · портал недоступний.|布切吉探索筹备中 · 入口不可用。|رحلة بوتشيجي قيد الإعداد · البوابة غير متاحة.
Explorar Bucegi →|Bucegi erkunden →|Исследовать Бучеджи →|Дослідити Бучеджі →|探索布切吉 →|استكشاف بوتشيجي →
Escena ficticia|Fiktive Szene|Вымышленная сцена|Вигадана сцена|虚构场景|مشهد خيالي
Viajero n.º|Reisende Nr.|Путешественник №|Мандрівник №|旅行者编号|المسافر رقم
Regreso automático en cinco minutos como máximo.|Automatische Rückkehr innerhalb von höchstens fünf Minuten.|Автоматическое возвращение не позднее пяти минут.|Автоматичне повернення не пізніше п’яти хвилин.|最迟五分钟内自动返回。|عودة تلقائية خلال خمس دقائق كحد أقصى.
Transporte de Culture City disponible para una expedición ficticia.|Culture-City-Shuttle für eine fiktive Expedition verfügbar.|Транспорт Culture City доступен для вымышленной экспедиции.|Транспорт Culture City доступний для вигаданої експедиції.|Culture City 接驳可用于虚构探索。|وسيلة نقل Culture City متاحة لرحلة خيالية.
Regresar tras la mediación|Nach der Vermittlung zurückkehren|Вернуться после примирения|Повернутися після примирення|调解后返回|العودة بعد الوساطة
Volver a la ciudad|In die Stadt zurückkehren|Вернуться в город|Повернутися до міста|返回城市|العودة إلى المدينة
Ya está viajando|Bereits unterwegs|Уже в пути|Уже в дорозі|已在旅途中|في رحلة بالفعل
Invitar a|Einladen nach|Пригласить в|Запросити до|邀请前往|الدعوة إلى
Viaje no disponible sin almacenamiento local.|Reise ohne lokalen Speicher nicht verfügbar.|Путешествие недоступно без локального хранилища.|Подорож недоступна без локального сховища.|没有本地存储，无法旅行。|السفر غير متاح دون تخزين محلي.
Acuerdo alcanzado.|Einigung erzielt.|Достигнуто согласие.|Досягнуто згоди.|达成一致。|تم التوصل إلى اتفاق.
y|und|и|і|与|و
continúan la visita juntos.|setzen die Besichtigung gemeinsam fort.|продолжают посещение вместе.|продовжують відвідування разом.|一起继续参观。|يواصلان الزيارة معاً.
Escuchar a cada persona|Jeder Person zuhören|Выслушать каждого|Вислухати кожного|倾听每个人|الاستماع إلى الجميع
Proponer un compromiso|Kompromiss vorschlagen|Предложить компромисс|Запропонувати компроміс|提出折中方案|اقتراح حل وسط
Apresurar al grupo|Gruppe drängen|Поторопить группу|Поквапити групу|催促团队|استعجال المجموعة
Repetir la escena|Szene wiederholen|Повторить сцену|Повторити сцену|重演场景|إعادة المشهد
quiere terminar su boceto|möchte die Skizze beenden|хочет закончить набросок|хоче завершити ескіз|想完成素描|يريد إنهاء الرسم
espera para hacer una foto|wartet auf ein Foto|ждёт, чтобы сделать фото|чекає, щоб зробити фото|正在等着拍照|ينتظر لالتقاط صورة
quiere seguir al grupo|möchte der Gruppe folgen|хочет следовать за группой|хоче йти за групою|想跟随团队|يريد متابعة المجموعة
prefiere volver sobre sus pasos|möchte umkehren|предпочитает вернуться назад|воліє повернутися назад|更愿意原路返回|يفضل العودة من حيث أتى
quiere grabar los sonidos del lugar|möchte die Geräusche des Ortes aufnehmen|хочет записать звуки места|хоче записати звуки місця|想记录现场声音|يريد تسجيل أصوات المكان
repite su comentario en voz alta|wiederholt den Kommentar laut|повторяет комментарий вслух|повторює коментар уголос|大声重复评论|يكرر تعليقه بصوت عالٍ
propone una visita rápida|schlägt einen kurzen Besuch vor|предлагает быструю экскурсию|пропонує швидку екскурсію|建议快速参观|يقترح زيارة سريعة
pide una pausa en cada etapa|bittet an jeder Station um eine Pause|просит паузу на каждом этапе|просить паузу на кожному етапі|要求每站休息|يطلب استراحة في كل محطة
quiere hacer una foto de grupo|möchte ein Gruppenfoto machen|хочет сделать групповое фото|хоче зробити групове фото|想拍集体照|يريد التقاط صورة جماعية
no quiere aparecer en la foto|möchte nicht auf dem Foto erscheinen|не хочет быть на фото|не хоче бути на фото|不想出现在照片中|لا يريد الظهور في الصورة
busca un lugar tranquilo|sucht einen ruhigen Ort|ищет тихое место|шукає тихе місце|寻找安静的地方|يبحث عن مكان هادئ
inicia un debate sobre la restauración del sitio|beginnt eine Debatte über die Restaurierung|начинает обсуждение реставрации объекта|починає обговорення реставрації об’єкта|发起有关遗址修复的讨论|يبدأ نقاشاً حول ترميم الموقع
¡Yo también quiero que me escuchen!|Ich möchte auch gehört werden!|Я тоже хочу, чтобы меня услышали!|Я теж хочу, щоб мене почули!|我也希望被倾听！|أريد أن يستمع إليّ الآخرون أيضاً!
Voy a tomar un poco de distancia.|Ich nehme etwas Abstand.|Я немного отойду.|Я трохи відійду.|我先退一步。|سأبتعد قليلاً.
De acuerdo, cuéntame qué te molesta.|Gut, sag mir, was dich stört.|Хорошо, расскажи, что тебя беспокоит.|Добре, розкажи, що тебе турбує.|好，告诉我是什么让你困扰。|حسناً، أخبرني بما يزعجك.
Podemos encontrar una solución para todos.|Wir finden eine Lösung für alle.|Мы можем найти решение для всех.|Ми можемо знайти рішення для всіх.|我们可以找到适合大家的办法。|يمكننا إيجاد حل للجميع.
Adelante, puedo esperar.|Mach weiter, ich kann warten.|Продолжай, я могу подождать.|Продовжуй, я можу зачекати.|继续吧，我可以等。|تفضل، يمكنني الانتظار.
Investigación 01|Ermittlung 01|Исследование 01|Дослідження 01|调查 01|التحقيق 01
Marcador documental · investigación en preparación. Sin portal, viaje de PNJ, comercio ni crédito activo.|Dokumentationsmarker · Ermittlung in Vorbereitung. Kein aktives Portal, keine NPC-Reise, kein Handel oder Guthaben.|Документальная отметка · исследование готовится. Нет активного портала, поездок NPC, торговли или зачёта.|Документальна позначка · дослідження готується. Без активного порталу, подорожей NPC, торгівлі чи заліку.|文献标记 · 调查筹备中。无有效入口、NPC 旅行、交易或进度奖励。|علامة وثائقية · التحقيق قيد الإعداد. لا بوابة نشطة أو تنقل للشخصيات أو تجارة أو رصيد.
Explorar la ruta virtual →|Virtuelle Route erkunden →|Исследовать виртуальный маршрут →|Дослідити віртуальний маршрут →|探索虚拟路线 →|استكشاف المسار الافتراضي →
Ruta virtual autónoma validada · sin comercio ni viajes de PNJ.|Validierte eigenständige virtuelle Route · kein Handel oder NPC-Reisen.|Проверенный самостоятельный виртуальный маршрут · без торговли и поездок NPC.|Перевірений самостійний віртуальний маршрут · без торгівлі та подорожей NPC.|已验证独立虚拟路线 · 无交易或 NPC 旅行。|مسار افتراضي مستقل معتمد · لا تجارة أو تنقل للشخصيات.
Esta misión aún no está traducida a tu idioma; se abre en francés.|Diese Mission ist noch nicht in deiner Sprache verfügbar; sie öffnet auf Französisch.|Миссия пока не переведена на ваш язык; откроется на французском.|Місія поки не перекладена вашою мовою; відкриється французькою.|该任务尚未翻译成你的语言，将以法语打开。|هذه المهمة غير مترجمة بعد إلى لغتك؛ ستفتح بالفرنسية.`;
export const EXTRA_ROWS=Object.freeze(raw.split('\n').map(l=>Object.freeze(l.split('|'))));
export const additions=Object.freeze([
 ['Bucegi · Babele et Sfinxul','Bucegi · Babele and Sfinxul','Bucegi · Babele y Sfinxul','Bucegi · Babele und Sfinxul','Бучеджи · Бабеле и Сфинксул','Бучеджі · Бабеле та Сфінксул','布切吉 · Babele 与 Sfinxul','بوتشيجي · Babele و Sfinxul'],
 ['Référence du parc, datum/précision non indiqués ; pas un point levé sur un mur.','Park reference, datum/accuracy unspecified; not a surveyed wall point.','Referencia del parque, datum/precisión no indicados; no es un punto medido del muro.','Parkreferenz, Datum/Genauigkeit nicht angegeben; kein vermessener Mauerpunkt.','Ориентир парка, датум/точность не указаны; не измеренная точка стены.','Орієнтир парку, датум/точність не зазначені; не виміряна точка стіни.','公园参考点，坐标基准/精度未注明；非墙体实测点。','مرجع الحديقة؛ لم يُذكر المرجع الجيوديسي أو الدقة، وليست نقطة مقيسة على الجدار.'],
 ['Référence géographique','Geographic reference','Referencia geográfica','Geografische Referenz','Географический ориентир','Географічний орієнтир','地理参考','مرجع جغرافي'],
 ['Cette mission est disponible en français et anglais.','This mission is available in French and English.','Esta misión está disponible en francés e inglés.','Diese Mission ist auf Französisch und Englisch verfügbar.','Эта миссия доступна на французском и английском языках.','Ця місія доступна французькою та англійською мовами.','该任务提供法语和英语版本。','هذه المهمة متاحة بالفرنسية والإنجليزية.']
].map(Object.freeze));
