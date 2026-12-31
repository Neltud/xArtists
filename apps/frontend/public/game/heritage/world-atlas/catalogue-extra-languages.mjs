// Display-only translations of the exact 24 existing catalogue rows.
// Source URLs and original catalogue.json remain unchanged.
const es=`Bretaña|Corredor >13 m, ancho ~0,8 m, alto ~1,5 m; cámara 2,55 × 2,1–2,45 × 1,7 m|A — terreno IGN disponible; plano interior publicado, levantamiento piedra a piedra no adquirido
Bretaña|Túmulo restaurado de 140 m; anchos 16 y 26 m; altura <2 m|A — huella moderna distinta del monumento antiguo
Bretaña|Cámara ~2,5 m; revestimiento interior de 18–20 m de diámetro|A — altura antigua de 5–6 m hipotética
Bretaña|Monolito original ~21 m y 300–330 t estimadas; cuatro fragmentos|A — geometría de los fragmentos pendiente de medir
Bretaña|Recinto oval de 70 × 90 m; 11 filas en ~100 m|B — verificar posiciones individuales
Bretaña|Longitud 350 m|B — faltan posiciones y dimensiones individuales
Bretaña|Túmulo anterior 49 × 15 × 1,6 m; cairn II ~40 × 30 × 30 m; cairn III 50 × 53 m|B — distinguir fases arqueológicas; https://archeologie.culture.gouv.fr/megalithes/fr/le-cairn-ii
Bretaña|Longitud 72 m, ancho 13–28 m, altura actual 6 m, 11 dólmenes|B — altura antigua estimada aparte
Bretaña|Complejo 108 × 98 m; pórtico reconstruido de 6 m|B — perímetro del fanum distinto; reconstrucción separada
Francia|Altura 48,77 m; tres niveles; arco principal 24,50 m|B — verificar plano y perfil completos
Francia|133 × 101 m; arena 68 × 38 m; 60 arcos|B — adquirir levantamiento de gradas y accesos
Francia|Muro escénico 103 × 37 m; escenario 61 m|B — completar plano de nivel
Egipto / museo de Leiden|4,5 × 8,25 × 6,3 m, orden de ejes por confirmar|A — escaneo oficial CC0, 1,45 M caras; descarga autenticada no adquirida https://sketchfab.com/3d-models/tempel-van-taffeh-31b1d3dc77b14af8a5bb84d6e24a2271
México|Base ~55,5 m; altura ~30 m; nueve niveles y cuatro escaleras|B — escaneo CC BY-NC excluido del producto comercial sin licencia
Roma|Diámetro y altura interiores >43 m; óculo 8,92 m; 5×28 casetones|B — escaneo CC BY-NC-SA excluido del producto comercial sin licencia
Inglaterra|Anillo de sarsen de 30 m de diámetro; altura 4 m; quedan seis dinteles|B — atlas láser oficial; confirmar derechos y archivos https://historicengland.org.uk/research/results/reports/32-2012
Egipto|Keops: base histórica 230,363 m, altura actual ≈139 m. Tres pirámides, Esfinge (≈73,5 × 20 m) y restos.|Modelo a escala real sobre terreno SRTM; dimensiones y huellas históricas interpretadas, no levantamiento 3D certificado ni reconstrucción interior.
Roma|Altura histórica ~50 m|C — plano elíptico preciso no adquirido
Italia|Dimensiones no verificadas|C — escaneo CC BY-NC-SA; sin integración comercial sin derechos
Camboya|Dimensiones no verificadas|C — escaneo CC BY-NC-SA de calzada occidental; sin integración comercial sin derechos
Perú|120 × 100 × 30 m referidos; requieren corroboración institucional|C — escaneo CC BY-NC-SA; medidas por corroborar
Atenas|Altura 18 m, ancho 13 m|B — modelos aficionados sin certificación métrica
Rumanía · Cárpatos meridionales|Terreno alpino regional; conglomerados erosionados naturalmente. Marcador Babele ~2200 m, Sfinxul ~2225 m según el parque; dimensiones precisas no levantadas.|Ruta virtual · terreno regional Copernicus GLO-30, marcadores aproximados y rocas interpretadas; Peștera Ialomiței real, escenas interiores primero educativas y luego ficticias. Sin recolección ni transacción.
Perú · Cusco|Tres terrazas en zigzag con muros de piedra masiva; el parque es distinto de la ciudad de Cusco. Referencia geográfica publicada.|Investigación 01 · referencia documental. Terreno y arquitectura interpretados; pasaje y cámara de la historia ficticios. Estado del portal abajo.`;
const de=`Bretagne|Gang >13 m, Breite ~0,8 m, Höhe ~1,5 m; Kammer 2,55 × 2,1–2,45 × 1,7 m|A — IGN-Gelände vorhanden; Innenplan veröffentlicht, Stein-für-Stein-Vermessung fehlt
Bretagne|Restaurierter Hügel 140 m; Breiten 16 und 26 m; Höhe <2 m|A — moderner Grundriss vom antiken Monument zu unterscheiden
Bretagne|Kammer ~2,5 m; Innenschale 18–20 m Durchmesser|A — antike Höhe von 5–6 m hypothetisch
Bretagne|Ursprünglicher Monolith ~21 m, geschätzt 300–330 t; vier Fragmente|A — Fragmentgeometrie noch zu vermessen
Bretagne|Ovaler Bezirk 70 × 90 m; 11 Reihen auf ~100 m|B — Einzelpositionen prüfen
Bretagne|Länge 350 m|B — Einzelpositionen und Maße fehlen
Bretagne|Früherer Hügel 49 × 15 × 1,6 m; Cairn II ~40 × 30 × 30 m; Cairn III 50 × 53 m|B — archäologische Phasen unterscheiden; https://archeologie.culture.gouv.fr/megalithes/fr/le-cairn-ii
Bretagne|Länge 72 m, Breite 13–28 m, aktuelle Höhe 6 m, 11 Dolmen|B — antike Höhe separat geschätzt
Bretagne|Anlage 108 × 98 m; rekonstruierter Portikus 6 m|B — anderer Fanum-Umriss; Rekonstruktion separat
Frankreich|48,77 m hoch; drei Ebenen; Hauptbogen 24,50 m|B — Gesamtplan und Profil prüfen
Frankreich|133 × 101 m; Arena 68 × 38 m; 60 Bögen|B — Vermessung der Ränge und Zugänge fehlt
Frankreich|Bühnenwand 103 × 37 m; Bühne 61 m|B — Ebenenplan vervollständigen
Ägypten / Museum Leiden|4,5 × 8,25 × 6,3 m, Achsenfolge zu bestätigen|A — offizieller CC0-Scan, 1,45 Mio. Flächen; authentifizierter Download fehlt https://sketchfab.com/3d-models/tempel-van-taffeh-31b1d3dc77b14af8a5bb84d6e24a2271
Mexiko|Basis ~55,5 m; Höhe ~30 m; neun Ebenen, vier Treppen|B — CC BY-NC-Scan ohne Lizenz vom kommerziellen Produkt ausgeschlossen
Rom|Innendurchmesser und Höhe >43 m; Oculus 8,92 m; 5×28 Kassetten|B — CC BY-NC-SA-Scan ohne Lizenz vom kommerziellen Produkt ausgeschlossen
England|Sarsenring 30 m Durchmesser; Höhe 4 m; sechs erhaltene Stürze|B — offizieller Laseratlas; Rechte und Dateien bestätigen https://historicengland.org.uk/research/results/reports/32-2012
Ägypten|Cheops: historische Basis 230,363 m, aktuelle Höhe ≈139 m. Drei Pyramiden, Sphinx (≈73,5 × 20 m) und Überreste.|Modell in Originalgröße auf SRTM-Gelände; interpretierte historische Maße und Grundrisse, keine zertifizierte 3D-Vermessung oder Innenrekonstruktion.
Rom|Historische Höhe ~50 m|C — genauer elliptischer Plan fehlt
Italien|Maße nicht verifiziert|C — CC BY-NC-SA-Scan; keine kommerzielle Integration ohne Rechte
Kambodscha|Maße nicht verifiziert|C — CC BY-NC-SA-Scan des westlichen Damms; keine kommerzielle Integration ohne Rechte
Peru|120 × 100 × 30 m angegeben; institutionelle Bestätigung nötig|C — CC BY-NC-SA-Scan; Maße bestätigen
Athen|18 m hoch, 13 m breit|B — Amateurmodelle ohne metrische Zertifizierung
Rumänien · Südkarpaten|Regionales alpines Gelände; natürlich erodierte Konglomerate. Babele ~2200 m, Sfinxul ~2225 m laut Park; genaue Maße nicht vermessen.|Virtuelle Route · Copernicus GLO-30-Regionalgelände, ungefähre Marker und interpretierte Felsen; reale Peștera Ialomiței mit pädagogischen, dann fiktiven Innenszenen. Keine Entnahme oder Transaktion.
Peru · Cusco|Drei Zickzackterrassen mit massiven Steinmauern; Park von der Stadt Cusco zu unterscheiden. Veröffentlichte geografische Referenz.|Ermittlung 01 · Dokumentationsreferenz. Interpretierte Landschaft und Architektur; Handlungsgang und Kammer fiktiv. Portalstatus unten.`;
const ru=`Бретань|Коридор >13 м, ширина ~0,8 м, высота ~1,5 м; камера 2,55 × 2,1–2,45 × 1,7 м|A — рельеф IGN получен; внутренний план опубликован, съёмка каждого камня не получена
Бретань|Восстановленная насыпь 140 м; ширина 16 и 26 м; высота <2 м|A — современный контур отличается от древнего памятника
Бретань|Камера ~2,5 м; внутренняя облицовка диаметром 18–20 м|A — древняя высота 5–6 м гипотетична
Бретань|Исходный монолит ~21 м, оценка 300–330 т; четыре фрагмента|A — геометрию фрагментов предстоит измерить
Бретань|Овальная ограда 70 × 90 м; 11 рядов на ~100 м|B — проверить индивидуальные позиции
Бретань|Длина 350 м|B — отсутствуют индивидуальные позиции и размеры
Бретань|Прежняя насыпь 49 × 15 × 1,6 м; каирн II ~40 × 30 × 30 м; каирн III 50 × 53 м|B — различать археологические фазы; https://archeologie.culture.gouv.fr/megalithes/fr/le-cairn-ii
Бретань|Длина 72 м, ширина 13–28 м, текущая высота 6 м, 11 дольменов|B — древняя высота оценена отдельно
Бретань|Комплекс 108 × 98 м; восстановленный портик 6 м|B — иной периметр фанума; реконструкция отдельно
Франция|Высота 48,77 м; три яруса; главная арка 24,50 м|B — проверить полный план и профиль
Франция|133 × 101 м; арена 68 × 38 м; 60 арок|B — требуется съёмка трибун и входов
Франция|Стена сцены 103 × 37 м; сцена 61 м|B — дополнить план уровня
Египет / музей Лейдена|4,5 × 8,25 × 6,3 м, порядок осей уточнить|A — официальный скан CC0, 1,45 млн граней; загрузка с авторизацией не получена https://sketchfab.com/3d-models/tempel-van-taffeh-31b1d3dc77b14af8a5bb84d6e24a2271
Мексика|Основание ~55,5 м; высота ~30 м; девять уровней, четыре лестницы|B — скан CC BY-NC исключён из коммерческого продукта без лицензии
Рим|Внутренний диаметр и высота >43 м; окулюс 8,92 м; 5×28 кессонов|B — скан CC BY-NC-SA исключён из коммерческого продукта без лицензии
Англия|Кольцо сарсенов диаметром 30 м; высота 4 м; шесть сохранившихся перемычек|B — официальный лазерный атлас; подтвердить права и файлы https://historicengland.org.uk/research/results/reports/32-2012
Египет|Хеопс: историческое основание 230,363 м, текущая высота ≈139 м. Три пирамиды, Сфинкс (≈73,5 × 20 м) и остатки.|Модель в натуральную величину на рельефе SRTM; интерпретированные размеры и контуры, не сертифицированная 3D-съёмка и не реконструкция интерьера.
Рим|Историческая высота ~50 м|C — точный эллиптический план не получен
Италия|Размеры не проверены|C — скан CC BY-NC-SA; коммерческая интеграция без прав исключена
Камбоджа|Размеры не проверены|C — скан западной дороги CC BY-NC-SA; коммерческая интеграция без прав исключена
Перу|Указано 120 × 100 × 30 м; нужно институциональное подтверждение|C — скан CC BY-NC-SA; измерения подтвердить
Афины|Высота 18 м, ширина 13 м|B — любительские модели без метрической сертификации
Румыния · Южные Карпаты|Региональный альпийский рельеф; естественно эродированные конгломераты. Babele ~2200 м, Sfinxul ~2225 м по данным парка; точные размеры не сняты.|Виртуальный маршрут · региональный рельеф Copernicus GLO-30, приблизительные метки и интерпретированные скалы; реальная Peștera Ialomiței с учебными, затем вымышленными сценами. Без сбора и сделок.
Перу · Куско|Три зигзагообразные террасы с массивными каменными стенами; парк отличается от города Куско. Опубликованный географический ориентир.|Исследование 01 · документальная справка. Интерпретированные рельеф и архитектура; сюжетный проход и камера вымышлены. Статус портала ниже.`;
const uk=`Бретань|Коридор >13 м, ширина ~0,8 м, висота ~1,5 м; камера 2,55 × 2,1–2,45 × 1,7 м|A — рельєф IGN отримано; внутрішній план опубліковано, знімання кожного каменя відсутнє
Бретань|Відновлений насип 140 м; ширина 16 і 26 м; висота <2 м|A — сучасний контур відрізняється від давньої пам’ятки
Бретань|Камера ~2,5 м; внутрішнє облицювання діаметром 18–20 м|A — давня висота 5–6 м гіпотетична
Бретань|Початковий моноліт ~21 м, оцінка 300–330 т; чотири фрагменти|A — геометрію фрагментів ще треба виміряти
Бретань|Овальна огорожа 70 × 90 м; 11 рядів на ~100 м|B — перевірити індивідуальні позиції
Бретань|Довжина 350 м|B — бракує індивідуальних позицій і розмірів
Бретань|Колишній насип 49 × 15 × 1,6 м; каїрн II ~40 × 30 × 30 м; каїрн III 50 × 53 м|B — розрізняти археологічні фази; https://archeologie.culture.gouv.fr/megalithes/fr/le-cairn-ii
Бретань|Довжина 72 м, ширина 13–28 м, сучасна висота 6 м, 11 дольменів|B — давня висота оцінена окремо
Бретань|Комплекс 108 × 98 м; відновлений портик 6 м|B — інший периметр фануму; реконструкція окремо
Франція|Висота 48,77 м; три яруси; головна арка 24,50 м|B — перевірити повний план і профіль
Франція|133 × 101 м; арена 68 × 38 м; 60 арок|B — потрібне знімання трибун і входів
Франція|Стіна сцени 103 × 37 м; сцена 61 м|B — доповнити план рівня
Єгипет / музей Лейдена|4,5 × 8,25 × 6,3 м, порядок осей уточнити|A — офіційний скан CC0, 1,45 млн граней; авторизоване завантаження не отримано https://sketchfab.com/3d-models/tempel-van-taffeh-31b1d3dc77b14af8a5bb84d6e24a2271
Мексика|Основа ~55,5 м; висота ~30 м; дев’ять рівнів, чотири сходи|B — скан CC BY-NC виключено з комерційного продукту без ліцензії
Рим|Внутрішній діаметр і висота >43 м; окулюс 8,92 м; 5×28 кесонів|B — скан CC BY-NC-SA виключено з комерційного продукту без ліцензії
Англія|Коло сарсенів діаметром 30 м; висота 4 м; шість збережених перемичок|B — офіційний лазерний атлас; підтвердити права і файли https://historicengland.org.uk/research/results/reports/32-2012
Єгипет|Хеопс: історична основа 230,363 м, сучасна висота ≈139 м. Три піраміди, Сфінкс (≈73,5 × 20 м) та залишки.|Модель у натуральну величину на рельєфі SRTM; інтерпретовані розміри й контури, не сертифіковане 3D-знімання й не реконструкція інтер’єру.
Рим|Історична висота ~50 м|C — точний еліптичний план не отримано
Італія|Розміри не перевірено|C — скан CC BY-NC-SA; без прав комерційна інтеграція виключена
Камбоджа|Розміри не перевірено|C — скан західної дороги CC BY-NC-SA; без прав комерційна інтеграція виключена
Перу|Зазначено 120 × 100 × 30 м; потрібне інституційне підтвердження|C — скан CC BY-NC-SA; виміри потребують підтвердження
Афіни|Висота 18 м, ширина 13 м|B — аматорські моделі без метричної сертифікації
Румунія · Південні Карпати|Регіональний альпійський рельєф; природно еродовані конгломерати. Babele ~2200 м, Sfinxul ~2225 м за даними парку; точні розміри не знято.|Віртуальний маршрут · регіональний рельєф Copernicus GLO-30, приблизні позначки та інтерпретовані скелі; реальна Peștera Ialomiței з навчальними, потім вигаданими сценами. Без збору й транзакцій.
Перу · Куско|Три зигзагоподібні тераси з масивними кам’яними стінами; парк відрізняється від міста Куско. Опублікований географічний орієнтир.|Дослідження 01 · документальна довідка. Інтерпретований рельєф та архітектура; сюжетний прохід і камера вигадані. Статус порталу нижче.`;
const zh=`布列塔尼|通道 >13 米，宽约0.8米，高约1.5米；墓室 2.55 × 2.1–2.45 × 1.7 米|A — 已有 IGN 地形；内部平面图已发表，未取得逐石测绘
布列塔尼|修复后的墓丘长140米，宽16和26米，高<2米|A — 现代轮廓区别于古代遗迹
布列塔尼|墓室约2.5米；内侧砌面直径18–20米|A — 古代高度5–6米是假设
布列塔尼|原巨石约21米，估计300–330吨；四个碎片|A — 碎片几何形状尚待测量
布列塔尼|椭圆围地70 × 90米，约100米范围内有11排|B — 须核实各位置
布列塔尼|长350米|B — 缺少单体位置和尺寸
布列塔尼|旧墓丘49 × 15 × 1.6米；石冢II约40 × 30 × 30米；石冢III 50 × 53米|B — 区分考古阶段；https://archeologie.culture.gouv.fr/megalithes/fr/le-cairn-ii
布列塔尼|长72米，宽13–28米，现高6米，11座石墓|B — 古代高度另行估计
布列塔尼|建筑群108 × 98米；复原门廊6米|B — 神庙围界不同；复原状态单独处理
法国|高48.77米，三层，主拱24.50米|B — 须核实完整平面及剖面
法国|133 × 101米；竞技场68 × 38米；60道拱门|B — 须取得看台与入口测绘
法国|舞台墙103 × 37米；舞台61米|B — 补充楼层平面图
埃及 / 莱顿博物馆|4.5 × 8.25 × 6.3米，轴向顺序待确认|A — 官方CC0扫描，145万面；尚未取得认证下载 https://sketchfab.com/3d-models/tempel-van-taffeh-31b1d3dc77b14af8a5bb84d6e24a2271
墨西哥|基座约55.5米，高约30米，九层、四道楼梯|B — 未获许可不得把CC BY-NC扫描纳入商用产品
罗马|内部直径与高度略高于43米；圆孔8.92米；5×28个藻井格|B — 未获许可不得把CC BY-NC-SA扫描纳入商用产品
英格兰|砂岩石环直径30米，高4米，保留六根过梁|B — 官方激光图集；权利和文件待确认 https://historicengland.org.uk/research/results/reports/32-2012
埃及|胡夫：历史基座230.363米，现高约139米。三座金字塔、狮身人面像（约73.5 × 20米）及遗迹。|SRTM地形上的等比例模型；历史尺寸和轮廓为解释性重建，非认证三维测绘或内部复原。
罗马|历史高度约50米|C — 未取得精确椭圆平面图
意大利|尺寸未核实|C — CC BY-NC-SA扫描；未获权利不得商用整合
柬埔寨|尺寸未核实|C — 西侧通道CC BY-NC-SA扫描；未获权利不得商用整合
秘鲁|据报120 × 100 × 30米；需机构证实|C — CC BY-NC-SA扫描；尺寸待确认
雅典|高18米，宽13米|B — 非专业模型，无计量认证
罗马尼亚 · 南喀尔巴阡山|区域高山地形；天然侵蚀的砾岩。公园参考 Babele约2200米，Sfinxul约2225米；未测绘精确尺寸。|虚拟路线 · Copernicus GLO-30 区域地形、近似标记和解释性岩体；真实 Peștera Ialomiței 洞穴，内部场景先教育后虚构。无采集或交易。
秘鲁 · 库斯科|三道锯齿形台地和巨石墙；公园与库斯科市不同。已发表地理参考。|调查01 · 文献参考。地形与建筑为解释性重建；剧情通道和密室为虚构。入口状态见下方。`;
const ar=`بريتاني|ممر >13 م، العرض نحو 0.8 م، الارتفاع نحو 1.5 م؛ الحجرة 2.55 × 2.1–2.45 × 1.7 م|A — تضاريس IGN متوفرة؛ المخطط الداخلي منشور، لم يتم الحصول على مسح حجر بحجر
بريتاني|تل مرمم بطول 140 م؛ عرض 16 و26 م؛ ارتفاع <2 م|A — البصمة الحديثة مختلفة عن المعلم القديم
بريتاني|حجرة نحو 2.5 م؛ كسوة داخلية بقطر 18–20 م|A — الارتفاع القديم 5–6 م افتراضي
بريتاني|كتلة حجرية أصلية نحو 21 م و300–330 طناً تقديراً؛ أربع شظايا|A — هندسة الشظايا لم تُقَس بعد
بريتاني|سياج بيضوي 70 × 90 م؛ 11 صفاً على نحو 100 م|B — يلزم التحقق من المواقع الفردية
بريتاني|الطول 350 م|B — المواقع والأبعاد الفردية غير متوفرة
بريتاني|تل سابق 49 × 15 × 1.6 م؛ كيرن II نحو 40 × 30 × 30 م؛ كيرن III 50 × 53 م|B — تمييز المراحل الأثرية؛ https://archeologie.culture.gouv.fr/megalithes/fr/le-cairn-ii
بريتاني|طول 72 م، عرض 13–28 م، ارتفاع حالي 6 م، 11 دولمن|B — الارتفاع القديم مقدّر بشكل منفصل
بريتاني|مجمع 108 × 98 م؛ رواق معاد البناء 6 م|B — محيط المعبد مختلف؛ حالة إعادة البناء منفصلة
فرنسا|ارتفاع 48.77 م؛ ثلاثة مستويات؛ القوس الرئيسي 24.50 م|B — التحقق من المخطط والمقطع الكاملين
فرنسا|133 × 101 م؛ الساحة 68 × 38 م؛ 60 قوساً|B — الحصول على مسح المدرجات والمداخل
فرنسا|جدار المسرح 103 × 37 م؛ المسرح 61 م|B — استكمال مخطط المستوى
مصر / متحف لايدن|4.5 × 8.25 × 6.3 م، ترتيب المحاور يحتاج تأكيداً|A — مسح رسمي CC0، 1.45 مليون وجه؛ التنزيل الموثق لم يُحصل عليه https://sketchfab.com/3d-models/tempel-van-taffeh-31b1d3dc77b14af8a5bb84d6e24a2271
المكسيك|قاعدة نحو 55.5 م؛ ارتفاع نحو 30 م؛ تسعة مستويات وأربعة سلالم|B — مسح CC BY-NC مستبعد من المنتج التجاري دون ترخيص
روما|قطر وارتفاع داخليان يزيدان قليلاً عن 43 م؛ فتحة 8.92 م؛ 5×28 تجويفاً|B — مسح CC BY-NC-SA مستبعد من المنتج التجاري دون ترخيص
إنجلترا|حلقة صخور سارسن بقطر 30 م؛ ارتفاع 4 م؛ ست عتبات باقية|B — أطلس ليزر رسمي؛ تأكيد الحقوق والملفات https://historicengland.org.uk/research/results/reports/32-2012
مصر|خوفو: قاعدة تاريخية 230.363 م، ارتفاع حالي نحو 139 م. ثلاثة أهرامات وأبو الهول (نحو 73.5 × 20 م) وبقايا.|نموذج بالحجم الحقيقي فوق تضاريس SRTM؛ الأبعاد والبصمات التاريخية تفسيرية، وليس مسحاً ثلاثي الأبعاد معتمداً أو إعادة بناء للداخل.
روما|ارتفاع تاريخي نحو 50 م|C — المخطط البيضوي الدقيق غير متوفر
إيطاليا|الأبعاد غير مؤكدة|C — مسح CC BY-NC-SA؛ لا دمج تجاري دون حقوق
كمبوديا|الأبعاد غير مؤكدة|C — مسح الطريق الغربي CC BY-NC-SA؛ لا دمج تجاري دون حقوق
بيرو|وردت أبعاد 120 × 100 × 30 م؛ تحتاج تأكيداً مؤسسياً|C — مسح CC BY-NC-SA؛ القياسات تحتاج تأكيداً
أثينا|ارتفاع 18 م وعرض 13 م|B — نماذج للهواة دون اعتماد متري
رومانيا · الكاربات الجنوبية|تضاريس ألبية إقليمية؛ صخور رسوبية متآكلة طبيعياً. Babele نحو 2200 م وSfinxul نحو 2225 م وفق الحديقة؛ الأبعاد الدقيقة غير مقيسة.|مسار افتراضي · تضاريس Copernicus GLO-30 إقليمية وعلامات تقريبية وصخور تفسيرية؛ كهف Peștera Ialomiței حقيقي، ومشاهد داخلية تعليمية ثم خيالية. لا جمع أو معاملات.
بيرو · كوسكو|ثلاث مدرجات متعرجة بجدران حجرية ضخمة؛ المتنزه مختلف عن مدينة كوسكو. مرجع جغرافي منشور.|التحقيق 01 · مرجع وثائقي. التضاريس والهندسة تفسيرية؛ الممر والحجرة في القصة خياليان. حالة البوابة أدناه.`;
export const CATALOGUE_EIGHT_EXTRA=Object.freeze(Object.fromEntries(Object.entries({es,de,ru,uk,zh,ar}).map(([k,v])=>[k,Object.freeze(v.split('\n').map(l=>Object.freeze(l.split('|'))))])));
