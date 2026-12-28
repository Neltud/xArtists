import {moduleTopic} from './city-module-locales.mjs';
// Original FR strings are keys; translations are display-only and exact-source guarded.
export const DIALOGUE_LANGS=Object.freeze(['fr','en','es','de','ru','uk','zh','ar']);
const ROWS=Object.freeze({
"Je rassemble les impressions des visiteurs": [
"I collect visitors’ impressions",
"Recopilo las impresiones de los visitantes",
"Ich sammle die Eindrücke der Besucher",
"Я собираю впечатления посетителей",
"Я збираю враження відвідувачів",
"我收集访客的感想",
"أجمع انطباعات الزوار"
],
"Je dessine les ombres des façades": [
"I draw the shadows of façades",
"Dibujo las sombras de las fachadas",
"Ich zeichne die Schatten der Fassaden",
"Я рисую тени фасадов",
"Я малюю тіні фасадів",
"我描绘建筑立面的阴影",
"أرسم ظلال الواجهات"
],
"Je classe mes souvenirs d’expositions": [
"I catalogue my exhibition memories",
"Organizo mis recuerdos de exposiciones",
"Ich ordne meine Ausstellungserinnerungen",
"Я систематизирую воспоминания о выставках",
"Я впорядковую спогади про виставки",
"我整理参观展览的回忆",
"أرتب ذكرياتي عن المعارض"
],
"Je travaille sur un carnet des matières": [
"I work on a materials notebook",
"Trabajo en un cuaderno de materiales",
"Ich arbeite an einem Materialheft",
"Я работаю над блокнотом материалов",
"Я працюю над записником матеріалів",
"我正在编写材料笔记",
"أعمل على دفتر للمواد"
],
"Je raconte les histoires que les quartiers m’inspirent": [
"I tell stories inspired by the neighbourhoods",
"Cuento historias que me inspiran los barrios",
"Ich erzähle Geschichten, die mir die Viertel eingeben",
"Я рассказываю истории, вдохновлённые районами",
"Я розповідаю історії, натхненні районами",
"我讲述街区给我带来的故事",
"أروي القصص التي تلهمني بها الأحياء"
],
"Je fabrique des maquettes imaginaires": [
"I make imaginary scale models",
"Construyo maquetas imaginarias",
"Ich baue imaginäre Modelle",
"Я создаю воображаемые макеты",
"Я створюю уявні макети",
"我制作想象中的模型",
"أصنع مجسمات خيالية"
],
"Je tiens un carnet de croquis": [
"I keep a sketchbook",
"Llevo un cuaderno de bocetos",
"Ich führe ein Skizzenbuch",
"Я веду альбом набросков",
"Я веду альбом ескізів",
"我写绘画速写本",
"أحتفظ بدفتر للرسم"
],
"Je compare les matières des œuvres": [
"I compare the materials of artworks",
"Comparo los materiales de las obras",
"Ich vergleiche die Materialien der Kunstwerke",
"Я сравниваю материалы произведений",
"Я порівнюю матеріали творів",
"我比较艺术作品的材料",
"أقارن مواد الأعمال الفنية"
],
"Je prépare une collection fictive": [
"I prepare a fictional collection",
"Preparo una colección ficticia",
"Ich bereite eine fiktive Sammlung vor",
"Я готовлю вымышленную коллекцию",
"Я готую вигадану колекцію",
"我筹备一个虚构的收藏系列",
"أعد مجموعة خيالية"
],
"Je dessine des silhouettes et des vêtements": [
"I design silhouettes and clothes",
"Dibujo siluetas y prendas",
"Ich entwerfe Silhouetten und Kleidung",
"Я рисую силуэты и одежду",
"Я малюю силуети й одяг",
"我设计人物轮廓和服装",
"أرسم هيئات وملابس"
],
"Je compare des observations et des hypothèses": [
"I compare observations and hypotheses",
"Comparo observaciones e hipótesis",
"Ich vergleiche Beobachtungen und Hypothesen",
"Я сравниваю наблюдения и гипотезы",
"Я порівнюю спостереження й гіпотези",
"我比较观察结果和假设",
"أقارن الملاحظات والفرضيات"
],
"Je garde la trace de mes essais": [
"I keep records of my trials",
"Registro mis ensayos",
"Ich dokumentiere meine Versuche",
"Я записываю результаты испытаний",
"Я записую результати випробувань",
"我记录自己的试验",
"أوثق تجاربي"
],
"Je recherche des informations vérifiables": [
"I look for verifiable information",
"Busco información verificable",
"Ich suche nach überprüfbaren Informationen",
"Я ищу проверяемую информацию",
"Я шукаю перевірювану інформацію",
"我寻找可核实的信息",
"أبحث عن معلومات قابلة للتحقق"
],
"Je dessine les réseaux de la ville": [
"I map the city’s networks",
"Dibujo las redes de la ciudad",
"Ich zeichne die Netzwerke der Stadt",
"Я рисую сети города",
"Я малюю мережі міста",
"我绘制城市网络",
"أرسم شبكات المدينة"
],
"Je documente ce que les machines ne savent pas": [
"I document what machines do not know",
"Documento lo que las máquinas no saben",
"Ich dokumentiere, was Maschinen nicht wissen",
"Я документирую то, чего машины не знают",
"Я документую те, чого машини не знають",
"我记录机器不知道的事",
"أوثق ما لا تعرفه الآلات"
],
"J’étudie la différence entre un prix et une valeur": [
"I study the difference between price and value",
"Estudio la diferencia entre precio y valor",
"Ich untersuche den Unterschied zwischen Preis und Wert",
"Я изучаю разницу между ценой и ценностью",
"Я вивчаю різницю між ціною та цінністю",
"我研究价格与价值的区别",
"أدرس الفرق بين السعر والقيمة"
],
"Je m’exerce à distinguer simulation et réalité": [
"I practise distinguishing simulation from reality",
"Practico distinguir simulación y realidad",
"Ich übe, Simulation und Realität zu unterscheiden",
"Я учусь отличать симуляцию от реальности",
"Я вчуся відрізняти симуляцію від реальності",
"我练习区分模拟与现实",
"أتدرب على التمييز بين المحاكاة والواقع"
],
"Je m’intéresse aux règles de gouvernance": [
"I am interested in governance rules",
"Me interesan las reglas de gobernanza",
"Ich interessiere mich für Governance-Regeln",
"Я интересуюсь правилами управления",
"Я цікавлюся правилами управління",
"我对治理规则感兴趣",
"أهتم بقواعد الحوكمة"
],
"Je note les risques et les conditions des services": [
"I note the risks and conditions of services",
"Anoto los riesgos y condiciones de los servicios",
"Ich notiere Risiken und Bedingungen der Dienste",
"Я записываю риски и условия услуг",
"Я записую ризики й умови послуг",
"我记录服务的风险和条件",
"أسجل مخاطر الخدمات وشروطها"
],
"Je discute des usages de la finance, sans donner d’ordre": [
"I discuss uses of finance without placing orders",
"Debato usos de las finanzas sin emitir órdenes",
"Ich bespreche Finanzanwendungen, ohne Aufträge zu erteilen",
"Я обсуждаю применение финансов, не размещая ордеров",
"Я обговорюю застосування фінансів, не розміщуючи ордерів",
"我讨论金融用途，不下任何订单",
"أناقش استخدامات التمويل دون إصدار أوامر"
],
"Je m’intéresse aux règles de la cité": [
"I am interested in the city’s rules",
"Me interesan las normas de la ciudad",
"Ich interessiere mich für die Regeln der Stadt",
"Я интересуюсь правилами города",
"Я цікавлюся правилами міста",
"我对城市规则感兴趣",
"أهتم بقواعد المدينة"
],
"Je guide les habitants qui cherchent un service": [
"I guide residents looking for a service",
"Oriento a los habitantes que buscan un servicio",
"Ich helfe Bewohnern bei der Suche nach einem Dienst",
"Я помогаю жителям найти услугу",
"Я допомагаю мешканцям знайти послугу",
"我为寻找服务的居民指路",
"أرشد السكان الباحثين عن خدمة"
],
"Je tiens un carnet de démarches fictives": [
"I keep a notebook of fictional procedures",
"Llevo un cuaderno de trámites ficticios",
"Ich führe ein Heft mit fiktiven Verfahren",
"Я веду блокнот вымышленных процедур",
"Я веду записник вигаданих процедур",
"我记录虚构办事流程",
"أحتفظ بدفتر للإجراءات الخيالية"
],
"Je veille à la clarté des informations": [
"I make sure information is clear",
"Velo por la claridad de la información",
"Ich achte auf klare Informationen",
"Я слежу за ясностью информации",
"Я стежу за зрозумілістю інформації",
"我确保信息清晰",
"أحرص على وضوح المعلومات"
],
"Je recueille les histoires du quartier": [
"I collect neighbourhood stories",
"Recopilo historias del barrio",
"Ich sammle Geschichten aus dem Viertel",
"Я собираю истории района",
"Я збираю історії району",
"我收集街区故事",
"أجمع قصص الحي"
],
"Je dessine un lieu pour les rencontres": [
"I design a place for meetings",
"Diseño un lugar para encuentros",
"Ich entwerfe einen Ort für Begegnungen",
"Я проектирую место для встреч",
"Я проєктую місце для зустрічей",
"我设计一个供人相聚的场所",
"أصمم مكانًا للقاءات"
],
"Je prépare une exposition avec mes voisins": [
"I prepare an exhibition with my neighbours",
"Preparo una exposición con mis vecinos",
"Ich bereite eine Ausstellung mit meinen Nachbarn vor",
"Я готовлю выставку вместе с соседями",
"Я готую виставку разом із сусідами",
"我和邻居筹备展览",
"أعد معرضًا مع جيراني"
],
"Je partage des idées de construction": [
"I share construction ideas",
"Comparto ideas de construcción",
"Ich teile Bauideen",
"Я делюсь идеями строительства",
"Я ділюся ідеями будівництва",
"我分享建筑创意",
"أشارك أفكار البناء"
],
"Je prends soin des espaces communs": [
"I look after shared spaces",
"Cuido los espacios comunes",
"Ich kümmere mich um Gemeinschaftsräume",
"Я забочусь об общих пространствах",
"Я дбаю про спільні простори",
"我照顾公共空间",
"أعتني بالمساحات المشتركة"
],
"Je donne un coup de main aux nouveaux visiteurs": [
"I help new visitors",
"Ayudo a los nuevos visitantes",
"Ich helfe neuen Besuchern",
"Я помогаю новым посетителям",
"Я допомагаю новим відвідувачам",
"我帮助新访客",
"أساعد الزوار الجدد"
],
"{origin} près de {place}.": [
"{origin} near {place}.",
"{origin} cerca de {place}.",
"{origin} in der Nähe von {place}.",
"{origin} рядом с {place}.",
"{origin} біля {place}.",
"我在{place}附近，{origin}。",
"{origin} بالقرب من {place}."
],
"On se retrouve près de {place}.": [
"We meet again near {place}.",
"Nos volvemos a encontrar cerca de {place}.",
"Wir treffen uns wieder bei {place}.",
"Мы снова встретились рядом с {place}.",
"Ми знову зустрілися біля {place}.",
"我们又在{place}附近见面了。",
"نلتقي مجددًا بالقرب من {place}."
],
"Bonjour à nouveau, je suis toujours dans mon quartier.": [
"Hello again, I’m still in my neighbourhood.",
"Hola de nuevo, sigo en mi barrio.",
"Hallo wieder, ich bin noch in meinem Viertel.",
"Снова здравствуй, я всё ещё в своём районе.",
"Знову вітаю, я досі у своєму районі.",
"又见面了，我还在自己的街区。",
"مرحبًا مجددًا، ما زلت في حيّي."
],
"Entre dans le lieu pour rencontrer son guide.": [
"Enter the place to meet its guide.",
"Entra en el lugar para conocer a su guía.",
"Betritt den Ort, um seinen Führer zu treffen.",
"Войди внутрь, чтобы встретить проводника.",
"Зайди всередину, щоб зустріти провідника.",
"进入这里，与向导见面。",
"ادخل المكان لتلتقي مرشده."
],
"Tu connais le lieu ; son quiz peut compléter ta découverte.": [
"You know the place; its quiz can complete your discovery.",
"Ya conoces el lugar; su cuestionario puede completar tu descubrimiento.",
"Du kennst den Ort; sein Quiz kann deine Entdeckung ergänzen.",
"Ты знаешь это место; викторина дополнит знакомство.",
"Ти знаєш це місце; вікторина доповнить знайомство.",
"你已了解这里，答题可以完善探索。",
"أنت تعرف المكان؛ يمكن لاختباره أن يكمل اكتشافك."
],
"Tu peux poursuivre vers {place}.": [
"You can continue to {place}.",
"Puedes continuar hacia {place}.",
"Du kannst Richtung {place} weitergehen.",
"Можешь продолжить путь к {place}.",
"Можеш продовжити шлях до {place}.",
"你可以继续前往{place}。",
"يمكنك المتابعة نحو {place}."
],
"Tu as terminé les étapes liées à mon lieu. Explore librement !": [
"You have completed the steps linked to my place. Explore freely!",
"Has completado las etapas relacionadas con mi lugar. ¡Explora libremente!",
"Du hast die Schritte zu meinem Ort abgeschlossen. Erkunde frei!",
"Ты завершил этапы, связанные с моим местом. Исследуй свободно!",
"Ти завершив етапи, пов’язані з моїм місцем. Досліджуй вільно!",
"你已完成与我的地点相关的步骤。自由探索吧！",
"أنهيت المراحل المرتبطة بمكاني. استكشف بحرية!"
],
"Résident {name}": [
"Resident {name}",
"Residente {name}",
"Bewohner {name}",
"Житель {name}",
"Мешканець {name}",
"居民 {name}",
"المقيم {name}"
],
"Poisson fantastique · XA-0267": [
"Fantastic fish · XA-0267",
"Pez fantástico · XA-0267",
"Fantastischer Fisch · XA-0267",
"Фантастическая рыба · XA-0267",
"Фантастична риба · XA-0267",
"奇幻鱼 · XA-0267",
"سمكة خيالية · XA-0267"
],
"Près de {place}, je nage dans l’air comme dans une mer imaginaire, entre les dessins et les rues.": [
"Near {place}, I swim through the air like an imaginary sea, between drawings and streets.",
"Cerca de {place}, nado en el aire como en un mar imaginario, entre dibujos y calles.",
"Nahe {place} schwimme ich durch die Luft wie durch ein imaginäres Meer, zwischen Zeichnungen und Straßen.",
"Рядом с {place} я плыву по воздуху, как по воображаемому морю, среди рисунков и улиц.",
"Біля {place} я пливу повітрям, наче уявним морем, між малюнками й вулицями.",
"在{place}附近，我在画作与街道之间如同在想象的海洋中游弋于空中。",
"بالقرب من {place} أسبح في الهواء كأنه بحر خيالي، بين الرسومات والشوارع."
],
"Nous nous retrouvons, au fil de mon courant d’air.": [
"We meet again, following my air current.",
"Nos reencontramos siguiendo mi corriente de aire.",
"Wir treffen uns wieder, meinem Luftstrom folgend.",
"Мы снова встретились, следуя моему воздушному течению.",
"Ми знову зустрілися, слідуючи моїй повітряній течії.",
"我们循着我的气流再次相遇。",
"نلتقي مجددًا على امتداد تياري الهوائي."
],
"Bonjour à nouveau ; mon courant me ramène dans le quartier.": [
"Hello again; my current brings me back to the neighbourhood.",
"Hola de nuevo; mi corriente me trae de vuelta al barrio.",
"Hallo wieder; meine Strömung bringt mich zurück ins Viertel.",
"Снова здравствуй; течение возвращает меня в район.",
"Знову вітаю; течія повертає мене до району.",
"又见面了；我的气流把我带回街区。",
"مرحبًا مجددًا؛ تياري يعيدني إلى الحي."
],
"Interprétation fantastique 3D du dessin : poisson jaune et olive, museau vermillon, motifs d’encre et pipe indigo imaginaire. Son vol relève de la fiction ; histoire inventée.": [
"Fantastic 3D interpretation of the drawing: yellow and olive fish, vermilion snout, ink motifs and imaginary indigo pipe. Its flight and story are fictional.",
"Interpretación fantástica 3D del dibujo: pez amarillo y oliva, hocico bermellón, motivos de tinta y pipa índigo imaginaria. Su vuelo y su historia son ficción.",
"Fantastische 3D-Interpretation der Zeichnung: gelb-olivfarbener Fisch, zinnoberrote Schnauze, Tintenmotive und imaginäre indigoblaue Pfeife. Flug und Geschichte sind fiktiv.",
"Фантастическая 3D-интерпретация рисунка: жёлто-оливковая рыба, киноварная морда, чернильные мотивы и воображаемая трубка индиго. Полёт и история вымышлены.",
"Фантастична 3D-інтерпретація малюнка: жовто-оливкова риба, кіноварна морда, чорнильні мотиви й уявна люлька індиго. Політ та історія вигадані.",
"画作的奇幻3D诠释：黄橄榄色鱼、朱红吻部、墨水图案和想象的靛蓝烟斗。飞行与故事均属虚构。",
"تفسير خيالي ثلاثي الأبعاد للرسم: سمكة صفراء وزيتونية، وخطم قرمزي، وزخارف حبر وغليون نيلي خيالي. طيرانها وقصتها من الخيال."
],
"Histoire du personnage : fiction. Le statut physique et NFT n’est pas attesté par ce dialogue.": [
"Character story: fiction. This dialogue does not attest physical or NFT status.",
"Historia del personaje: ficción. Este diálogo no acredita el estado físico ni del NFT.",
"Figurengeschichte: Fiktion. Dieser Dialog belegt weder physischen noch NFT-Status.",
"История персонажа: вымысел. Диалог не подтверждает физический статус или статус NFT.",
"Історія персонажа: вигадка. Діалог не підтверджує фізичний статус чи статус NFT.",
"角色故事为虚构。本对话不证明实物或NFT状态。",
"قصة الشخصية خيالية. لا يثبت هذا الحوار الحالة المادية أو حالة NFT."
],
"Accent {accent} extrait de la palette du dessin et repris dans la tenue. Histoire du résident inventée ; sculpture anatomique individuelle en attente.": [
"A {accent} accent taken from the drawing’s palette and used in the outfit. The resident’s story is fictional; an individual anatomical sculpture is pending.",
"Acento {accent} tomado de la paleta del dibujo y usado en la ropa. Historia ficticia; escultura anatómica individual pendiente.",
"Ein {accent} Akzent aus der Farbpalette der Zeichnung, übernommen in die Kleidung. Geschichte fiktiv; individuelle anatomische Skulptur steht aus.",
"Акцент {accent} из палитры рисунка использован в одежде. История вымышлена; индивидуальная анатомическая скульптура ещё не готова.",
"Акцент {accent} з палітри малюнка використаний в одязі. Історія вигадана; індивідуальна анатомічна скульптура ще не готова.",
"服装采用画作调色板中的{accent}点缀色。居民故事为虚构；个体解剖雕塑尚待完成。",
"لمسة بلون {accent} مأخوذة من لوحة ألوان الرسم واستُخدمت في الزي. قصة المقيم خيالية؛ النحت التشريحي الفردي قيد الانتظار."
],
"carmin": [
"carmine",
"carmín",
"karminrot",
"кармин",
"кармін",
"胭脂红",
"قرمزي"
],
"ocre": [
"ochre",
"ocre",
"ocker",
"охра",
"охра",
"赭石",
"مغرة"
],
"doré": [
"gold",
"dorado",
"golden",
"золото",
"золото",
"金色",
"ذهبي"
],
"vert": [
"green",
"verde",
"grün",
"зелёный",
"зелений",
"绿色",
"أخضر"
],
"turquoise": [
"turquoise",
"turquesa",
"türkis",
"бирюзовый",
"бірюзовий",
"绿松石色",
"فيروزي"
],
"cyan": [
"cyan",
"cian",
"cyan",
"циан",
"ціан",
"青色",
"سماوي"
],
"bleu": [
"blue",
"azul",
"blau",
"синий",
"синій",
"蓝色",
"أزرق"
],
"violet": [
"violet",
"violeta",
"violett",
"фиолетовый",
"фіолетовий",
"紫色",
"بنفسجي"
],
"rose": [
"pink",
"rosa",
"rosa",
"розовый",
"рожевий",
"粉色",
"وردي"
],
"minéral": [
"mineral",
"mineral",
"mineralisch",
"минеральный",
"мінеральний",
"矿物色",
"معدني"
],
"L’Archiviste des Brumes": [
"The Archivist of Mists",
"El Archivista de las Brumas",
"Der Archivar der Nebel",
"Архивариус туманов",
"Архіваріус туманів",
"迷雾档案员",
"أمين أرشيف الضباب"
],
"Approche. La lumière dit où regarder, pas ce qu’il faut voir. Commence par la galerie 01.": [
"Come closer. Light tells you where to look, not what to see. Start with gallery 01.",
"Acércate. La luz te dice dónde mirar, no qué ver. Empieza por la galería 01.",
"Komm näher. Das Licht sagt dir, wohin du schauen sollst, nicht was du sehen sollst. Beginne mit Galerie 01.",
"Подойди. Свет говорит, куда смотреть, а не что увидеть. Начни с галереи 01.",
"Підійди. Світло підказує, куди дивитися, а не що бачити. Почни з галереї 01.",
"靠近些。光告诉你往哪里看，而非看见什么。从01号画廊开始。",
"اقترب. يخبرك الضوء أين تنظر، لا ماذا ترى. ابدأ بالمعرض 01."
],
"Tu as pris le temps de regarder. Les détails deviennent des indices quand on les relie.": [
"You took time to look. Details become clues when we connect them.",
"Te has tomado el tiempo de mirar. Los detalles se convierten en pistas al relacionarlos.",
"Du hast dir Zeit zum Schauen genommen. Details werden zu Hinweisen, wenn man sie verbindet.",
"Ты нашёл время присмотреться. Детали становятся подсказками, когда их связывают.",
"Ти знайшов час придивитися. Деталі стають підказками, коли їх поєднують.",
"你花了时间观察。将细节联系起来，它们就成了线索。",
"أخذت وقتك للنظر. تصبح التفاصيل أدلة حين نربطها."
],
"Te revoilà. Approche-toi d’un cartel dans la galerie : le musée se lit de près.": [
"You’re back. Approach a label in the gallery: a museum is read up close.",
"Has vuelto. Acércate a una cartela en la galería: el museo se lee de cerca.",
"Da bist du wieder. Geh zu einem Schild in der Galerie: Das Museum liest man aus der Nähe.",
"Ты вернулся. Подойди к этикетке в галерее: музей читают вблизи.",
"Ти повернувся. Підійди до етикетки в галереї: музей читають зблизька.",
"你回来了。走近画廊中的展签：博物馆需要近距离阅读。",
"ها أنت مجددًا. اقترب من بطاقة في المعرض؛ يُقرأ المتحف عن قرب."
],
"Tu m’as enfin remarqué.": [
"You finally noticed me.",
"Por fin me has visto.",
"Du hast mich endlich bemerkt.",
"Наконец ты меня заметил.",
"Нарешті ти мене помітив.",
"你终于注意到我了。",
"لاحظتني أخيرًا."
],
"La nuit révèle les détails oubliés.": [
"Night reveals forgotten details.",
"La noche revela detalles olvidados.",
"Die Nacht enthüllt vergessene Details.",
"Ночь раскрывает забытые детали.",
"Ніч відкриває забуті деталі.",
"夜晚揭示被遗忘的细节。",
"يكشف الليل التفاصيل المنسية."
],
"Nous nous retrouvons.": [
"We meet again.",
"Nos reencontramos.",
"Wir treffen uns wieder.",
"Мы снова встретились.",
"Ми знову зустрілися.",
"我们又见面了。",
"نلتقي مجددًا."
],
"Les oiseaux évitent parfois une lumière que tu ne vois pas. Le laboratoire contient un indice. Observe, ne touche à rien.": [
"Birds sometimes avoid a light you cannot see. The laboratory holds a clue. Observe, touch nothing.",
"Las aves a veces evitan una luz que no ves. El laboratorio contiene una pista. Observa, no toques nada.",
"Vögel meiden manchmal ein Licht, das du nicht siehst. Das Labor birgt einen Hinweis. Beobachte, berühre nichts.",
"Птицы иногда избегают света, которого ты не видишь. В лаборатории есть подсказка. Наблюдай, ничего не трогай.",
"Птахи іноді уникають світла, якого ти не бачиш. У лабораторії є підказка. Спостерігай, нічого не торкайся.",
"鸟有时避开你看不到的光。实验室里有线索。观察，不要触碰。",
"تتجنب الطيور أحيانًا ضوءًا لا تراه. يحتوي المختبر على دليل. راقب ولا تلمس شيئًا."
],
"Chaque œuvre garde une trace de son passage. Cherche les salles du musée : une mémoire y attend ton regard.": [
"Each work keeps a trace of its passage. Seek the museum rooms: a memory awaits your gaze.",
"Cada obra conserva una huella de su paso. Busca las salas del museo: un recuerdo espera tu mirada.",
"Jedes Werk bewahrt eine Spur. Suche die Museumsräume: Eine Erinnerung wartet auf deinen Blick.",
"Каждое произведение хранит след своего пути. Ищи залы музея: память ждёт твоего взгляда.",
"Кожен твір зберігає слід свого шляху. Шукай зали музею: пам’ять чекає твого погляду.",
"每件作品都留下痕迹。去找博物馆展厅：有一段记忆等待你的目光。",
"يحتفظ كل عمل بأثر مروره. ابحث عن قاعات المتحف؛ ثمة ذكرى تنتظر نظرتك."
],
"Les secrets d’une ville ne sont pas dans ses machines, mais dans ses rencontres. La Galerie collective pourrait t’éclairer.": [
"A city’s secrets lie not in its machines but in its encounters. The Collective Gallery might enlighten you.",
"Los secretos de una ciudad no están en sus máquinas, sino en sus encuentros. La Galería colectiva podría orientarte.",
"Die Geheimnisse einer Stadt liegen nicht in ihren Maschinen, sondern in Begegnungen. Die Kollektivgalerie könnte dir helfen.",
"Секреты города не в машинах, а во встречах. Коллективная галерея может подсказать тебе ответ.",
"Таємниці міста не в машинах, а в зустрічах. Колективна галерея може допомогти тобі.",
"城市的秘密不在机器中，而在相遇之中。集体画廊也许能启发你。",
"أسرار المدينة ليست في آلاتها بل في لقاءاتها. قد ينير المعرض الجماعي طريقك."
],
"Tu as relié trois fragments de la ville. Continue d’observer : les habitants inventent chaque jour de nouvelles histoires.": [
"You connected three fragments of the city. Keep observing: residents invent new stories every day.",
"Has conectado tres fragmentos de la ciudad. Sigue observando: los habitantes inventan historias nuevas cada día.",
"Du hast drei Fragmente der Stadt verbunden. Beobachte weiter: Bewohner erfinden täglich neue Geschichten.",
"Ты связал три фрагмента города. Продолжай наблюдать: жители каждый день придумывают новые истории.",
"Ти поєднав три фрагменти міста. Продовжуй спостерігати: мешканці щодня вигадують нові історії.",
"你已连接城市的三个片段。继续观察：居民每天都会创造新故事。",
"ربطت ثلاثة أجزاء من المدينة. واصل المراقبة؛ يخترع السكان قصصًا جديدة كل يوم."
],
"xOrus · guide de recherche": [
"xOrus · research guide",
"xOrus · guía de investigación",
"xOrus · Forschungsführer",
"xOrus · проводник по исследованиям",
"xOrus · провідник досліджень",
"xOrus · 研究向导",
"xOrus · مرشد البحث"
],
"LIA · guide des agents": [
"LIA · agent guide",
"LIA · guía de agentes",
"LIA · Agentenführer",
"LIA · проводник по агентам",
"LIA · провідник агентів",
"LIA · 智能体向导",
"LIA · مرشد الوكلاء"
],
"Je suis le guide local de la Tour xOrus. Le mode paper observe et simule, il ne passe aucun ordre. Quand les données ne suffisent pas, l’abstention est une décision valable. Consulte le terminal pour les sources et l’état réellement disponible ; je ne prétends pas connaître un cours ou un signal en direct.": [
"I am the local guide of xOrus Tower. Paper mode observes and simulates; it places no orders. When data are insufficient, abstaining is a valid choice. Check the terminal for sources and actual availability; I do not claim to know live prices or signals.",
"Soy el guía local de la Torre xOrus. El modo paper observa y simula; no emite órdenes. Si faltan datos, abstenerse es válido. Consulta el terminal para ver fuentes y disponibilidad real; no afirmo conocer cotizaciones ni señales en directo.",
"Ich bin der lokale Führer des xOrus-Turms. Der Paper-Modus beobachtet und simuliert; er platziert keine Aufträge. Bei unzureichenden Daten ist Enthaltung gültig. Prüfe Quellen und tatsächliche Verfügbarkeit am Terminal; ich behaupte nicht, Live-Kurse oder Signale zu kennen.",
"Я местный проводник башни xOrus. Режим paper наблюдает и моделирует, не размещая ордеров. При недостатке данных воздержаться — допустимое решение. Проверь источники и реальную доступность на терминале; я не утверждаю, что знаю котировки или сигналы в реальном времени.",
"Я місцевий провідник вежі xOrus. Режим paper спостерігає та моделює, не розміщуючи ордерів. За браку даних утриматися — прийнятне рішення. Перевір джерела й реальну доступність на терміналі; я не стверджую, що знаю котирування чи сигнали наживо.",
"我是xOrus塔的本地向导。模拟模式只观察和模拟，不下任何订单。数据不足时，选择不行动也是有效决定。请查看终端的来源与实际可用状态；我不声称知道实时价格或信号。",
"أنا المرشد المحلي لبرج xOrus. وضع المحاكاة يراقب ويحاكي ولا يصدر أي أوامر. عندما لا تكفي البيانات، فالامتناع قرار صالح. راجع المحطة للمصادر والحالة المتاحة فعليًا؛ لا أدّعي معرفة الأسعار أو الإشارات المباشرة."
],
"Je suis LIA, personnage d’orientation de l’Agence Pulse · Yield · Sentinel. Un agent doit annoncer ses sources, ses permissions et ses limites. Sentinel peut retenir une décision risquée. Ici je ne signe rien, ne demande aucune clé et n’exécute pas de transaction. Pour consulter les services, utilise le terminal de l’agence.": [
"I am LIA, the orientation character of the Pulse · Yield · Sentinel Agency. An agent must disclose its sources, permissions and limits. Sentinel can withhold a risky decision. Here I sign nothing, request no keys and execute no transactions. Use the agency terminal to consult services.",
"Soy LIA, personaje de orientación de la Agencia Pulse · Yield · Sentinel. Un agente debe declarar sus fuentes, permisos y límites. Sentinel puede retener una decisión arriesgada. Aquí no firmo nada, no pido claves ni ejecuto transacciones. Consulta los servicios en el terminal de la agencia.",
"Ich bin LIA, Orientierungsfigur der Agentur Pulse · Yield · Sentinel. Ein Agent muss Quellen, Berechtigungen und Grenzen nennen. Sentinel kann riskante Entscheidungen zurückhalten. Hier unterschreibe ich nichts, verlange keine Schlüssel und führe keine Transaktionen aus. Nutze das Terminal der Agentur für Dienste.",
"Я LIA, персонаж-проводник агентства Pulse · Yield · Sentinel. Агент должен раскрывать источники, разрешения и ограничения. Sentinel может задержать рискованное решение. Здесь я ничего не подписываю, не запрашиваю ключи и не выполняю транзакции. Пользуйся терминалом агентства для просмотра услуг.",
"Я LIA, персонаж-провідник агентства Pulse · Yield · Sentinel. Агент має повідомляти про джерела, дозволи й обмеження. Sentinel може затримати ризиковане рішення. Тут я нічого не підписую, не прошу ключів і не виконую транзакцій. Скористайся терміналом агентства, щоб переглянути послуги.",
"我是LIA，Pulse · Yield · Sentinel机构的引导角色。智能体必须说明其来源、权限与限制。Sentinel可以暂缓有风险的决定。在这里我不签署任何内容、不索取密钥、不执行交易。请通过机构终端查看服务。",
"أنا LIA، شخصية التوجيه في وكالة Pulse · Yield · Sentinel. يجب على الوكيل الإفصاح عن مصادره وصلاحياته وحدوده. يمكن لـ Sentinel إيقاف قرار محفوف بالمخاطر. هنا لا أوقّع شيئًا ولا أطلب مفاتيح ولا أنفذ معاملات. استخدم محطة الوكالة للاطلاع على الخدمات."
],
"Dans Culture City, je dessine des tenues et compose des lignes de cuivre et d’ivoire.": [
"In Culture City, I design outfits and compose copper and ivory lines.",
"En Culture City diseño prendas y compongo líneas de cobre y marfil.",
"In Culture City entwerfe ich Kleidung und komponiere Kupfer- und Elfenbeinlinien.",
"В Culture City я рисую наряды и линии меди и слоновой кости.",
"У Culture City я малюю вбрання та лінії міді й слонової кістки.",
"在Culture City，我设计服饰并构成铜色和象牙色线条。",
"في Culture City أصمم الأزياء وأؤلف خطوطًا نحاسية وعاجية."
],
"Dans Culture City, j’observe les cycles de lumière et leurs reflets dans les galeries.": [
"In Culture City, I observe cycles of light and their reflections in galleries.",
"En Culture City observo los ciclos de luz y sus reflejos en las galerías.",
"In Culture City beobachte ich Lichtzyklen und ihre Spiegelungen in Galerien.",
"В Culture City я наблюдаю циклы света и их отражения в галереях.",
"У Culture City я спостерігаю цикли світла та їхні відображення в галереях.",
"在Culture City，我观察光的周期及其在画廊中的反射。",
"في Culture City أراقب دورات الضوء وانعكاساتها في المعارض."
],
"Dans Culture City, je parcours les rues en notant les lignes et les rythmes des façades.": [
"In Culture City, I walk the streets noting the lines and rhythms of façades.",
"En Culture City recorro las calles anotando las líneas y ritmos de las fachadas.",
"In Culture City gehe ich durch die Straßen und notiere Linien und Rhythmen der Fassaden.",
"В Culture City я хожу по улицам, отмечая линии и ритмы фасадов.",
"У Culture City я ходжу вулицями, занотовуючи лінії та ритми фасадів.",
"在Culture City，我走遍街道，记录建筑立面的线条与节奏。",
"في Culture City أجوب الشوارع وأسجل خطوط الواجهات وإيقاعاتها."
],
"Dans Culture City, je consacre mes carnets aux matières et aux nuances de cuivre.": [
"In Culture City, I devote my notebooks to materials and shades of copper.",
"En Culture City dedico mis cuadernos a los materiales y matices del cobre.",
"In Culture City widme ich meine Hefte Materialien und Kupfertönen.",
"В Culture City я посвящаю блокноты материалам и оттенкам меди.",
"У Culture City я присвячую записники матеріалам і відтінкам міді.",
"在Culture City，我的笔记专注于材料和铜色的层次。",
"في Culture City أخصص دفاتري للمواد ودرجات النحاس."
],
"Dans Culture City, j’écoute les sons du quartier et j’imagine la musique qui accompagne les œuvres.": [
"In Culture City, I listen to neighbourhood sounds and imagine music accompanying artworks.",
"En Culture City escucho los sonidos del barrio e imagino música para acompañar las obras.",
"In Culture City höre ich die Klänge des Viertels und stelle mir Musik zu Kunstwerken vor.",
"В Culture City я слушаю звуки района и воображаю музыку, сопровождающую произведения.",
"У Culture City я слухаю звуки району й уявляю музику, що супроводжує твори.",
"在Culture City，我聆听街区声音并想象伴随艺术作品的音乐。",
"في Culture City أستمع لأصوات الحي وأتخيل الموسيقى المصاحبة للأعمال الفنية."
],
"Dans Culture City, j’aime les rencontres entre art et mode. Je dessine les compositions asymétriques dans mon carnet.": [
"In Culture City, I love encounters between art and fashion. I draw asymmetric compositions in my notebook.",
"En Culture City me gustan los encuentros entre arte y moda. Dibujo composiciones asimétricas en mi cuaderno.",
"In Culture City liebe ich Begegnungen von Kunst und Mode. Ich zeichne asymmetrische Kompositionen in mein Heft.",
"В Culture City я люблю встречу искусства и моды. Рисую асимметричные композиции в блокноте.",
"У Culture City я люблю зустріч мистецтва й моди. Малюю асиметричні композиції в записнику.",
"在Culture City，我喜欢艺术与时尚相遇。我在笔记中绘制非对称构图。",
"في Culture City أحب لقاء الفن والموضة. أرسم تكوينات غير متناظرة في دفتري."
],
"Dans Culture City, je dessine des silhouettes à partir d’ombres, de lignes et d’ornements.": [
"In Culture City, I draw silhouettes from shadows, lines and ornaments.",
"En Culture City dibujo siluetas a partir de sombras, líneas y ornamentos.",
"In Culture City zeichne ich Silhouetten aus Schatten, Linien und Ornamenten.",
"В Culture City я рисую силуэты из теней, линий и орнаментов.",
"У Culture City я малюю силуети з тіней, ліній та орнаментів.",
"在Culture City，我用阴影、线条和装饰绘制轮廓。",
"في Culture City أرسم هيئات من الظلال والخطوط والزخارف."
],
"Dans Culture City, j’explore les relations entre les couleurs et les rythmes de la ville.": [
"In Culture City, I explore relationships between colours and city rhythms.",
"En Culture City exploro las relaciones entre colores y ritmos de la ciudad.",
"In Culture City erforsche ich Beziehungen zwischen Farben und Stadtrhythmen.",
"В Culture City я исследую связь цветов и городских ритмов.",
"У Culture City я досліджую зв’язок кольорів та міських ритмів.",
"在Culture City，我探索色彩与城市节奏之间的关系。",
"في Culture City أستكشف العلاقات بين الألوان وإيقاعات المدينة."
],
"Dans Culture City, j’étudie la lumière des matières et les contrastes de l’encre.": [
"In Culture City, I study light on materials and contrasts of ink.",
"En Culture City estudio la luz de los materiales y los contrastes de la tinta.",
"In Culture City untersuche ich Licht auf Materialien und Tintenkontraste.",
"В Culture City я изучаю свет на материалах и контрасты чернил.",
"У Culture City я вивчаю світло на матеріалах і контрасти чорнила.",
"在Culture City，我研究材料上的光和墨色对比。",
"في Culture City أدرس ضوء المواد وتباينات الحبر."
],
"Dans Culture City, j’explore les motifs naturels et la rencontre de la couleur et de l’encre.": [
"In Culture City, I explore natural motifs and encounters between colour and ink.",
"En Culture City exploro motivos naturales y el encuentro del color y la tinta.",
"In Culture City erforsche ich Naturmotive und das Zusammentreffen von Farbe und Tinte.",
"В Culture City я исследую природные мотивы и встречу цвета с чернилами.",
"У Culture City я досліджую природні мотиви й зустріч кольору та чорнила.",
"在Culture City，我探索自然图案以及色彩与墨水的相遇。",
"في Culture City أستكشف الزخارف الطبيعية ولقاء اللون بالحبر."
],
"Dans Culture City, j’observe les spirales et les formes de l’eau dans les arts.": [
"In Culture City, I observe spirals and forms of water in art.",
"En Culture City observo las espirales y formas del agua en el arte.",
"In Culture City beobachte ich Spiralen und Wasserformen in der Kunst.",
"В Culture City я наблюдаю спирали и формы воды в искусстве.",
"У Culture City я спостерігаю спіралі й форми води в мистецтві.",
"在Culture City，我观察艺术中的螺旋和水的形态。",
"في Culture City أراقب اللوالب وأشكال الماء في الفنون."
],
"Dans Culture City, je m’intéresse aux géométries expressives et aux signes dessinés.": [
"In Culture City, I am interested in expressive geometries and drawn signs.",
"En Culture City me interesan las geometrías expresivas y los signos dibujados.",
"In Culture City interessiere ich mich für expressive Geometrien und gezeichnete Zeichen.",
"В Culture City я интересуюсь выразительной геометрией и нарисованными знаками.",
"У Culture City я цікавлюся виразною геометрією й намальованими знаками.",
"在Culture City，我对富有表现力的几何和绘制的符号感兴趣。",
"في Culture City أهتم بالأشكال الهندسية التعبيرية والعلامات المرسومة."
],
"Dans Culture City, je dessine les ombres, les reflets et les lignes de l’architecture.": [
"In Culture City, I draw shadows, reflections and architectural lines.",
"En Culture City dibujo las sombras, reflejos y líneas de la arquitectura.",
"In Culture City zeichne ich Schatten, Spiegelungen und Linien der Architektur.",
"В Culture City я рисую тени, отражения и архитектурные линии.",
"У Culture City я малюю тіні, відображення та архітектурні лінії.",
"在Culture City，我描绘建筑的阴影、倒影与线条。",
"في Culture City أرسم الظلال والانعكاسات وخطوط العمارة."
],
"Dans Culture City, je suis une guide des lumières. Mon disque solaire et mes mèches bleues viennent du dessin d’origine.": [
"In Culture City, I am a guide of lights. My solar disc and blue locks come from the original drawing.",
"En Culture City soy guía de luces. Mi disco solar y mechones azules proceden del dibujo original.",
"In Culture City bin ich eine Lichtführerin. Meine Sonnenscheibe und blauen Haarsträhnen stammen aus der Originalzeichnung.",
"В Culture City я проводница света. Мой солнечный диск и синие пряди взяты из оригинального рисунка.",
"У Culture City я провідниця світла. Мій сонячний диск і сині пасма походять з оригінального малюнка.",
"在Culture City，我是光的向导。太阳圆盘和蓝色发绺来自原画。",
"في Culture City أنا مرشدة الأضواء. قرصي الشمسي وخصلاتي الزرقاء مستمدان من الرسم الأصلي."
],
"Dans Culture City, j’assemble les signes et les couleurs du ciel dans mes carnets. Ma couronne de rameaux s’inspire du dessin d’origine.": [
"In Culture City, I assemble signs and sky colours in my notebooks. My crown of branches is inspired by the original drawing.",
"En Culture City reúno signos y colores del cielo en mis cuadernos. Mi corona de ramas se inspira en el dibujo original.",
"In Culture City sammle ich Zeichen und Himmelsfarben in meinen Heften. Meine Zweigkrone ist von der Originalzeichnung inspiriert.",
"В Culture City я собираю знаки и цвета неба в блокнотах. Моя корона из ветвей вдохновлена оригинальным рисунком.",
"У Culture City я збираю знаки й кольори неба в записниках. Моя корона з гілок натхненна оригінальним малюнком.",
"在Culture City，我在笔记中组合天空的符号与色彩。枝条冠饰灵感来自原画。",
"في Culture City أجمع علامات السماء وألوانها في دفاتري. تاج الأغصان مستوحى من الرسم الأصلي."
],
"Dans Culture City, je recueille les histoires du jardin. Ma coiffe verte et mes boucles sont inspirées du dessin d’origine.": [
"In Culture City, I collect garden stories. My green headwear and curls are inspired by the original drawing.",
"En Culture City recopilo historias del jardín. Mi tocado verde y mis rizos se inspiran en el dibujo original.",
"In Culture City sammle ich Gartengeschichten. Meine grüne Kopfbedeckung und Locken sind von der Originalzeichnung inspiriert.",
"В Culture City я собираю истории сада. Мой зелёный головной убор и локоны вдохновлены оригинальным рисунком.",
"У Culture City я збираю історії саду. Мій зелений головний убір і кучері натхненні оригінальним малюнком.",
"在Culture City，我收集花园故事。绿色头饰和卷发灵感来自原画。",
"في Culture City أجمع قصص الحديقة. غطاء رأسي الأخضر وتجعيداتي مستوحاة من الرسم الأصلي."
],
"Dans Culture City, je dessine des objets pour les ateliers et collectionne les motifs de la ville. Mes ornements prolongent ceux du dessin d’origine.": [
"In Culture City, I design objects for workshops and collect city motifs. My ornaments extend those of the original drawing.",
"En Culture City diseño objetos para talleres y colecciono motivos de la ciudad. Mis ornamentos prolongan los del dibujo original.",
"In Culture City entwerfe ich Objekte für Werkstätten und sammle Stadtmotive. Meine Ornamente führen die der Originalzeichnung fort.",
"В Culture City я рисую предметы для мастерских и собираю городские мотивы. Мои украшения продолжают мотивы оригинального рисунка.",
"У Culture City я малюю предмети для майстерень і збираю міські мотиви. Мої орнаменти продовжують мотиви оригінального малюнка.",
"在Culture City，我为工作室设计物品并收集城市图案。我的装饰延续原画的装饰。",
"في Culture City أصمم أشياء للورش وأجمع زخارف المدينة. زخارفي امتداد لزخارف الرسم الأصلي."
],
"Dans Culture City, je veille sur les œuvres et les souvenirs. Ma parure dorée reprend les motifs du dessin d’origine.": [
"In Culture City, I care for artworks and memories. My gold jewellery echoes motifs of the original drawing.",
"En Culture City cuido obras y recuerdos. Mi adorno dorado retoma los motivos del dibujo original.",
"In Culture City wache ich über Kunstwerke und Erinnerungen. Mein goldener Schmuck greift Motive der Originalzeichnung auf.",
"В Culture City я берегу произведения и воспоминания. Мои золотые украшения повторяют мотивы оригинального рисунка.",
"У Culture City я бережу твори й спогади. Мої золоті прикраси повторюють мотиви оригінального малюнка.",
"在Culture City，我守护艺术作品与记忆。金色饰品呼应原画图案。",
"في Culture City أرعى الأعمال والذكريات. حليي الذهبية تكرر زخارف الرسم الأصلي."
],
"Dans Culture City, je cherche l’harmonie des couleurs dans les architectures. Ma coiffe asymétrique et mes paupières colorées viennent du dessin d’origine.": [
"In Culture City, I seek harmony of colours in architecture. My asymmetric headwear and coloured eyelids come from the original drawing.",
"En Culture City busco la armonía de colores en la arquitectura. Mi tocado asimétrico y mis párpados coloreados proceden del dibujo original.",
"In Culture City suche ich Farbharmonie in Architektur. Meine asymmetrische Kopfbedeckung und farbigen Lider stammen aus der Originalzeichnung.",
"В Culture City я ищу гармонию цветов в архитектуре. Мой асимметричный головной убор и цветные веки взяты из оригинального рисунка.",
"У Culture City я шукаю гармонію кольорів в архітектурі. Мій асиметричний головний убір і кольорові повіки походять з оригінального малюнка.",
"在Culture City，我寻求建筑中色彩的和谐。非对称头饰和彩色眼睑来自原画。",
"في Culture City أبحث عن تناغم الألوان في العمارة. غطاء رأسي غير المتناظر وجفوني الملونة مستمدة من الرسم الأصلي."
],
"Médiatrice des collections": [
"Collections mediator",
"Mediadora de colecciones",
"Sammlungsvermittlerin",
"Медиатор коллекций",
"Медіаторка колекцій",
"藏品讲解员",
"وسيطة المجموعات"
],
"Historien du patrimoine": [
"Heritage historian",
"Historiador del patrimonio",
"Kulturerbehistoriker",
"Историк наследия",
"Історик спадщини",
"文化遗产历史学者",
"مؤرخ التراث"
],
"Ingénieur des jumeaux numériques": [
"Digital twin engineer",
"Ingeniero de gemelos digitales",
"Ingenieur für digitale Zwillinge",
"Инженер цифровых двойников",
"Інженер цифрових двійників",
"数字孪生工程师",
"مهندس التوائم الرقمية"
],
"Artiste de l’atelier": [
"Workshop artist",
"Artista del taller",
"Atelierkünstlerin",
"Художница мастерской",
"Художниця майстерні",
"工作室艺术家",
"فنانة الورشة"
],
"Documentaliste MultiversX": [
"MultiversX documentalist",
"Documentalista de MultiversX",
"MultiversX-Dokumentarin",
"Документалист MultiversX",
"Документалістка MultiversX",
"MultiversX资料员",
"أخصائية توثيق MultiversX"
],
"Tu as réussi tous mes petits exercices. On peut les réviser.": [
"You completed all my little exercises. We can review them.",
"Has superado todos mis pequeños ejercicios. Podemos repasarlos.",
"Du hast alle meine kleinen Übungen geschafft. Wir können sie wiederholen.",
"Ты выполнил все мои небольшие упражнения. Можем повторить их.",
"Ти виконав усі мої невеликі вправи. Можемо повторити їх.",
"你已完成我的所有小练习。我们可以复习。",
"أنجزت كل تماريني الصغيرة. يمكننا مراجعتها."
],
"Reprenons là où nous en étions.": [
"Let’s pick up where we left off.",
"Retomemos donde lo dejamos.",
"Machen wir dort weiter, wo wir aufgehört haben.",
"Продолжим с того места, где остановились.",
"Продовжимо з того місця, де зупинилися.",
"我们从上次停下的地方继续。",
"لنتابع من حيث توقفنا."
],
"Je termine un échange avec mon collègue. Viens étudier avec nous.": [
"I’m finishing a discussion with my colleague. Come study with us.",
"Estoy terminando una conversación con mi colega. Ven a estudiar con nosotros.",
"Ich beende gerade ein Gespräch mit meinem Kollegen. Lerne mit uns.",
"Я заканчиваю беседу с коллегой. Приходи заниматься с нами.",
"Я завершую розмову з колегою. Приходь вчитися з нами.",
"我正在和同事结束讨论。来和我们一起学习吧。",
"أنهي حديثًا مع زميلي. تعال لتدرس معنا."
],
"Bienvenue à l’Académie. J’ai quelques repères à partager.": [
"Welcome to the Academy. I have a few pointers to share.",
"Bienvenido a la Academia. Tengo algunos puntos que compartir.",
"Willkommen in der Akademie. Ich habe einige Orientierungspunkte zu teilen.",
"Добро пожаловать в Академию. У меня есть несколько ориентиров.",
"Ласкаво просимо до Академії. Маю кілька орієнтирів.",
"欢迎来到学院。我有一些知识要分享。",
"أهلًا بك في الأكاديمية. لدي بعض النقاط لأشاركها."
],
"Tu as déjà accompli la mission de l’Académie.": [
"You have already completed the Academy mission.",
"Ya has completado la misión de la Academia.",
"Du hast die Akademie-Mission bereits abgeschlossen.",
"Ты уже выполнил миссию Академии.",
"Ти вже виконав місію Академії.",
"你已完成学院任务。",
"لقد أتممت مهمة الأكاديمية بالفعل."
],
"Tu connais déjà ce lieu ; complète ta visite à ton rythme.": [
"You know this place already; finish your visit at your own pace.",
"Ya conoces este lugar; completa tu visita a tu ritmo.",
"Du kennst diesen Ort schon; beende deinen Besuch in deinem Tempo.",
"Ты уже знаешь это место; заверши посещение в своём темпе.",
"Ти вже знаєш це місце; заверши відвідування у своєму темпі.",
"你已经熟悉这里，按自己的节奏完成参观。",
"أنت تعرف هذا المكان؛ أكمل زيارتك بالوتيرة التي تناسبك."
],
"Tu peux ensuite découvrir le lieu en 3D.": [
"You can then explore the place in 3D.",
"Después puedes descubrir el lugar en 3D.",
"Anschließend kannst du den Ort in 3D entdecken.",
"Затем можешь исследовать место в 3D.",
"Потім можеш дослідити місце у 3D.",
"然后你可以在3D中探索这里。",
"يمكنك بعد ذلك اكتشاف المكان ثلاثي الأبعاد."
],
"Bien compris. Repère acquis.": [
"Well understood. Key point learned.",
"Bien entendido. Punto aprendido.",
"Gut verstanden. Orientierungspunkt gelernt.",
"Хорошо понято. Ориентир усвоен.",
"Добре зрозуміло. Орієнтир засвоєно.",
"理解正确。已掌握要点。",
"فهم جيد. تم اكتساب النقطة المعرفية."
],
"Pas encore. Relis le repère et essaie une autre réponse.": [
"Not yet. Read the key point again and try another answer.",
"Todavía no. Relee el punto clave e intenta otra respuesta.",
"Noch nicht. Lies den Hinweis erneut und versuche eine andere Antwort.",
"Пока нет. Перечитай ориентир и попробуй другой ответ.",
"Ще ні. Перечитай орієнтир і спробуй іншу відповідь.",
"还不对。重读要点，尝试另一个答案。",
"ليس بعد. أعد قراءة النقطة وجرب إجابة أخرى."
],
"Conversation pédagogique de l’Académie": [
"Academy learning conversation",
"Conversación educativa de la Academia",
"Lerngespräch der Akademie",
"Учебная беседа Академии",
"Навчальна бесіда Академії",
"学院教学对话",
"حوار الأكاديمية التعليمي"
],
"Simulation locale scénarisée · personnage fictif, sources pédagogiques vérifiables.": [
"Local scripted simulation · fictional character, verifiable educational sources.",
"Simulación local guionizada · personaje ficticio, fuentes educativas verificables.",
"Lokale skriptbasierte Simulation · fiktive Figur, überprüfbare Bildungsquellen.",
"Локальная сценарная симуляция · вымышленный персонаж, проверяемые учебные источники.",
"Локальна сценарна симуляція · вигаданий персонаж, перевірювані навчальні джерела.",
"本地脚本模拟 · 虚构角色，可核实的教学来源。",
"محاكاة محلية مكتوبة · شخصية خيالية ومصادر تعليمية قابلة للتحقق."
],
"Catalogue pédagogique indisponible. Reviens plus tard ; aucune information ne sera inventée.": [
"Educational catalogue unavailable. Come back later; no information will be invented.",
"Catálogo educativo no disponible. Vuelve más tarde; no se inventará información.",
"Bildungskatalog nicht verfügbar. Komm später wieder; es werden keine Informationen erfunden.",
"Учебный каталог недоступен. Вернись позже; информация не будет выдумываться.",
"Навчальний каталог недоступний. Повернися пізніше; інформація не вигадуватиметься.",
"教学目录不可用。请稍后回来；不会编造信息。",
"الفهرس التعليمي غير متاح. عد لاحقًا؛ لن تُختلق معلومات."
],
"Sujets à étudier": [
"Topics to study",
"Temas de estudio",
"Lernthemen",
"Темы для изучения",
"Теми для вивчення",
"学习主题",
"موضوعات للدراسة"
],
"acquis": [
"learned",
"aprendido",
"gelernt",
"усвоено",
"засвоєно",
"已掌握",
"تم اكتسابه"
],
"Personnage fictif · conversation scénarisée locale.": [
"Fictional character · local scripted conversation.",
"Personaje ficticio · conversación local guionizada.",
"Fiktive Figur · lokales skriptbasiertes Gespräch.",
"Вымышленный персонаж · локальная сценарная беседа.",
"Вигаданий персонаж · локальна сценарна бесіда.",
"虚构角色 · 本地脚本对话。",
"شخصية خيالية · حوار محلي مكتوب."
],
"Source : {name}": [
"Source: {name}",
"Fuente: {name}",
"Quelle: {name}",
"Источник: {name}",
"Джерело: {name}",
"来源：{name}",
"المصدر: {name}"
],
"Revue : {date} · reformulation originale.": [
"Reviewed: {date} · original paraphrase.",
"Revisión: {date} · reformulación original.",
"Geprüft: {date} · eigene Umschreibung.",
"Проверено: {date} · оригинальный пересказ.",
"Перевірено: {date} · оригінальний переказ.",
"复核：{date} · 原创转述。",
"المراجعة: {date} · إعادة صياغة أصلية."
],
"Autre sujet": [
"Another topic",
"Otro tema",
"Anderes Thema",
"Другая тема",
"Інша тема",
"其他主题",
"موضوع آخر"
],
"Conversation de quartier": [
"Neighbourhood conversation",
"Conversación del barrio",
"Viertelgespräch",
"Беседа в районе",
"Розмова в районі",
"街区对话",
"حوار الحي"
],
"Dessin original · Informations": [
"Original drawing · Information",
"Dibujo original · Información",
"Originalzeichnung · Informationen",
"Оригинальный рисунок · Информация",
"Оригінальний малюнок · Інформація",
"原画 · 信息",
"الرسم الأصلي · معلومات"
],
"Suivre le conseil": [
"Follow the advice",
"Seguir el consejo",
"Dem Rat folgen",
"Последовать совету",
"Дотриматися поради",
"遵循建议",
"اتبع النصيحة"
],
"Retour au jeu": [
"Return to game",
"Volver al juego",
"Zurück zum Spiel",
"Вернуться в игру",
"Повернутися до гри",
"返回游戏",
"العودة إلى اللعبة"
],
"Écouter": [
"Listen",
"Escuchar",
"Zuhören",
"Слушать",
"Слухати",
"收听",
"استمع"
],
"Arrêter la voix": [
"Stop voice",
"Detener voz",
"Sprachausgabe stoppen",
"Остановить голос",
"Зупинити голос",
"停止语音",
"إيقاف الصوت"
],
"Dessin original de Nelson Tuduri": [
"Original drawing by Nelson Tuduri",
"Dibujo original de Nelson Tuduri",
"Originalzeichnung von Nelson Tuduri",
"Оригинальный рисунок Нельсона Тудури",
"Оригінальний малюнок Нельсона Тудурі",
"Nelson Tuduri原画",
"الرسم الأصلي لنيلسون تودوري"
],
"Qu’est-ce qui aide à transmettre le savoir d’une collection ?": [
"What helps convey knowledge from a collection?",
"¿Qué ayuda a transmitir el conocimiento de una colección?",
"Was hilft, das Wissen einer Sammlung zu vermitteln?",
"Что помогает передавать знания коллекции?",
"Що допомагає передавати знання колекції?",
"什么有助于传递藏品知识？",
"ما الذي يساعد على نقل معرفة المجموعة؟"
],
"Sa documentation et sa médiation": [
"Its documentation and interpretation",
"Su documentación y mediación",
"Ihre Dokumentation und Vermittlung",
"Её документация и интерпретация",
"Її документація й медіація",
"藏品文献与讲解",
"توثيقها ووساطتها"
],
"Son prix seulement": [
"Only its price",
"Solo su precio",
"Nur ihr Preis",
"Только её цена",
"Лише її ціна",
"只有价格",
"سعرها فقط"
],
"La supprimer de son contexte": [
"Removing it from its context",
"Sacarla de su contexto",
"Sie aus ihrem Kontext entfernen",
"Вырвать её из контекста",
"Вилучити її з контексту",
"脱离其背景",
"إزالتها من سياقها"
],
"Quelle mission revient au musée ?": [
"What is a museum’s mission?",
"¿Cuál es la misión del museo?",
"Welche Aufgabe hat ein Museum?",
"Какова миссия музея?",
"Яка місія музею?",
"博物馆的使命是什么？",
"ما مهمة المتحف؟"
],
"Détruire les traces anciennes": [
"Destroy old traces",
"Destruir los vestigios antiguos",
"Alte Spuren zerstören",
"Уничтожать древние следы",
"Знищувати давні сліди",
"销毁历史遗迹",
"تدمير الآثار القديمة"
],
"Conserver, documenter et transmettre": [
"Preserve, document and transmit",
"Conservar, documentar y transmitir",
"Bewahren, dokumentieren und vermitteln",
"Сохранять, документировать и передавать",
"Зберігати, документувати й передавати",
"保护、记录和传承",
"الحفظ والتوثيق والنقل"
],
"Promettre une hausse des prix": [
"Promise rising prices",
"Prometer una subida de precios",
"Steigende Preise versprechen",
"Обещать рост цен",
"Обіцяти зростання цін",
"承诺涨价",
"الوعد بارتفاع الأسعار"
],
"Pourquoi protéger les monuments historiques ?": [
"Why protect historical monuments?",
"¿Por qué proteger los monumentos históricos?",
"Warum historische Denkmäler schützen?",
"Зачем охранять исторические памятники?",
"Навіщо охороняти історичні пам’ятки?",
"为什么保护历史古迹？",
"لماذا نحمي المعالم التاريخية؟"
],
"Fixer les prix de toutes les œuvres": [
"Set prices for all artworks",
"Fijar los precios de todas las obras",
"Preise aller Kunstwerke festlegen",
"Установить цены всех произведений",
"Встановити ціни всіх творів",
"为所有作品定价",
"تحديد أسعار كل الأعمال"
],
"Créer un marché financier mondial": [
"Create a global financial market",
"Crear un mercado financiero mundial",
"Einen globalen Finanzmarkt schaffen",
"Создать мировой финансовый рынок",
"Створити світовий фінансовий ринок",
"建立全球金融市场",
"إنشاء سوق مالية عالمية"
],
"Conserver et transmettre des lieux et objets d’intérêt historique ou artistique": [
"Preserve and pass on places and objects of historical or artistic interest",
"Conservar y transmitir lugares y objetos de interés histórico o artístico",
"Orte und Objekte von historischem oder künstlerischem Interesse erhalten und weitergeben",
"Сохранять и передавать места и предметы исторического или художественного интереса",
"Зберігати й передавати місця та предмети історичного чи мистецького значення",
"保护并传承具有历史或艺术价值的场所及物品",
"حفظ ونقل الأماكن والأشياء ذات الأهمية التاريخية أو الفنية"
],
"L’achat de l’objet physique transfère-t-il automatiquement tous les droits sur la création ?": [
"Does buying the physical object automatically transfer all rights to the creation?",
"¿Comprar el objeto físico transfiere automáticamente todos los derechos sobre la creación?",
"Überträgt der Kauf des physischen Objekts automatisch alle Rechte am Werk?",
"Передаёт ли покупка физического объекта автоматически все права на произведение?",
"Чи передає купівля фізичного об’єкта автоматично всі права на твір?",
"购买实物是否会自动转移作品的所有权利？",
"هل ينقل شراء الشيء المادي تلقائيًا كل الحقوق على العمل الإبداعي؟"
],
"Non, il faut vérifier les droits": [
"No, the rights must be checked",
"No, hay que comprobar los derechos",
"Nein, die Rechte müssen geprüft werden",
"Нет, права нужно проверить",
"Ні, права потрібно перевірити",
"不，需要核实权利",
"لا، يجب التحقق من الحقوق"
],
"Oui, toujours": [
"Yes, always",
"Sí, siempre",
"Ja, immer",
"Да, всегда",
"Так, завжди",
"是，总是如此",
"نعم، دائمًا"
],
"Seulement si le prix est élevé": [
"Only if the price is high",
"Solo si el precio es alto",
"Nur bei hohem Preis",
"Только если цена высока",
"Лише якщо ціна висока",
"仅在价格高时",
"فقط إذا كان السعر مرتفعًا"
],
"Un jumeau numérique est-il l’objet physique lui-même ?": [
"Is a digital twin the physical object itself?",
"¿Un gemelo digital es el propio objeto físico?",
"Ist ein digitaler Zwilling das physische Objekt selbst?",
"Является ли цифровой двойник самим физическим объектом?",
"Чи є цифровий двійник самим фізичним об’єктом?",
"数字孪生就是实物本身吗？",
"هل التوأم الرقمي هو الشيء المادي ذاته؟"
],
"Oui": [
"Yes",
"Sí",
"Ja",
"Да",
"Так",
"是",
"نعم"
],
"Non": [
"No",
"No",
"Nein",
"Нет",
"Ні",
"否",
"لا"
],
"Non, c’est un modèle de l’entité": [
"No, it is a model of the entity",
"No, es un modelo de la entidad",
"Nein, es ist ein Modell der Entität",
"Нет, это модель сущности",
"Ні, це модель сутності",
"不是，它是实体的模型",
"لا، إنه نموذج للكيان"
],
"Seulement si le modèle est en 3D": [
"Only if the model is in 3D",
"Solo si el modelo es 3D",
"Nur wenn das Modell dreidimensional ist",
"Только если модель трёхмерная",
"Лише якщо модель тривимірна",
"仅当模型为3D时",
"فقط إذا كان النموذج ثلاثي الأبعاد"
],
"Un essai d’IA doit notamment rendre visibles…": [
"An AI trial should notably make visible…",
"Una prueba de IA debe mostrar, en particular…",
"Ein KI-Test sollte insbesondere sichtbar machen…",
"Испытание ИИ должно, в частности, показывать…",
"Випробування ШІ має, зокрема, показувати…",
"人工智能测试尤其应明确展示……",
"يجب أن تُظهر تجربة الذكاء الاصطناعي خصوصًا…"
],
"Des promesses de résultat": [
"Promises of results",
"Promesas de resultados",
"Ergebnisversprechen",
"Обещания результатов",
"Обіцянки результатів",
"结果承诺",
"وعود النتائج"
],
"Uniquement une note finale": [
"Only a final score",
"Solo una nota final",
"Nur eine Endnote",
"Только итоговую оценку",
"Лише підсумкову оцінку",
"仅最终评分",
"درجة نهائية فقط"
],
"Son contexte et ses limites": [
"Its context and limitations",
"Su contexto y sus límites",
"Seinen Kontext und seine Grenzen",
"Его контекст и ограничения",
"Його контекст та обмеження",
"背景与局限",
"سياقها وحدودها"
],
"Avant une réutilisation commerciale, que faut-il contrôler ?": [
"Before commercial reuse, what should be checked?",
"Antes de la reutilización comercial, ¿qué debe comprobarse?",
"Was muss vor kommerzieller Wiederverwendung geprüft werden?",
"Что нужно проверить перед коммерческим повторным использованием?",
"Що потрібно перевірити перед комерційним повторним використанням?",
"商业再利用前应检查什么？",
"ما الذي يجب التحقق منه قبل إعادة الاستخدام التجاري؟"
],
"La licence et ses conditions": [
"The licence and its conditions",
"La licencia y sus condiciones",
"Die Lizenz und ihre Bedingungen",
"Лицензию и её условия",
"Ліцензію та її умови",
"许可及其条件",
"الترخيص وشروطه"
],
"Uniquement la couleur": [
"Only the colour",
"Solo el color",
"Nur die Farbe",
"Только цвет",
"Лише колір",
"仅颜色",
"اللون فقط"
],
"La taille de l’image": [
"The image size",
"El tamaño de la imagen",
"Die Bildgröße",
"Размер изображения",
"Розмір зображення",
"图像大小",
"حجم الصورة"
],
"Qu’est-ce qui facilite l’accès à une exposition numérique ?": [
"What makes a digital exhibition more accessible?",
"¿Qué facilita el acceso a una exposición digital?",
"Was erleichtert den Zugang zu einer digitalen Ausstellung?",
"Что облегчает доступ к цифровой выставке?",
"Що полегшує доступ до цифрової виставки?",
"什么有助于访问数字展览？",
"ما الذي يسهل الوصول إلى معرض رقمي؟"
],
"Cacher les descriptions": [
"Hide descriptions",
"Ocultar las descripciones",
"Beschreibungen verstecken",
"Скрыть описания",
"Приховати описи",
"隐藏说明",
"إخفاء الأوصاف"
],
"Des descriptions et commandes clavier": [
"Descriptions and keyboard controls",
"Descripciones y controles de teclado",
"Beschreibungen und Tastatursteuerung",
"Описания и управление клавиатурой",
"Описи й керування клавіатурою",
"说明和键盘控制",
"الأوصاف والتحكم بلوحة المفاتيح"
],
"Exiger un achat avant lecture": [
"Require a purchase before reading",
"Exigir una compra antes de leer",
"Einen Kauf vor dem Lesen verlangen",
"Требовать покупку перед чтением",
"Вимагати купівлю перед читанням",
"阅读前要求购买",
"اشتراط الشراء قبل القراءة"
],
"Qu’est-ce qui identifie un NFT natif sur MultiversX ?": [
"What identifies a native NFT on MultiversX?",
"¿Qué identifica un NFT nativo en MultiversX?",
"Was identifiziert ein natives NFT auf MultiversX?",
"Что идентифицирует нативный NFT на MultiversX?",
"Що ідентифікує нативний NFT на MultiversX?",
"什么标识MultiversX原生NFT？",
"ما الذي يعرّف NFT أصليًا على MultiversX؟"
],
"Un prix en euros": [
"A price in euros",
"Un precio en euros",
"Ein Preis in Euro",
"Цена в евро",
"Ціна в євро",
"欧元价格",
"سعر باليورو"
],
"Une image seule": [
"An image alone",
"Solo una imagen",
"Ein Bild allein",
"Одно изображение",
"Одне зображення",
"仅图片",
"صورة وحدها"
],
"La collection ESDT et le nonce": [
"The ESDT collection and nonce",
"La colección ESDT y el nonce",
"Die ESDT-Sammlung und der Nonce",
"Коллекция ESDT и nonce",
"Колекція ESDT та nonce",
"ESDT集合和nonce",
"مجموعة ESDT والـ nonce"
],
"À qui peux-tu communiquer ta phrase de récupération ?": [
"Who can you share your recovery phrase with?",
"¿Con quién puedes compartir tu frase de recuperación?",
"Wem darfst du deine Wiederherstellungsphrase mitteilen?",
"Кому можно сообщить фразу восстановления?",
"Кому можна повідомити фразу відновлення?",
"你可以向谁透露恢复助记词？",
"لمن يمكنك مشاركة عبارة الاسترداد؟"
],
"À personne": [
"Nobody",
"A nadie",
"Niemandem",
"Никому",
"Нікому",
"任何人都不可以",
"لا أحد"
],
"À un panneau public": [
"On a public board",
"En un panel público",
"Auf einer öffentlichen Tafel",
"На публичной доске",
"На публічній дошці",
"公共公告牌",
"لوحة عامة"
],
"À un guide inconnu": [
"An unknown guide",
"A un guía desconocido",
"Einem unbekannten Führer",
"Незнакомому проводнику",
"Незнайомому провіднику",
"陌生向导",
"مرشد مجهول"
],
"La présence d’un actif sur une blockchain garantit-elle sa valeur ?": [
"Does an asset being on a blockchain guarantee its value?",
"¿La presencia de un activo en una cadena de bloques garantiza su valor?",
"Garantiert ein Vermögenswert auf einer Blockchain seinen Wert?",
"Гарантирует ли присутствие актива в блокчейне его ценность?",
"Чи гарантує наявність активу в блокчейні його цінність?",
"资产在区块链上就能保证其价值吗？",
"هل يضمن وجود أصل على سلسلة الكتل قيمته؟"
],
"Seulement après une hausse": [
"Only after a rise",
"Solo después de una subida",
"Nur nach einem Anstieg",
"Только после роста",
"Лише після зростання",
"仅在上涨后",
"فقط بعد الارتفاع"
],
"Voix française locale indisponible · sous-titres seuls.": [
"Local voice unavailable for this language · captions only.",
"Voz local no disponible para este idioma · solo subtítulos.",
"Lokale Stimme für diese Sprache nicht verfügbar · nur Untertitel.",
"Локальный голос для этого языка недоступен · только субтитры.",
"Локальний голос для цієї мови недоступний · лише субтитри.",
"此语言的本地语音不可用 · 仅字幕。",
"الصوت المحلي لهذه اللغة غير متاح · الترجمة النصية فقط."
],
"Voix locale facultative · texte toujours disponible.": [
"Optional local voice · text always available.",
"Voz local opcional · texto siempre disponible.",
"Optionale lokale Stimme · Text immer verfügbar.",
"Необязательный локальный голос · текст всегда доступен.",
"Необов’язковий локальний голос · текст завжди доступний.",
"可选本地语音 · 文本始终可用。",
"صوت محلي اختياري · النص متاح دائمًا."
],
"Texte original français · traduction indisponible.": [
"Original French text · translation unavailable.",
"Texto original en francés · traducción no disponible.",
"Französischer Originaltext · Übersetzung nicht verfügbar.",
"Оригинальный французский текст · перевод недоступен.",
"Оригінальний французький текст · переклад недоступний.",
"法语原文 · 暂无译文。",
"النص الفرنسي الأصلي · الترجمة غير متاحة."
],
"Nous échangeons sur les idées du quartier. Chacun a une histoire à partager.": [
"We exchange neighbourhood ideas. Everyone has a story to share.",
"Intercambiamos ideas del barrio. Cada uno tiene una historia que compartir.",
"Wir tauschen Ideen aus dem Viertel aus. Jeder hat eine Geschichte zu teilen.",
"Мы обмениваемся идеями о районе. У каждого есть история.",
"Ми обмінюємося ідеями району. У кожного є історія.",
"我们交流街区创意。每个人都有故事分享。",
"نتبادل أفكار الحي. لدى الجميع قصة يشاركونها."
],
"J’écoute mon partenaire : on ne crée jamais vraiment seul.": [
"I listen to my partner: we never truly create alone.",
"Escucho a mi compañero: nunca se crea realmente solo.",
"Ich höre meinem Partner zu: Man schafft nie ganz allein.",
"Я слушаю партнёра: мы никогда не творим по-настоящему в одиночку.",
"Я слухаю партнера: ми ніколи не творимо по-справжньому наодинці.",
"我倾听伙伴：创作从不真正独自进行。",
"أستمع لشريكي؛ لا نبدع وحدنا حقًا."
],
"Je prépare un croquis inspiré de la ville et de ses habitants.": [
"I prepare a sketch inspired by the city and its residents.",
"Preparo un boceto inspirado en la ciudad y sus habitantes.",
"Ich bereite eine von Stadt und Bewohnern inspirierte Skizze vor.",
"Я готовлю набросок, вдохновлённый городом и жителями.",
"Я готую ескіз, натхненний містом і мешканцями.",
"我准备一幅受城市及居民启发的速写。",
"أعد رسمًا مستوحى من المدينة وسكانها."
],
"Regarde les oiseaux au-dessus du jardin. Leur ballet change avec l’heure.": [
"Watch the birds above the garden. Their ballet changes with the hour.",
"Mira las aves sobre el jardín. Su ballet cambia con la hora.",
"Schau die Vögel über dem Garten an. Ihr Ballett ändert sich mit der Stunde.",
"Посмотри на птиц над садом. Их танец меняется со временем.",
"Подивися на птахів над садом. Їхній танець змінюється з часом.",
"看看花园上空的鸟。它们的舞蹈随时间变化。",
"انظر إلى الطيور فوق الحديقة. تتغير رقصاتها مع الساعة."
],
"Apprendre par les collections": [
"Learning through collections",
"Aprender mediante las colecciones",
"Lernen durch Sammlungen",
"Учиться через коллекции",
"Навчатися через колекції",
"通过藏品学习",
"التعلم عبر المجموعات"
],
"À l’Académie, les collections et leurs dossiers servent à comprendre les œuvres, leur contexte et leurs techniques.": [
"At the Academy, collections and their records help understand artworks, their context and techniques.",
"En la Academia, las colecciones y sus expedientes ayudan a comprender las obras, su contexto y sus técnicas.",
"In der Akademie helfen Sammlungen und ihre Unterlagen, Werke, Kontext und Techniken zu verstehen.",
"В Академии коллекции и их документация помогают понять произведения, их контекст и техники.",
"В Академії колекції та їхні документи допомагають зрозуміти твори, контекст і техніки.",
"学院的藏品及其档案用于了解作品、背景与技法。",
"في الأكاديمية تساعد المجموعات وملفاتها على فهم الأعمال وسياقها وتقنياتها."
],
"Conserver et transmettre": [
"Preserve and transmit",
"Conservar y transmitir",
"Bewahren und vermitteln",
"Сохранять и передавать",
"Зберігати й передавати",
"保护与传承",
"الحفظ والنقل"
],
"Le musée de Culture City documente les œuvres, en conserve la mémoire et partage leur histoire avec les visiteurs.": [
"The Culture City museum documents artworks, preserves their memory and shares their history with visitors.",
"El museo de Culture City documenta las obras, conserva su memoria y comparte su historia con los visitantes.",
"Das Museum von Culture City dokumentiert Werke, bewahrt ihre Erinnerung und teilt ihre Geschichte mit Besuchern.",
"Музей Culture City документирует произведения, сохраняет память о них и делится их историей с посетителями.",
"Музей Culture City документує твори, зберігає пам’ять про них і ділиться історією з відвідувачами.",
"Culture City博物馆记录作品、保存记忆并与访客分享历史。",
"يوثق متحف Culture City الأعمال ويحفظ ذكراها ويشارك تاريخها مع الزوار."
],
"Préserver le patrimoine": [
"Preserve heritage",
"Preservar el patrimonio",
"Kulturerbe bewahren",
"Сохранять наследие",
"Зберігати спадщину",
"保护文化遗产",
"حفظ التراث"
],
"La protection des monuments historiques contribue à conserver et transmettre des lieux et objets d’intérêt historique ou artistique.": [
"Protecting historical monuments helps preserve and pass on places and objects of historical or artistic interest.",
"Proteger los monumentos históricos ayuda a conservar y transmitir lugares y objetos de interés histórico o artístico.",
"Der Schutz historischer Denkmäler trägt dazu bei, Orte und Objekte von historischem oder künstlerischem Interesse zu erhalten und weiterzugeben.",
"Охрана исторических памятников способствует сохранению и передаче мест и предметов исторического или художественного интереса.",
"Охорона історичних пам’яток сприяє збереженню й передачі місць та предметів історичного чи мистецького значення.",
"保护历史古迹有助于保存和传承具有历史或艺术价值的场所及物品。",
"تساهم حماية المعالم التاريخية في حفظ ونقل الأماكن والأشياء ذات الأهمية التاريخية أو الفنية."
],
"Objet et droits": [
"Object and rights",
"Objeto y derechos",
"Objekt und Rechte",
"Объект и права",
"Об’єкт і права",
"实物与权利",
"الشيء والحقوق"
],
"Distingue l’objet physique des droits sur la création. Vérifie les conditions de droits avant toute reproduction.": [
"Distinguish the physical object from rights to the creation. Check rights conditions before any reproduction.",
"Distingue el objeto físico de los derechos sobre la creación. Comprueba las condiciones antes de reproducirla.",
"Unterscheide das physische Objekt von den Rechten am Werk. Prüfe die Rechtsbedingungen vor jeder Vervielfältigung.",
"Отличай физический объект от прав на произведение. Проверяй условия прав перед воспроизведением.",
"Відрізняй фізичний об’єкт від прав на твір. Перевіряй умови прав перед відтворенням.",
"区分实物与作品权利。复制前核实权利条件。",
"ميّز بين الشيء المادي وحقوق العمل الإبداعي. تحقق من شروط الحقوق قبل أي استنساخ."
],
"Représentation virtuelle": [
"Virtual representation",
"Representación virtual",
"Virtuelle Darstellung",
"Виртуальное представление",
"Віртуальне представлення",
"虚拟表示",
"تمثيل افتراضي"
],
"Un jumeau numérique représente virtuellement une entité réelle ou conceptualisée ; ce modèle n’est pas l’objet lui-même.": [
"A digital twin virtually represents a real or conceptual entity; this model is not the object itself.",
"Un gemelo digital representa virtualmente una entidad real o conceptualizada; ese modelo no es el propio objeto.",
"Ein digitaler Zwilling stellt eine reale oder konzeptuelle Entität virtuell dar; das Modell ist nicht das Objekt selbst.",
"Цифровой двойник виртуально представляет реальную или концептуальную сущность; модель не является самим объектом.",
"Цифровий двійник віртуально представляє реальну чи концептуальну сутність; модель не є самим об’єктом.",
"数字孪生虚拟表示真实或概念实体；模型不等于实物本身。",
"يمثل التوأم الرقمي كيانًا حقيقيًا أو مفاهيميًا افتراضيًا؛ النموذج ليس الشيء ذاته."
],
"Tester les modèles": [
"Test models",
"Probar modelos",
"Modelle testen",
"Тестировать модели",
"Тестувати моделі",
"测试模型",
"اختبار النماذج"
],
"Les essais font partie de l’évaluation des risques IA. Un test doit rendre visibles le contexte et les limites observées.": [
"Trials are part of AI risk assessment. A test must make its context and observed limitations visible.",
"Las pruebas forman parte de la evaluación de riesgos de IA. Una prueba debe mostrar el contexto y los límites observados.",
"Versuche gehören zur KI-Risikobewertung. Ein Test muss Kontext und beobachtete Grenzen sichtbar machen.",
"Испытания входят в оценку рисков ИИ. Тест должен показывать контекст и наблюдаемые ограничения.",
"Випробування є частиною оцінки ризиків ШІ. Тест має показувати контекст та спостережувані обмеження.",
"试验是人工智能风险评估的一部分。测试应明确展示背景及观察到的局限。",
"التجارب جزء من تقييم مخاطر الذكاء الاصطناعي. يجب أن يوضح الاختبار السياق والحدود المرصودة."
],
"Droits de création": [
"Creation rights",
"Derechos de creación",
"Rechte am Werk",
"Права на произведение",
"Права на твір",
"创作权利",
"حقوق الإبداع"
],
"Une licence précise les réutilisations permises : vérifie notamment l’attribution et la compatibilité commerciale.": [
"A licence specifies permitted reuse: check attribution and commercial compatibility in particular.",
"Una licencia especifica las reutilizaciones permitidas: comprueba especialmente la atribución y la compatibilidad comercial.",
"Eine Lizenz bestimmt erlaubte Weiterverwendungen: Prüfe insbesondere Namensnennung und kommerzielle Kompatibilität.",
"Лицензия определяет допустимое повторное использование: проверь указание авторства и коммерческую совместимость.",
"Ліцензія визначає дозволене повторне використання: перевір зазначення авторства й комерційну сумісність.",
"许可规定允许的再利用方式：特别检查署名和商业兼容性。",
"تحدد الرخصة إعادة الاستخدام المسموح بها؛ تحقق خصوصًا من نسب العمل والتوافق التجاري."
],
"Exposer avec accessibilité": [
"Exhibit accessibly",
"Exponer con accesibilidad",
"Barrierefrei ausstellen",
"Выставлять доступно",
"Виставляти доступно",
"无障碍展示",
"العرض بإتاحة الوصول"
],
"Des textes descriptifs et des commandes utilisables au clavier élargissent l’accès à une exposition numérique.": [
"Descriptive text and keyboard-operable controls broaden access to a digital exhibition.",
"Los textos descriptivos y controles utilizables con teclado amplían el acceso a una exposición digital.",
"Beschreibende Texte und tastaturbedienbare Steuerungen erweitern den Zugang zu digitalen Ausstellungen.",
"Описательные тексты и управление с клавиатуры расширяют доступ к цифровой выставке.",
"Описові тексти й керування клавіатурою розширюють доступ до цифрової виставки.",
"描述文本和可用键盘操作的控件扩大数字展览的访问范围。",
"توسع النصوص الوصفية وأدوات التحكم بلوحة المفاتيح إمكانية الوصول إلى معرض رقمي."
],
"Identité du NFT MultiversX": [
"MultiversX NFT identity",
"Identidad del NFT de MultiversX",
"MultiversX-NFT-Identität",
"Идентичность NFT MultiversX",
"Ідентичність NFT MultiversX",
"MultiversX NFT标识",
"هوية NFT على MultiversX"
],
"Un NFT natif MultiversX est identifié par la collection ESDT et le nonce. Ses métadonnées décrivent l’œuvre sans prouver à elles seules des droits physiques.": [
"A native MultiversX NFT is identified by its ESDT collection and nonce. Its metadata describes the work but does not by itself prove physical rights.",
"Un NFT nativo de MultiversX se identifica por su colección ESDT y su nonce. Sus metadatos describen la obra sin acreditar por sí solos derechos físicos.",
"Ein natives MultiversX-NFT wird durch ESDT-Sammlung und Nonce identifiziert. Metadaten beschreiben das Werk, beweisen allein aber keine physischen Rechte.",
"Нативный NFT MultiversX идентифицируется коллекцией ESDT и nonce. Метаданные описывают произведение, но сами по себе не доказывают физические права.",
"Нативний NFT MultiversX ідентифікується колекцією ESDT та nonce. Метадані описують твір, але самі по собі не доводять фізичні права.",
"MultiversX原生NFT由ESDT集合和nonce标识。元数据描述作品，但本身不证明实物权利。",
"يُعرّف NFT الأصلي على MultiversX بمجموعة ESDT والـ nonce. تصف بياناته الوصفية العمل لكنها لا تثبت بمفردها حقوقًا مادية."
],
"Protéger son wallet MultiversX": [
"Protect your MultiversX wallet",
"Proteger tu wallet MultiversX",
"Das MultiversX-Wallet schützen",
"Защитить кошелёк MultiversX",
"Захистити гаманець MultiversX",
"保护MultiversX钱包",
"حماية محفظة MultiversX"
],
"La phrase de récupération donne accès au wallet MultiversX. Ne la communique jamais à un tiers ou à un panneau d’information.": [
"The recovery phrase grants access to the MultiversX wallet. Never share it with a third party or an information board.",
"La frase de recuperación da acceso al wallet MultiversX. Nunca la compartas con terceros ni con un panel informativo.",
"Die Wiederherstellungsphrase gewährt Zugriff auf das MultiversX-Wallet. Teile sie nie mit Dritten oder einer Informationstafel.",
"Фраза восстановления даёт доступ к кошельку MultiversX. Никогда не сообщай её третьим лицам или информационной панели.",
"Фраза відновлення надає доступ до гаманця MultiversX. Ніколи не повідомляй її третім особам чи інформаційній панелі.",
"恢复助记词可访问MultiversX钱包。切勿将其透露给第三方或信息面板。",
"تتيح عبارة الاسترداد الوصول إلى محفظة MultiversX. لا تشاركها أبدًا مع طرف ثالث أو لوحة معلومات."
],
"Comprendre les jetons": [
"Understand tokens",
"Comprender los tokens",
"Token verstehen",
"Понимать токены",
"Розуміти токени",
"了解代币",
"فهم الرموز"
],
"Les crypto-actifs reposent sur des registres distribués et des protocoles ; leur présence sur une blockchain ne garantit pas leur valeur.": [
"Crypto-assets rely on distributed ledgers and protocols; their presence on a blockchain does not guarantee their value.",
"Los criptoactivos se basan en registros distribuidos y protocolos; su presencia en una cadena de bloques no garantiza su valor.",
"Kryptowerte beruhen auf verteilten Registern und Protokollen; ihre Präsenz auf einer Blockchain garantiert nicht ihren Wert.",
"Криптоактивы основаны на распределённых реестрах и протоколах; присутствие в блокчейне не гарантирует их ценность.",
"Криптоактиви ґрунтуються на розподілених реєстрах і протоколах; присутність у блокчейні не гарантує їхню цінність.",
"加密资产依赖分布式账本与协议；它们存在于区块链上并不保证其价值。",
"تعتمد الأصول المشفرة على سجلات موزعة وبروتوكولات؛ وجودها على سلسلة كتل لا يضمن قيمتها."
],
"Oiseau fantastique · XA-0264": [
"Fantastic bird · XA-0264",
"Ave fantástica · XA-0264",
"Fantastischer Vogel · XA-0264",
"Фантастическая птица · XA-0264",
"Фантастичний птах · XA-0264",
"奇幻鸟 · XA-0264",
"طائر خيالي · XA-0264"
],
"Près de {place}, je recueille les histoires du quartier dans mes plumes dorées.": [
"Near {place}, I gather neighbourhood stories in my golden feathers.",
"Cerca de {place}, recojo las historias del barrio en mis plumas doradas.",
"Nahe {place} sammle ich Geschichten des Viertels in meinen goldenen Federn.",
"Рядом с {place} я собираю истории района в золотых перьях.",
"Біля {place} я збираю історії району в золотому пір’ї.",
"在{place}附近，我用金色羽毛收集街区故事。",
"بالقرب من {place} أجمع قصص الحي في ريشي الذهبي."
],
"Nous nous retrouvons, au pied de la galerie.": [
"We meet again at the foot of the gallery.",
"Nos reencontramos al pie de la galería.",
"Wir treffen uns wieder am Fuß der Galerie.",
"Мы снова встретились у подножия галереи.",
"Ми знову зустрілися біля підніжжя галереї.",
"我们又在画廊旁相遇。",
"نلتقي مجددًا عند أسفل المعرض."
],
"Bonjour à nouveau ; j’écoute toujours les histoires de mon quartier.": [
"Hello again; I still listen to the stories of my neighbourhood.",
"Hola de nuevo; sigo escuchando las historias de mi barrio.",
"Hallo wieder; ich höre weiterhin die Geschichten meines Viertels.",
"Снова здравствуй; я всё ещё слушаю истории своего района.",
"Знову вітаю; я досі слухаю історії свого району.",
"又见面了；我仍然倾听街区故事。",
"مرحبًا مجددًا؛ ما زلت أستمع إلى قصص حيّي."
],
"Interprétation fantastique 3D du dessin : plumage ocre tacheté, ailes jaunes et vertes, masque indigo, bec doré ; histoire inventée.": [
"Fantastic 3D interpretation of the drawing: spotted ochre plumage, yellow and green wings, indigo mask, golden beak; fictional story.",
"Interpretación fantástica 3D del dibujo: plumaje ocre moteado, alas amarillas y verdes, máscara índigo, pico dorado; historia inventada.",
"Fantastische 3D-Interpretation der Zeichnung: gesprenkeltes ockerfarbenes Gefieder, gelb-grüne Flügel, indigoblaue Maske, goldener Schnabel; fiktive Geschichte.",
"Фантастическая 3D-интерпретация рисунка: пятнистое охристое оперение, жёлтые и зелёные крылья, маска индиго, золотой клюв; история вымышлена.",
"Фантастична 3D-інтерпретація малюнка: плямисте охристе пір’я, жовті й зелені крила, маска індиго, золотий дзьоб; історія вигадана.",
"画作的奇幻3D诠释：斑点赭色羽毛、黄绿翅膀、靛蓝面罩、金色鸟喙；故事为虚构。",
"تفسير خيالي ثلاثي الأبعاد للرسم: ريش مغرة مرقط، أجنحة صفراء وخضراء، قناع نيلي ومنقار ذهبي؛ قصة خيالية."
],
"Voix locale indisponible pour cette langue · sous-titres seuls.": [
"Local voice unavailable for this language · captions only.",
"Voz local no disponible para este idioma · solo subtítulos.",
"Lokale Stimme für diese Sprache nicht verfügbar · nur Untertitel.",
"Локальный голос для этого языка недоступен · только субтитры.",
"Локальний голос для цієї мови недоступний · лише субтитри.",
"此语言的本地语音不可用 · 仅字幕。",
"الصوت المحلي لهذه اللغة غير متاح · الترجمة النصية فقط."
],
"Lecture indisponible · sous-titres seuls.": [
"Playback unavailable · captions only.",
"Reproducción no disponible · solo subtítulos.",
"Wiedergabe nicht verfügbar · nur Untertitel.",
"Воспроизведение недоступно · только субтитры.",
"Відтворення недоступне · лише субтитри.",
"无法播放 · 仅字幕。",
"التشغيل غير متاح · الترجمة النصية فقط."
],
"Préparation de la voix locale…": [
"Preparing local voice…",
"Preparando voz local…",
"Lokale Stimme wird vorbereitet…",
"Подготовка локального голоса…",
"Підготовка локального голосу…",
"正在准备本地语音……",
"جارٍ إعداد الصوت المحلي…"
],
"Voix locale · extrait · lèvres approximatives.": [
"Local voice · excerpt · approximate lip movement.",
"Voz local · fragmento · movimiento labial aproximado.",
"Lokale Stimme · Auszug · ungefähre Lippenbewegung.",
"Локальный голос · отрывок · приблизительное движение губ.",
"Локальний голос · уривок · приблизний рух губ.",
"本地语音 · 节选 · 近似唇部动作。",
"صوت محلي · مقتطف · حركة شفاه تقريبية."
],
"Voix locale · lèvres approximatives.": [
"Local voice · approximate lip movement.",
"Voz local · movimiento labial aproximado.",
"Lokale Stimme · ungefähre Lippenbewegung.",
"Локальный голос · приблизительное движение губ.",
"Локальний голос · приблизний рух губ.",
"本地语音 · 近似唇部动作。",
"صوت محلي · حركة شفاه تقريبية."
],
"Voix locale · extrait.": [
"Local voice · excerpt.",
"Voz local · fragmento.",
"Lokale Stimme · Auszug.",
"Локальный голос · отрывок.",
"Локальний голос · уривок.",
"本地语音 · 节选。",
"صوت محلي · مقتطف."
],
"Voix locale.": [
"Local voice.",
"Voz local.",
"Lokale Stimme.",
"Локальный голос.",
"Локальний голос.",
"本地语音。",
"صوت محلي."
],
"Lecture terminée.": [
"Playback finished.",
"Reproducción finalizada.",
"Wiedergabe beendet.",
"Воспроизведение завершено.",
"Відтворення завершено.",
"播放结束。",
"انتهى التشغيل."
],
"Lecture interrompue · sous-titres seuls.": [
"Playback interrupted · captions only.",
"Reproducción interrumpida · solo subtítulos.",
"Wiedergabe unterbrochen · nur Untertitel.",
"Воспроизведение прервано · только субтитры.",
"Відтворення перервано · лише субтитри.",
"播放中断 · 仅字幕。",
"توقف التشغيل · الترجمة النصية فقط."
],
"Voix arrêtée.": [
"Voice stopped.",
"Voz detenida.",
"Stimme gestoppt.",
"Голос остановлен.",
"Голос зупинено.",
"语音已停止。",
"تم إيقاف الصوت."
],
"Voix locale facultative · texte toujours disponible · lèvres approximatives.": [
"Optional local voice · text always available · approximate lip movement.",
"Voz local opcional · texto siempre disponible · movimiento labial aproximado.",
"Optionale lokale Stimme · Text immer verfügbar · ungefähre Lippenbewegung.",
"Необязательный локальный голос · текст всегда доступен · приблизительное движение губ.",
"Необов’язковий локальний голос · текст завжди доступний · приблизний рух губ.",
"可选本地语音 · 文本始终可用 · 近似唇部动作。",
"صوت محلي اختياري · النص متاح دائمًا · حركة شفاه تقريبية."
],
"Voix locale facultative · avatar sans lèvres animables · texte disponible.": [
"Optional local voice · avatar has no animatable lips · text available.",
"Voz local opcional · avatar sin labios animables · texto disponible.",
"Optionale lokale Stimme · Avatar ohne animierbare Lippen · Text verfügbar.",
"Необязательный локальный голос · у аватара нет анимируемых губ · текст доступен.",
"Необов’язковий локальний голос · аватар без анімованих губ · текст доступний.",
"可选本地语音 · 角色无可动画嘴唇 · 文本可用。",
"صوت محلي اختياري · لا شفاه قابلة للتحريك للشخصية · النص متاح."
],
"Portrait original {name}": [
"Original portrait {name}",
"Retrato original {name}",
"Originalporträt {name}",
"Оригинальный портрет {name}",
"Оригінальний портрет {name}",
"原始肖像 {name}",
"الصورة الأصلية {name}"
],
"Œil-cube fantastique · XA-0268": [
"Fantastic cube-eye · XA-0268",
"Ojo-cubo fantástico · XA-0268",
"Fantastisches Würfelauge · XA-0268",
"Фантастический куб-глаз · XA-0268",
"Фантастичне око-куб · XA-0268",
"奇幻立方眼 · XA-0268",
"عين مكعبة خيالية · XA-0268"
],
"Près de {place}, j’observe les formes et leurs perspectives.": [
"Near {place}, I observe shapes and their perspectives.",
"Cerca de {place}, observo las formas y sus perspectivas.",
"Nahe {place} beobachte ich Formen und ihre Perspektiven.",
"Рядом с {place} я наблюдаю формы и их перспективы.",
"Біля {place} я спостерігаю форми та їхні перспективи.",
"在{place}附近，我观察形状及其透视。",
"بالقرب من {place} أراقب الأشكال ومناظيرها."
],
"Nous nous retrouvons ; mon œil flotte au-dessus des lignes de la ville.": [
"We meet again; my eye floats above the lines of the city.",
"Nos reencontramos; mi ojo flota sobre las líneas de la ciudad.",
"Wir treffen uns wieder; mein Auge schwebt über den Linien der Stadt.",
"Мы снова встретились; мой глаз парит над линиями города.",
"Ми знову зустрілися; моє око ширяє над лініями міста.",
"我们又见面了；我的眼睛漂浮在城市线条之上。",
"نلتقي مجددًا؛ تطفو عيني فوق خطوط المدينة."
],
"Bonjour à nouveau ; je continue à examiner les formes du quartier.": [
"Hello again; I continue examining the neighbourhood’s shapes.",
"Hola de nuevo; sigo examinando las formas del barrio.",
"Hallo wieder; ich untersuche weiter die Formen des Viertels.",
"Снова здравствуй; я продолжаю изучать формы района.",
"Знову вітаю; я продовжую досліджувати форми району.",
"又见面了；我继续审视街区形状。",
"مرحبًا مجددًا؛ أواصل دراسة أشكال الحي."
],
"Interprétation fantastique 3D du dessin : cube blanc, signes rouges et noirs, œil flottant et ruban doré ; histoire inventée.": [
"Fantastic 3D interpretation of the drawing: white cube, red and black signs, floating eye and golden ribbon; fictional story.",
"Interpretación fantástica 3D del dibujo: cubo blanco, signos rojos y negros, ojo flotante y cinta dorada; historia inventada.",
"Fantastische 3D-Interpretation der Zeichnung: weißer Würfel, rot-schwarze Zeichen, schwebendes Auge und goldenes Band; fiktive Geschichte.",
"Фантастическая 3D-интерпретация рисунка: белый куб, красные и чёрные знаки, парящий глаз и золотая лента; вымышленная история.",
"Фантастична 3D-інтерпретація малюнка: білий куб, червоні й чорні знаки, око, що ширяє, і золота стрічка; вигадана історія.",
"画作的奇幻3D诠释：白色立方体、红黑符号、漂浮的眼睛和金色丝带；故事为虚构。",
"تفسير خيالي ثلاثي الأبعاد للرسم: مكعب أبيض وعلامات حمراء وسوداء وعين طافية وشريط ذهبي؛ قصة خيالية."
],
"Voix locale facultative · texte toujours disponible · ouverture abstraite approximative.": [
"Optional local voice · text always available · approximate abstract opening.",
"Voz local opcional · texto siempre disponible · apertura abstracta aproximada.",
"Optionale lokale Stimme · Text immer verfügbar · ungefähre abstrakte Öffnung.",
"Необязательный локальный голос · текст всегда доступен · приблизительное абстрактное раскрытие.",
"Необов’язковий локальний голос · текст завжди доступний · приблизне абстрактне розкриття.",
"可选本地语音 · 文本始终可用 · 近似抽象开合。",
"صوت محلي اختياري · النص متاح دائمًا · فتحة تجريدية تقريبية."
],
"Voix locale · extrait · ouverture abstraite approximative.": [
"Local voice · excerpt · approximate abstract opening.",
"Voz local · fragmento · apertura abstracta aproximada.",
"Lokale Stimme · Auszug · ungefähre abstrakte Öffnung.",
"Локальный голос · отрывок · приблизительное абстрактное раскрытие.",
"Локальний голос · уривок · приблизне абстрактне розкриття.",
"本地语音 · 节选 · 近似抽象开合。",
"صوت محلي · مقتطف · فتحة تجريدية تقريبية."
],
"Voix locale · ouverture abstraite approximative.": [
"Local voice · approximate abstract opening.",
"Voz local · apertura abstracta aproximada.",
"Lokale Stimme · ungefähre abstrakte Öffnung.",
"Локальный голос · приблизительное абстрактное раскрытие.",
"Локальний голос · приблизне абстрактне розкриття.",
"本地语音 · 近似抽象开合。",
"صوت محلي · فتحة تجريدية تقريبية."
]
});
const SPEECH=Object.freeze({fr:'fr-FR',en:'en-US',es:'es-ES',de:'de-DE',ru:'ru-RU',uk:'uk-UA',zh:'zh-CN',ar:'ar-SA'});
const supports=lang=>DIALOGUE_LANGS.includes(lang)?lang:'fr';
const result=(original,translated,lang,localized)=>Object.freeze({text:translated,language:lang,speechLocale:SPEECH[lang],localized,original});
const fallback=text=>result(text,text,'fr',false);
const fill=(s,args)=>s.replace(/\{([a-z]+)\}/g,(_,k)=>String(args[k]??''));
function row(text,lang){return ROWS[text]?.[DIALOGUE_LANGS.indexOf(lang)-1]}
export function dialogueText(source,lang){
 if(typeof source!=='string')return fallback('');lang=supports(lang);
 if(lang==='fr')return result(source,source,'fr',true);
 const t=row(source,lang);return typeof t==='string'?result(source,t,lang,true):fallback(source);
}
// Templates are accepted ONLY when the caller provides the corresponding
// exact canonical French text. Dynamic fields are authored names or accents,
// never user-supplied scripts. Unknown/changed strings stay French.
export function dialogueTemplate(source,template,args,lang,localizedArgs=args){
 if(typeof source!=='string'||fill(template,args)!==source)return fallback(typeof source==='string'?source:'');
 lang=supports(lang);if(lang==='fr')return result(source,source,'fr',true);
 const t=row(template,lang);return t?result(source,fill(t,localizedArgs),lang,true):fallback(source);
}
function joined(original,parts,lang){
 if(parts.map(x=>x.original).join(' ')!==original||parts.some(x=>x.language!==lang))return fallback(original);
 return result(original,parts.map(x=>x.text).join(' '),lang,true);
}
const commonRoots=Object.keys(ROWS).filter(k=>/^(Je |J’étudie )/.test(k)&&!k.includes('Culture City')&&!k.includes('.')&&!k.includes(' ?'));
const cues=['Entre dans le lieu pour rencontrer son guide.','Tu connais le lieu ; son quiz peut compléter ta découverte.','Tu as terminé les étapes liées à mon lieu. Explore librement !'];
// Accept canonical result (including untouched memory and destination) and
// exact names from the current map. Never infer a different destination.
export function localizedResidentStory(canonical,citizen,places,lang,displayName=b=>b?.name){
 if(!canonical||typeof canonical.text!=='string')return null;lang=supports(lang);
 const source=canonical.text,placeBuilding=places?.find(p=>p.id===citizen?.place),nextBuilding=places?.find(p=>p.id===canonical.destination),place=placeBuilding?.name,next=nextBuilding?.name,translatedPlace=displayName(placeBuilding)||place,translatedNext=displayName(nextBuilding)||next;
 let role=dialogueText(canonical.role,lang),portrait=dialogueText(canonical.portraitNote,lang),text=dialogueText(source,lang);
 if(lang!=='fr'&&place){
  const possible=[...cues,...(next?['Tu peux poursuivre vers '+next+'.']:[])],cue=possible.find(t=>source.endsWith(' '+t));
  if(cue){const intro=source.slice(0,-cue.length-1),cuet=next&&cue==='Tu peux poursuivre vers '+next+'.'?dialogueTemplate(cue,'Tu peux poursuivre vers {place}.',{place:next},lang,{place:translatedNext}):dialogueText(cue,lang);
   let translated=dialogueText(intro,lang);
   const root=commonRoots.find(r=>intro===r+' près de '+place+'.');
   if(root){const r=dialogueText(root,lang);translated=dialogueTemplate(intro,'{origin} près de {place}.',{origin:root,place},lang,{origin:r.text,place:translatedPlace});}
   for(const template of ['On se retrouve près de {place}.','Près de {place}, je nage dans l’air comme dans une mer imaginaire, entre les dessins et les rues.','Près de {place}, je recueille les histoires du quartier dans mes plumes dorées.','Près de {place}, j’observe les formes et leurs perspectives.'])if(fill(template,{place})===intro)translated=dialogueTemplate(intro,template,{place},lang,{place:translatedPlace});
   text=joined(source,[translated,cuet],lang);
  }
  if(typeof citizen?.name==='string'){
   const base='Résident '+citizen.name;
   if(canonical.role===base)role=dialogueTemplate(canonical.role,'Résident {name}',{name:citizen.name},lang);
   else if(canonical.specialty===citizen.place){
    const original=moduleTopic(canonical.specialty,'fr'),topic=moduleTopic(canonical.specialty,lang);
    const label=dialogueTemplate(base,'Résident {name}',{name:citizen.name},lang);
    if(original&&topic?.locale===lang&&label.language===lang&&canonical.role===base+' · '+original.title)role=result(canonical.role,label.text+' · '+topic.title,lang,true);
   }
  }
  if(typeof canonical.accent==='string'){
   const template='Accent {accent} extrait de la palette du dessin et repris dans la tenue. Histoire du résident inventée ; sculpture anatomique individuelle en attente.';
   if(fill(template,{accent:canonical.accent})===canonical.portraitNote){const acc=dialogueText(canonical.accent,lang);if(acc.language===lang)portrait=dialogueTemplate(canonical.portraitNote,template,{accent:canonical.accent},lang,{accent:acc.text});}
  }
 }
 return Object.freeze({canonical,role,text,portrait});
}
const openers=['Tu m’as enfin remarqué.','La nuit révèle les détails oubliés.','Nous nous retrouvons.','Tu as réussi tous mes petits exercices. On peut les réviser.','Reprenons là où nous en étions.','Je termine un échange avec mon collègue. Viens étudier avec nous.','Bienvenue à l’Académie. J’ai quelques repères à partager.'];
export function localizedScriptedDialogue(canonical,lang){
 if(!canonical||typeof canonical.text!=='string')return null;lang=supports(lang);let text=dialogueText(canonical.text,lang),role=dialogueText(canonical.role,lang);
 if(lang!=='fr'&&!text.localized){const prefix=openers.find(p=>canonical.text.startsWith(p+' '));if(prefix){const suffix=canonical.text.slice(prefix.length+1);text=joined(canonical.text,[dialogueText(prefix,lang),dialogueText(suffix,lang)],lang);}}
 if(lang!=='fr'&&!role.localized&&typeof canonical.role==='string'&&canonical.role.includes(' · ')){const [name,...parts]=canonical.role.split(' · '),suffix=parts.join(' · '),t=dialogueText(suffix,lang);if(t.localized)role=result(canonical.role,name+' · '+t.text,lang,true);}
 return Object.freeze({canonical,text,role});
}
// Educational facts and titles stay French when no reviewed translation is
// present. Choice order, source URL/date, canonical scoring and memory remain
// unchanged. Speak a coherent actual-language utterance, never a mixture.
export function localizedAcademyLesson(lesson,lang){
 if(!lesson||!Array.isArray(lesson.answers))return null;lang=supports(lang);
 const title=dialogueText(lesson.title,lang),fact=dialogueText(lesson.fact,lang),question=dialogueText(lesson.question,lang),answers=lesson.answers.map(a=>dialogueText(a,lang));
 const full=lesson.fact+' '+lesson.question;
 const voice=joined(full,[fact,question],lang);
 return Object.freeze({canonical:lesson,title,fact,question,answers:Object.freeze(answers),voice});
}
export function dialogueFallbackNotice(lang){return dialogueText('Texte original français · traduction indisponible.',lang);}
export const dialogueSupportedRows=Object.freeze(Object.keys(ROWS));
