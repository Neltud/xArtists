// Read-only translation of actual map labels and role/activity descriptions. IDs and original source names are canonical.
import {moduleTopic} from './city-module-locales.mjs';
import {dialogueText,dialogueTemplate} from './city-dialogue-locale.mjs';
export const PLACE_NAME_LANGS=Object.freeze(['fr','en','es','de','ru','uk','zh','ar']);
const BUILDINGS=Object.freeze({
"maison": [
"Maison xArtists",
"xArtists House",
"Casa xArtists",
"Haus xArtists",
"Дом xArtists",
"Дім xArtists",
"xArtists之家",
"دار xArtists"
],
"daily": [
"Rédaction DAILY",
"DAILY Newsroom",
"Redacción DAILY",
"DAILY-Redaktion",
"Редакция DAILY",
"Редакція DAILY",
"DAILY编辑部",
"تحرير DAILY"
],
"museum": [
"Musée xArtists",
"xArtists Museum",
"Museo xArtists",
"xArtists-Museum",
"Музей xArtists",
"Музей xArtists",
"xArtists博物馆",
"متحف xArtists"
],
"auction": [
"Palais des enchères",
"Auction Palace",
"Palacio de Subastas",
"Auktionspalast",
"Дворец аукционов",
"Палац аукціонів",
"拍卖宫",
"قصر المزادات"
],
"rwa": [
"Coffre des œuvres physiques",
"Physical Art Vault",
"Bóveda de Obras Físicas",
"Tresor physischer Kunstwerke",
"Хранилище физических произведений",
"Сховище фізичних творів",
"实体艺术品金库",
"خزانة الأعمال المادية"
],
"market": [
"Marketplace NFT",
"NFT Marketplace",
"Mercado NFT",
"NFT-Marktplatz",
"Маркетплейс NFT",
"Маркетплейс NFT",
"NFT市场",
"سوق NFT"
],
"tours": [
"Office des voyages culturels",
"Cultural Travel Office",
"Oficina de Viajes Culturales",
"Büro für Kulturreisen",
"Бюро культурных путешествий",
"Бюро культурних подорожей",
"文化旅行办公室",
"مكتب الرحلات الثقافية"
],
"analytics": [
"Observatoire du marché",
"Market Observatory",
"Observatorio del Mercado",
"Marktobservatorium",
"Рыночная обсерватория",
"Ринкова обсерваторія",
"市场观察站",
"مرصد السوق"
],
"editions": [
"Bibliothèque des civilisations · Éditions",
"Library of Civilizations · Publishing",
"Biblioteca de Civilizaciones · Ediciones",
"Bibliothek der Zivilisationen · Verlag",
"Библиотека цивилизаций · Издательство",
"Бібліотека цивілізацій · Видавництво",
"文明图书馆 · 出版",
"مكتبة الحضارات · النشر"
],
"venues": [
"Stade des Trois Lunes",
"Three Moons Stadium",
"Estadio de las Tres Lunas",
"Stadion der Drei Monde",
"Стадион Трёх Лун",
"Стадіон Трьох Місяців",
"三月亮体育场",
"ملعب الأقمار الثلاثة"
],
"guide": [
"Office d'accueil",
"Welcome Office",
"Oficina de Bienvenida",
"Empfangsbüro",
"Бюро приёма",
"Бюро прийому",
"接待办公室",
"مكتب الاستقبال"
],
"world-rights": [
"xRights · Archives des droits",
"xRights · Rights Archives",
"xRights · Archivo de Derechos",
"xRights · Rechtearchiv",
"xRights · Архив прав",
"xRights · Архів прав",
"xRights · 权利档案",
"xRights · أرشيف الحقوق"
],
"studio": [
"Creator Studio",
"Creator Studio",
"Estudio de Creadores",
"Kreativstudio",
"Студия создателей",
"Студія творців",
"创作者工作室",
"استوديو المبدعين"
],
"gallery-builder": [
"Galerie 3D · Expositions",
"3D Gallery · Exhibitions",
"Galería 3D · Exposiciones",
"3D-Galerie · Ausstellungen",
"3D-галерея · Выставки",
"3D-галерея · Виставки",
"3D画廊 · 展览",
"معرض ثلاثي الأبعاد · معارض"
],
"nft-factory": [
"NFT Factory",
"NFT Factory",
"Fábrica NFT",
"NFT-Fabrik",
"Фабрика NFT",
"Фабрика NFT",
"NFT工厂",
"مصنع NFT"
],
"twin": [
"Laboratoire des jumeaux",
"Digital Twin Laboratory",
"Laboratorio de Gemelos Digitales",
"Labor für digitale Zwillinge",
"Лаборатория цифровых двойников",
"Лабораторія цифрових двійників",
"数字孪生实验室",
"مختبر التوائم الرقمية"
],
"academy": [
"Académie Sfumato",
"Sfumato Academy",
"Academia Sfumato",
"Sfumato-Akademie",
"Академия Sfumato",
"Академія Sfumato",
"Sfumato学院",
"أكاديمية Sfumato"
],
"ads": [
"Maison des médias",
"Media House",
"Casa de Medios",
"Medienhaus",
"Дом медиа",
"Дім медіа",
"媒体之家",
"دار الإعلام"
],
"lia": [
"Tour xOrus",
"xOrus Tower",
"Torre xOrus",
"xOrus-Turm",
"Башня xOrus",
"Вежа xOrus",
"xOrus塔",
"برج xOrus"
],
"agents": [
"Agence Pulse · Yield · Sentinel",
"Pulse · Yield · Sentinel Agency",
"Agencia Pulse · Yield · Sentinel",
"Agentur Pulse · Yield · Sentinel",
"Агентство Pulse · Yield · Sentinel",
"Агентство Pulse · Yield · Sentinel",
"Pulse · Yield · Sentinel机构",
"وكالة Pulse · Yield · Sentinel"
],
"command": [
"Centre de commandement",
"Command Centre",
"Centro de Mando",
"Kommandozentrale",
"Командный центр",
"Командний центр",
"指挥中心",
"مركز القيادة"
],
"lightning": [
"Centrale Lightning",
"Lightning Centre",
"Central Lightning",
"Lightning-Zentrale",
"Центр Lightning",
"Центр Lightning",
"Lightning中心",
"مركز Lightning"
],
"lab": [
"Laboratoire IA",
"AI Laboratory",
"Laboratorio de IA",
"KI-Labor",
"Лаборатория ИИ",
"Лабораторія ШІ",
"人工智能实验室",
"مختبر الذكاء الاصطناعي"
],
"simulation": [
"Centre de simulation",
"Simulation Centre",
"Centro de Simulación",
"Simulationszentrum",
"Центр симуляции",
"Центр симуляції",
"模拟中心",
"مركز المحاكاة"
],
"entities": [
"Institut des réseaux",
"Network Institute",
"Instituto de Redes",
"Netzwerkinstitut",
"Институт сетей",
"Інститут мереж",
"网络研究所",
"معهد الشبكات"
],
"trading": [
"Bourse de Culture City",
"Culture City Exchange",
"Bolsa de Culture City",
"Börse von Culture City",
"Биржа Culture City",
"Біржа Culture City",
"Culture City交易所",
"بورصة Culture City"
],
"tro": [
"Tour $TRO",
"$TRO Tower",
"Torre $TRO",
"$TRO-Turm",
"Башня $TRO",
"Вежа $TRO",
"$TRO塔",
"برج $TRO"
],
"tro-crosschain": [
"Portail Multichain",
"Multichain Portal",
"Portal Multichain",
"Multichain-Portal",
"Портал Multichain",
"Портал Multichain",
"多链门户",
"بوابة Multichain"
],
"staking": [
"Institut du staking",
"Staking Institute",
"Instituto de Staking",
"Staking-Institut",
"Институт стейкинга",
"Інститут стейкінгу",
"质押研究所",
"معهد التخزين التحصيلي"
],
"liquidity": [
"Place des liquidités",
"Liquidity Square",
"Plaza de Liquidez",
"Liquiditätsplatz",
"Площадь ликвидности",
"Площа ліквідності",
"流动性广场",
"ساحة السيولة"
],
"hatom": [
"Banque Hatom",
"Hatom Bank",
"Banco Hatom",
"Hatom-Bank",
"Банк Hatom",
"Банк Hatom",
"Hatom银行",
"بنك Hatom"
],
"burnify": [
"Centrale Burnify",
"Burnify Centre",
"Central Burnify",
"Burnify-Zentrale",
"Центр Burnify",
"Центр Burnify",
"Burnify中心",
"مركز Burnify"
],
"dao": [
"Parlement DAO",
"DAO Parliament",
"Parlamento DAO",
"DAO-Parlament",
"Парламент DAO",
"Парламент DAO",
"DAO议会",
"برلمان DAO"
],
"sale": [
"Pavillon des ventes",
"Sales Pavilion",
"Pabellón de Ventas",
"Verkaufspavillon",
"Павильон продаж",
"Павільйон продажів",
"销售展馆",
"جناح المبيعات"
],
"tip": [
"Maison du mécénat",
"Patronage House",
"Casa del Mecenazgo",
"Haus der Kunstförderung",
"Дом меценатства",
"Дім меценатства",
"艺术赞助之家",
"دار الرعاية الفنية"
],
"app": [
"Maison xArtists App",
"xArtists App House",
"Casa xArtists App",
"Haus der xArtists App",
"Дом xArtists App",
"Дім xArtists App",
"xArtists App之家",
"دار تطبيق xArtists"
],
"wallet": [
"Maison xPortal",
"xPortal House",
"Casa xPortal",
"Haus xPortal",
"Дом xPortal",
"Дім xPortal",
"xPortal之家",
"دار xPortal"
],
"portfolio": [
"Résidence Portfolio",
"Portfolio Residence",
"Residencia Portfolio",
"Portfolio-Residenz",
"Резиденция Portfolio",
"Резиденція Portfolio",
"投资组合公馆",
"مقر المحفظة الاستثمارية"
],
"packs": [
"Maison des agents",
"Agents House",
"Casa de los Agentes",
"Agentenhaus",
"Дом агентов",
"Дім агентів",
"智能体之家",
"دار الوكلاء"
],
"account": [
"Hôtel de ville · Compte",
"City Hall · Account",
"Ayuntamiento · Cuenta",
"Rathaus · Konto",
"Ратуша · Аккаунт",
"Ратуша · Обліковий запис",
"市政厅 · 账户",
"دار البلدية · الحساب"
],
"identity": [
"Bureau d'identité",
"Identity Office",
"Oficina de Identidad",
"Identitätsbüro",
"Бюро идентификации",
"Бюро ідентифікації",
"身份办公室",
"مكتب الهوية"
],
"payments": [
"Trésorerie des paiements",
"Payments Treasury",
"Tesorería de Pagos",
"Zahlungskasse",
"Казначейство платежей",
"Казначейство платежів",
"支付财务处",
"خزانة المدفوعات"
],
"history": [
"Archives des activités",
"Activity Archives",
"Archivo de Actividades",
"Aktivitätsarchiv",
"Архив деятельности",
"Архів діяльності",
"活动档案馆",
"أرشيف الأنشطة"
],
"status": [
"Observatoire réseau",
"Network Observatory",
"Observatorio de Red",
"Netzwerkobservatorium",
"Сетевая обсерватория",
"Мережева обсерваторія",
"网络观察站",
"مرصد الشبكة"
],
"legal": [
"Palais de justice",
"Palace of Justice",
"Palacio de Justicia",
"Justizpalast",
"Дворец правосудия",
"Палац правосуддя",
"司法宫",
"قصر العدل"
],
"civic-hall": [
"Hall Communautaire",
"Community Hall",
"Salón Comunitario",
"Gemeinschaftshalle",
"Общественный зал",
"Громадська зала",
"社区大厅",
"قاعة المجتمع"
],
"collective-gallery": [
"Galerie Collective",
"Collective Gallery",
"Galería Colectiva",
"Kollektivgalerie",
"Коллективная галерея",
"Колективна галерея",
"集体画廊",
"المعرض الجماعي"
],
"makers-house": [
"Maison des Créateurs",
"Creators' House",
"Casa de los Creadores",
"Haus der Kreativen",
"Дом создателей",
"Дім творців",
"创作者之家",
"دار المبدعين"
]
});
const DISTRICTS=Object.freeze({
"explore": [
"Quartier des arts",
"Arts District",
"Distrito de las Artes",
"Kunstviertel",
"Район искусств",
"Район мистецтв",
"艺术区",
"حي الفنون"
],
"create": [
"Quartier de la création",
"Creative District",
"Distrito Creativo",
"Kreativviertel",
"Творческий район",
"Творчий район",
"创意区",
"حي الإبداع"
],
"intelligence": [
"Quartier IA et tech",
"AI and Technology District",
"Distrito de IA y Tecnología",
"KI- und Technikviertel",
"Район ИИ и технологий",
"Район ШІ та технологій",
"人工智能科技区",
"حي الذكاء الاصطناعي والتقنية"
],
"finance": [
"Quartier de la finance",
"Financial District",
"Distrito Financiero",
"Finanzviertel",
"Финансовый район",
"Фінансовий район",
"金融区",
"الحي المالي"
],
"workspace": [
"Quartier civique",
"Civic District",
"Distrito Cívico",
"Bürgerviertel",
"Гражданский район",
"Громадський район",
"市政区",
"الحي المدني"
],
"community": [
"Quartier communautaire",
"Community District",
"Distrito Comunitario",
"Gemeinschaftsviertel",
"Общественный район",
"Громадський район",
"社区区",
"الحي المجتمعي"
]
});
const ROLES=Object.freeze({
"Directeur artistique": [
"Directeur artistique",
"Art director",
"Director artístico",
"Künstlerischer Leiter",
"Художественный руководитель",
"Артдиректор",
"艺术总监",
"مدير فني"
],
"Rédacteur en chef": [
"Rédacteur en chef",
"Editor-in-chief",
"Redactor jefe",
"Chefredakteur",
"Главный редактор",
"Головний редактор",
"主编",
"رئيس التحرير"
],
"Entrée et orientation": [
"Entrée et orientation",
"Entrance and orientation",
"Entrada y orientación",
"Eingang und Orientierung",
"Вход и ориентация",
"Вхід та орієнтація",
"入口与导览",
"الدخول والتوجيه"
],
"Commissaire-priseur": [
"Commissaire-priseur",
"Auctioneer",
"Subastador",
"Auktionator",
"Аукционист",
"Аукціоніст",
"拍卖师",
"مسؤول المزاد"
],
"Régisseur": [
"Régisseur",
"Collections manager",
"Responsable de colecciones",
"Sammlungsverwalter",
"Хранитель коллекции",
"Зберігач колекції",
"藏品管理员",
"مدير المجموعات"
],
"Galeriste": [
"Galeriste",
"Gallery operator",
"Galerista",
"Galerist",
"Галерист",
"Галерист",
"画廊经营者",
"مسؤول المعرض"
],
"Guide culturel": [
"Guide culturel",
"Cultural guide",
"Guía cultural",
"Kulturführer",
"Культурный гид",
"Культурний гід",
"文化向导",
"مرشد ثقافي"
],
"Analyste du marché": [
"Analyste du marché",
"Market analyst",
"Analista de mercado",
"Marktanalyst",
"Аналитик рынка",
"Ринковий аналітик",
"市场分析师",
"محلل السوق"
],
"Bibliothécaire · Éditions": [
"Bibliothécaire · Éditions",
"Librarian · Publishing",
"Bibliotecario · Ediciones",
"Bibliothekar · Verlag",
"Библиотекарь · Издательство",
"Бібліотекар · Видавництво",
"图书管理员 · 出版",
"أمين مكتبة · النشر"
],
"Grande concourse · accès aux tribunes": [
"Grande concourse · accès aux tribunes",
"Main concourse · stand access",
"Gran vestíbulo · acceso a las gradas",
"Haupthalle · Zugang zu den Tribünen",
"Главный вестибюль · доступ на трибуны",
"Головний вестибюль · доступ до трибун",
"主大厅 · 看台入口",
"البهو الرئيسي · دخول المدرجات"
],
"Guide de la ville": [
"Guide de la ville",
"City guide",
"Guía de la ciudad",
"Stadtführer",
"Городской гид",
"Міський гід",
"城市向导",
"مرشد المدينة"
],
"Archiviste des droits": [
"Archiviste des droits",
"Rights archivist",
"Archivero de derechos",
"Rechtearchivar",
"Архивариус прав",
"Архіваріус прав",
"权利档案员",
"أمين أرشيف الحقوق"
],
"Artiste résident": [
"Artiste résident",
"Resident artist",
"Artista residente",
"Residenzkünstler",
"Постоянный художник",
"Митець-резидент",
"驻留艺术家",
"فنان مقيم"
],
"Architecte de galerie": [
"Architecte de galerie",
"Gallery architect",
"Arquitecto de galerías",
"Galeriearchitekt",
"Архитектор галереи",
"Архітектор галереї",
"画廊建筑师",
"مهندس معماري للمعرض"
],
"Technicien NFT": [
"Technicien NFT",
"NFT technician",
"Técnico NFT",
"NFT-Techniker",
"Техник NFT",
"Технік NFT",
"NFT技术员",
"فني NFT"
],
"Ingénieur 3D": [
"Ingénieur 3D",
"3D engineer",
"Ingeniero 3D",
"3D-Ingenieur",
"3D-инженер",
"3D-інженер",
"3D工程师",
"مهندس ثلاثي الأبعاد"
],
"Professeur": [
"Professeur",
"Teacher",
"Profesor",
"Lehrer",
"Преподаватель",
"Викладач",
"教师",
"مدرس"
],
"Directeur média": [
"Directeur média",
"Media director",
"Director de medios",
"Mediendirektor",
"Медиадиректор",
"Медіадиректор",
"媒体总监",
"مدير إعلامي"
],
"Analyste xOrus": [
"Analyste xOrus",
"xOrus analyst",
"Analista xOrus",
"xOrus-Analyst",
"Аналитик xOrus",
"Аналітик xOrus",
"xOrus分析师",
"محلل xOrus"
],
"Coordinateur IA": [
"Coordinateur IA",
"AI coordinator",
"Coordinador de IA",
"KI-Koordinator",
"Координатор ИИ",
"Координатор ШІ",
"人工智能协调员",
"منسق الذكاء الاصطناعي"
],
"Chef de mission": [
"Chef de mission",
"Mission leader",
"Jefe de misión",
"Missionsleiter",
"Руководитель миссии",
"Керівник місії",
"任务负责人",
"رئيس المهمة"
],
"Ingénieur réseau": [
"Ingénieur réseau",
"Network engineer",
"Ingeniero de redes",
"Netzwerkingenieur",
"Сетевой инженер",
"Мережевий інженер",
"网络工程师",
"مهندس شبكات"
],
"Chercheur": [
"Chercheur",
"Researcher",
"Investigador",
"Forscher",
"Исследователь",
"Дослідник",
"研究员",
"باحث"
],
"Ingénieur simulation": [
"Ingénieur simulation",
"Simulation engineer",
"Ingeniero de simulación",
"Simulationsingenieur",
"Инженер моделирования",
"Інженер моделювання",
"模拟工程师",
"مهندس محاكاة"
],
"Cartographe réseau": [
"Cartographe réseau",
"Network cartographer",
"Cartógrafo de redes",
"Netzwerkkartograf",
"Картограф сетей",
"Картограф мереж",
"网络制图员",
"رسام خرائط الشبكات"
],
"Analyste financier": [
"Analyste financier",
"Financial analyst",
"Analista financiero",
"Finanzanalyst",
"Финансовый аналитик",
"Фінансовий аналітик",
"金融分析师",
"محلل مالي"
],
"Médiateur $TRO": [
"Médiateur $TRO",
"$TRO mediator",
"Mediador $TRO",
"$TRO-Vermittler",
"Медиатор $TRO",
"Медіатор $TRO",
"$TRO协调员",
"وسيط $TRO"
],
"Guide multichain": [
"Guide multichain",
"Multichain guide",
"Guía multichain",
"Multichain-Führer",
"Гид по мультичейн",
"Гід з мультичейн",
"多链向导",
"مرشد متعدد السلاسل"
],
"Médiateur staking": [
"Médiateur staking",
"Staking mediator",
"Mediador de staking",
"Staking-Vermittler",
"Медиатор стейкинга",
"Медіатор стейкінгу",
"质押讲解员",
"وسيط التخزين التحصيلي"
],
"Analyste liquidité": [
"Analyste liquidité",
"Liquidity analyst",
"Analista de liquidez",
"Liquiditätsanalyst",
"Аналитик ликвидности",
"Аналітик ліквідності",
"流动性分析师",
"محلل السيولة"
],
"Conseiller protocole": [
"Conseiller protocole",
"Protocol adviser",
"Asesor de protocolo",
"Protokollberater",
"Консультант протокола",
"Консультант протоколу",
"协议顾问",
"مستشار البروتوكول"
],
"Technicien protocole": [
"Technicien protocole",
"Protocol technician",
"Técnico de protocolo",
"Protokolltechniker",
"Техник протокола",
"Технік протоколу",
"协议技术员",
"فني البروتوكول"
],
"Secrétaire de séance": [
"Secrétaire de séance",
"Session secretary",
"Secretario de sesión",
"Sitzungssekretär",
"Секретарь заседания",
"Секретар засідання",
"会议秘书",
"أمين الجلسة"
],
"Conseiller commercial": [
"Conseiller commercial",
"Sales adviser",
"Asesor comercial",
"Verkaufsberater",
"Консультант по продажам",
"Консультант з продажів",
"销售顾问",
"مستشار مبيعات"
],
"Chargé du mécénat": [
"Chargé du mécénat",
"Patronage officer",
"Responsable de mecenazgo",
"Beauftragter für Kunstförderung",
"Координатор меценатства",
"Координатор меценатства",
"赞助事务负责人",
"مسؤول الرعاية الفنية"
],
"Concierge": [
"Concierge",
"Concierge",
"Conserje",
"Concierge",
"Консьерж",
"Консьєрж",
"礼宾员",
"موظف الاستقبال"
],
"Agent d'accueil wallet": [
"Agent d'accueil wallet",
"Wallet welcome agent",
"Agente de bienvenida de wallet",
"Wallet-Empfangsmitarbeiter",
"Сотрудник приёма кошельков",
"Працівник прийому гаманців",
"钱包接待员",
"موظف استقبال المحافظ"
],
"Conservateur personnel": [
"Conservateur personnel",
"Personal curator",
"Conservador personal",
"Persönlicher Kurator",
"Личный куратор",
"Особистий куратор",
"个人策展人",
"قيّم شخصي"
],
"Coordinateur des packs": [
"Coordinateur des packs",
"Pack coordinator",
"Coordinador de paquetes",
"Paketkoordinator",
"Координатор пакетов",
"Координатор пакетів",
"套装协调员",
"منسق الحزم"
],
"Agent municipal": [
"Agent municipal",
"Municipal officer",
"Agente municipal",
"Kommunalmitarbeiter",
"Муниципальный сотрудник",
"Муніципальний працівник",
"市政工作人员",
"موظف بلدي"
],
"Officier d'identité": [
"Officier d'identité",
"Identity officer",
"Funcionario de identidad",
"Identitätsbeauftragter",
"Сотрудник идентификации",
"Працівник ідентифікації",
"身份事务员",
"مسؤول الهوية"
],
"Agent de trésorerie": [
"Agent de trésorerie",
"Treasury officer",
"Agente de tesorería",
"Kassenmitarbeiter",
"Сотрудник казначейства",
"Працівник казначейства",
"财务人员",
"موظف الخزانة"
],
"Archiviste": [
"Archiviste",
"Archivist",
"Archivero",
"Archivar",
"Архивариус",
"Архіваріус",
"档案员",
"أمين أرشيف"
],
"Juriste": [
"Juriste",
"Legal specialist",
"Jurista",
"Jurist",
"Юрист",
"Юрист",
"法律专业人员",
"مختص قانوني"
],
"Médiateur communautaire": [
"Médiateur communautaire",
"Community mediator",
"Mediador comunitario",
"Gemeinschaftsvermittler",
"Общественный медиатор",
"Громадський медіатор",
"社区协调员",
"وسيط مجتمعي"
],
"Curateur collectif": [
"Curateur collectif",
"Collective curator",
"Curador colectivo",
"Kollektivkurator",
"Коллективный куратор",
"Колективний куратор",
"集体策展人",
"قيّم جماعي"
],
"Architecte résident": [
"Architecte résident",
"Resident architect",
"Arquitecto residente",
"Residenzarchitekt",
"Архитектор-резидент",
"Архітектор-резидент",
"驻留建筑师",
"مهندس معماري مقيم"
],
"Médiateur culturel": [
"Médiateur culturel",
"Cultural mediator",
"Mediador cultural",
"Kulturvermittler",
"Культурный медиатор",
"Культурний медіатор",
"文化讲解员",
"وسيط ثقافي"
],
"Artiste de quartier": [
"Artiste de quartier",
"Neighbourhood artist",
"Artista del barrio",
"Stadtteilkünstler",
"Художник района",
"Митець району",
"街区艺术家",
"فنان الحي"
],
"Guide civique": [
"Guide civique",
"Civic guide",
"Guía cívico",
"Bürgerführer",
"Гражданский гид",
"Громадський гід",
"市民向导",
"مرشد مدني"
],
"Habitant": [
"Habitant",
"Resident",
"Habitante",
"Bewohner",
"Житель",
"Мешканець",
"居民",
"مقيم"
],
"Visiteur du musée": [
"Visiteur du musée",
"Museum visitor",
"Visitante del museo",
"Museumsbesucher",
"Посетитель музея",
"Відвідувач музею",
"博物馆访客",
"زائر المتحف"
],
"Supporter · Arène des Trois Lunes": [
"Supporter · Arène des Trois Lunes",
"Fan · Three Moons Arena",
"Aficionado · Arena de las Tres Lunas",
"Fan · Drei-Monde-Arena",
"Болельщик · Арена Трёх Лун",
"Вболівальник · Арена Трьох Місяців",
"球迷 · 三月亮竞技场",
"مشجع · ساحة الأقمار الثلاثة"
],
"Parvis des lanternes": [
"Parvis des lanternes",
"Lantern Forecourt",
"Explanada de Faroles",
"Laternenvorplatz",
"Площадь фонарей",
"Площа ліхтарів",
"灯笼广场",
"ساحة الفوانيس"
],
"Cercle des croquis": [
"Cercle des croquis",
"Sketch Circle",
"Círculo de Bocetos",
"Skizzenkreis",
"Круг эскизов",
"Коло ескізів",
"速写圈",
"دائرة الرسومات"
],
"Salon du boulevard": [
"Salon du boulevard",
"Boulevard Salon",
"Salón del Bulevar",
"Boulevardsalon",
"Салон бульвара",
"Салон бульвару",
"大道沙龙",
"صالون الجادة"
],
"Halte des voyageurs": [
"Halte des voyageurs",
"Travellers' Stop",
"Parada de Viajeros",
"Reisendenhalt",
"Остановка путешественников",
"Зупинка мандрівників",
"旅行者驿站",
"محطة المسافرين"
],
"Conservateur": [
"Conservateur",
"Curator",
"Conservador",
"Kurator",
"Куратор",
"Куратор",
"策展人",
"قيّم"
],
"Régisseur événementiel": [
"Régisseur événementiel",
"Event manager",
"Responsable de eventos",
"Veranstaltungsleiter",
"Организатор мероприятий",
"Організатор заходів",
"活动管理员",
"مسؤول الفعاليات"
],
"Éditeur": [
"Éditeur",
"Publisher",
"Editor",
"Verleger",
"Издатель",
"Видавець",
"出版人",
"ناشر"
]
});
const ACTIVITIES=Object.freeze({
"Atelier": [
"Atelier",
"Workshop",
"Taller",
"Werkstatt",
"Мастерская",
"Майстерня",
"工作室",
"ورشة"
],
"Atelier partagé": [
"Atelier partagé",
"Shared workshop",
"Taller compartido",
"Gemeinschaftswerkstatt",
"Общая мастерская",
"Спільна майстерня",
"共享工作室",
"ورشة مشتركة"
],
"Carnet ouvert": [
"Carnet ouvert",
"Open notebook",
"Cuaderno abierto",
"Offenes Notizbuch",
"Открытый блокнот",
"Відкритий записник",
"打开笔记本",
"دفتر مفتوح"
],
"Classe les identifiants NFT": [
"Classe les identifiants NFT",
"Catalogues NFT identifiers",
"Clasifica identificadores NFT",
"Ordnet NFT-Kennungen",
"Систематизирует идентификаторы NFT",
"Упорядковує ідентифікатори NFT",
"整理NFT标识",
"يصنف معرّفات NFT"
],
"Compare des modèles": [
"Compare des modèles",
"Compares models",
"Compara modelos",
"Vergleicht Modelle",
"Сравнивает модели",
"Порівнює моделі",
"比较模型",
"يقارن النماذج"
],
"Consulter le carnet": [
"Consulter le carnet",
"Consult the notebook",
"Consultar el cuaderno",
"Notizbuch ansehen",
"Посмотреть блокнот",
"Переглянути записник",
"查阅笔记本",
"راجع الدفتر"
],
"Conversation": [
"Conversation",
"Conversation",
"Conversación",
"Gespräch",
"Разговор",
"Розмова",
"交谈",
"محادثة"
],
"Création": [
"Création",
"Creation",
"Creación",
"Kreativität",
"Творчество",
"Творчість",
"创作",
"إبداع"
],
"Dessine en silence": [
"Dessine en silence",
"Draws quietly",
"Dibuja en silencio",
"Zeichnet still",
"Рисует молча",
"Малює мовчки",
"安静地画画",
"يرسم بصمت"
],
"Discute de la conservation du patrimoine": [
"Discute de la conservation du patrimoine",
"Discusses heritage conservation",
"Habla sobre conservación del patrimonio",
"Bespricht Denkmalschutz",
"Обсуждает сохранение наследия",
"Обговорює збереження спадщини",
"讨论遗产保护",
"يناقش حفظ التراث"
],
"Discute de la numérisation du patrimoine": [
"Discute de la numérisation du patrimoine",
"Discusses heritage digitization",
"Habla sobre digitalización del patrimonio",
"Bespricht Digitalisierung des Kulturerbes",
"Обсуждает оцифровку наследия",
"Обговорює цифровізацію спадщини",
"讨论遗产数字化",
"يناقش رقمنة التراث"
],
"Esquisse collaborative": [
"Esquisse collaborative",
"Collaborative sketch",
"Boceto colaborativo",
"Gemeinsame Skizze",
"Совместный эскиз",
"Спільний ескіз",
"协作草图",
"رسم تعاوني"
],
"Examiner le croquis": [
"Examiner le croquis",
"Examine the sketch",
"Examinar el boceto",
"Skizze betrachten",
"Рассмотреть эскиз",
"Розглянути ескіз",
"查看草图",
"افحص الرسم"
],
"Exposition": [
"Exposition",
"Exhibition",
"Exposición",
"Ausstellung",
"Выставка",
"Виставка",
"展览",
"معرض"
],
"Fait une pause à l’Académie": [
"Fait une pause à l’Académie",
"Takes a break at the Academy",
"Descansa en la Academia",
"Macht Pause in der Akademie",
"Отдыхает в Академии",
"Відпочиває в Академії",
"在学院休息",
"يستريح في الأكاديمية"
],
"Note les limites de ses tests": [
"Note les limites de ses tests",
"Notes test limitations",
"Anota los límites de sus pruebas",
"Notiert Testgrenzen",
"Отмечает ограничения тестов",
"Занотовує обмеження тестів",
"记录测试局限",
"يدوّن حدود اختباراته"
],
"Observation des oiseaux": [
"Observation des oiseaux",
"Birdwatching",
"Observación de aves",
"Vogelbeobachtung",
"Наблюдение за птицами",
"Спостереження за птахами",
"观鸟",
"مراقبة الطيور"
],
"Observe la lumière": [
"Observe la lumière",
"Observes light",
"Observa la luz",
"Beobachtet Licht",
"Наблюдает свет",
"Спостерігає світло",
"观察光线",
"يراقب الضوء"
],
"Observe la ville": [
"Observe la ville",
"Observes the city",
"Observa la ciudad",
"Beobachtet die Stadt",
"Наблюдает город",
"Спостерігає місто",
"观察城市",
"يراقب المدينة"
],
"Observe les détails": [
"Observe les détails",
"Observes details",
"Observa los detalles",
"Beobachtet Details",
"Наблюдает детали",
"Спостерігає деталі",
"观察细节",
"يراقب التفاصيل"
],
"Observe les façades": [
"Observe les façades",
"Observes façades",
"Observa las fachadas",
"Beobachtet Fassaden",
"Наблюдает фасады",
"Спостерігає фасади",
"观察建筑立面",
"يراقب الواجهات"
],
"Observe l’architecture": [
"Observe l’architecture",
"Observes architecture",
"Observa la arquitectura",
"Beobachtet Architektur",
"Наблюдает архитектуру",
"Спостерігає архітектуру",
"观察建筑",
"يراقب العمارة"
],
"Partage un croquis": [
"Partage un croquis",
"Shares a sketch",
"Comparte un boceto",
"Teilt eine Skizze",
"Делится наброском",
"Ділиться ескізом",
"分享草图",
"يشارك رسمًا"
],
"Partager une observation": [
"Partager une observation",
"Share an observation",
"Compartir una observación",
"Beobachtung teilen",
"Поделиться наблюдением",
"Поділитися спостереженням",
"分享观察",
"شارك ملاحظة"
],
"Prend un moment dans le quartier": [
"Prend un moment dans le quartier",
"Takes a moment in the neighbourhood",
"Se toma un momento en el barrio",
"Verweilt im Viertel",
"Задерживается в районе",
"Затримується в районі",
"在街区小憩",
"يقضي بعض الوقت في الحي"
],
"Promenade": [
"Promenade",
"Stroll",
"Paseo",
"Spaziergang",
"Прогулка",
"Прогулянка",
"散步",
"نزهة"
],
"Prépare le registre": [
"Prépare le registre",
"Prepares the register",
"Prepara el registro",
"Bereitet das Register vor",
"Готовит реестр",
"Готує реєстр",
"准备登记册",
"يعد السجل"
],
"Prépare les cartels": [
"Prépare les cartels",
"Prepares exhibit labels",
"Prepara las cartelas",
"Bereitet Exponatbeschriftungen vor",
"Готовит этикетки экспонатов",
"Готує етикетки експонатів",
"准备展签",
"يعد بطاقات المعروضات"
],
"Prépare son carnet historique": [
"Prépare son carnet historique",
"Prepares a history notebook",
"Prepara su cuaderno histórico",
"Bereitet ein Geschichtsheft vor",
"Готовит исторический блокнот",
"Готує історичний записник",
"准备历史笔记",
"يعد دفتره التاريخي"
],
"Prépare un relevé": [
"Prépare un relevé",
"Prepares a survey",
"Prepara un levantamiento",
"Bereitet eine Erfassung vor",
"Готовит обследование",
"Готує обстеження",
"准备测绘",
"يعد مسحًا"
],
"Prépare un rendez-vous culturel": [
"Prépare un rendez-vous culturel",
"Prepares a cultural meeting",
"Prepara una cita cultural",
"Bereitet ein Kulturtreffen vor",
"Готовит культурную встречу",
"Готує культурну зустріч",
"准备文化会面",
"يعد لقاءً ثقافيًا"
],
"Prépare une esquisse": [
"Prépare une esquisse",
"Prepares a sketch",
"Prepara un boceto",
"Bereitet eine Skizze vor",
"Готовит эскиз",
"Готує ескіз",
"准备草图",
"يعد رسمًا"
],
"Prépare une médiation": [
"Prépare une médiation",
"Prepares an interpretation session",
"Prepara una mediación",
"Bereitet eine Vermittlung vor",
"Готовит сеанс медиации",
"Готує сеанс медіації",
"准备讲解",
"يعد جلسة وساطة"
],
"Raconte la ville": [
"Raconte la ville",
"Tells stories of the city",
"Cuenta historias de la ciudad",
"Erzählt von der Stadt",
"Рассказывает о городе",
"Розповідає про місто",
"讲述城市故事",
"يروي قصص المدينة"
],
"Range ses croquis": [
"Range ses croquis",
"Puts sketches away",
"Ordena sus bocetos",
"Räumt Skizzen auf",
"Убирает эскизы",
"Прибирає ескізи",
"收起草图",
"يرتب رسوماته"
],
"Recense des sites": [
"Recense des sites",
"Inventories sites",
"Cataloga lugares",
"Erfasst Orte",
"Составляет список мест",
"Складає перелік місць",
"清点地点",
"يحصي المواقع"
],
"Recherche": [
"Recherche",
"Research",
"Investigación",
"Forschung",
"Исследование",
"Дослідження",
"研究",
"بحث"
],
"Rejoint le groupe": [
"Rejoint le groupe",
"Joins the group",
"Se une al grupo",
"Schließt sich der Gruppe an",
"Присоединяется к группе",
"Приєднується до групи",
"加入小组",
"ينضم إلى المجموعة"
],
"Relit les inventaires": [
"Relit les inventaires",
"Reviews inventories",
"Revisa inventarios",
"Prüft Inventare",
"Перечитывает описи",
"Перечитує описи",
"复查清单",
"يراجع قوائم الجرد"
],
"Relit les références": [
"Relit les références",
"Reviews references",
"Revisa referencias",
"Prüft Referenzen",
"Перечитывает ссылки",
"Перечитує посилання",
"复查参考资料",
"يراجع المراجع"
],
"Relit les sources": [
"Relit les sources",
"Reviews sources",
"Revisa fuentes",
"Prüft Quellen",
"Перечитывает источники",
"Перечитує джерела",
"复查来源",
"يراجع المصادر"
],
"Relit son carnet": [
"Relit son carnet",
"Reviews a notebook",
"Revisa su cuaderno",
"Liest sein Notizbuch erneut",
"Перечитывает блокнот",
"Перечитує записник",
"重读笔记",
"يعيد قراءة دفتره"
],
"Rencontre": [
"Rencontre",
"Meeting",
"Encuentro",
"Begegnung",
"Встреча",
"Зустріч",
"相遇",
"لقاء"
],
"Rendez-vous": [
"Rendez-vous",
"Appointment",
"Cita",
"Termin",
"Встреча по договорённости",
"Зустріч за домовленістю",
"约见",
"موعد"
],
"Résume une découverte": [
"Résume une découverte",
"Summarizes a discovery",
"Resume un descubrimiento",
"Fasst eine Entdeckung zusammen",
"Подводит итог открытия",
"Підсумовує відкриття",
"总结发现",
"يلخص اكتشافًا"
],
"Se promène": [
"Se promène",
"Takes a stroll",
"Pasea",
"Spaziert",
"Гуляет",
"Гуляє",
"散步",
"يتنزه"
],
"Sortie culturelle": [
"Sortie culturelle",
"Cultural outing",
"Salida cultural",
"Kulturausflug",
"Культурная прогулка",
"Культурна прогулянка",
"文化出游",
"نزهة ثقافية"
],
"Teste un modèle": [
"Teste un modèle",
"Tests a model",
"Prueba un modelo",
"Testet ein Modell",
"Тестирует модель",
"Тестує модель",
"测试模型",
"يختبر نموذجًا"
],
"Travaille sur son esquisse": [
"Travaille sur son esquisse",
"Works on a sketch",
"Trabaja en su boceto",
"Arbeitet an seiner Skizze",
"Работает над эскизом",
"Працює над ескізом",
"绘制草图",
"يعمل على رسمه"
],
"Veille sur les archives": [
"Veille sur les archives",
"Looks after archives",
"Cuida los archivos",
"Wacht über Archive",
"Следит за архивами",
"Дбає про архіви",
"看管档案",
"يرعى الأرشيف"
],
"Vie civique": [
"Vie civique",
"Civic life",
"Vida cívica",
"Bürgerleben",
"Гражданская жизнь",
"Громадське життя",
"市民生活",
"الحياة المدنية"
],
"Vie de quartier": [
"Vie de quartier",
"Neighbourhood life",
"Vida del barrio",
"Stadtteilleben",
"Жизнь района",
"Життя району",
"街区生活",
"حياة الحي"
],
"Visite culturelle": [
"Visite culturelle",
"Cultural visit",
"Visita cultural",
"Kulturbesuch",
"Культурное посещение",
"Культурне відвідування",
"文化参观",
"زيارة ثقافية"
],
"Vérifie ses notes": [
"Vérifie ses notes",
"Checks notes",
"Verifica sus notas",
"Prüft Notizen",
"Проверяет записи",
"Перевіряє записи",
"检查笔记",
"يتحقق من ملاحظاته"
],
"Échange au parvis": [
"Échange au parvis",
"Talks on the forecourt",
"Conversa en la explanada",
"Austausch auf dem Vorplatz",
"Беседует на площади",
"Розмовляє на площі",
"在前庭交流",
"يتبادل الحديث في الساحة"
],
"Échange d’idées": [
"Échange d’idées",
"Exchange of ideas",
"Intercambio de ideas",
"Ideenaustausch",
"Обмен идеями",
"Обмін ідеями",
"创意交流",
"تبادل الأفكار"
],
"Échange sur les collections et leur provenance": [
"Échange sur les collections et leur provenance",
"Discusses collections and their provenance",
"Habla de colecciones y procedencia",
"Bespricht Sammlungen und ihre Herkunft",
"Обсуждает коллекции и их происхождение",
"Обговорює колекції та їх походження",
"讨论藏品及其来源",
"يتبادل الحديث حول المجموعات ومنشئها"
],
"Écouter": [
"Écouter",
"Listen",
"Escuchar",
"Zuhören",
"Слушать",
"Слухати",
"倾听",
"استمع"
],
"Étude": [
"Étude",
"Study",
"Estudio",
"Studium",
"Учёба",
"Навчання",
"学习",
"دراسة"
],
"Étudie la provenance": [
"Étudie la provenance",
"Studies provenance",
"Estudia la procedencia",
"Untersucht die Herkunft",
"Изучает происхождение",
"Вивчає походження",
"研究来源",
"يدرس المنشأ"
],
"Étudie le patrimoine": [
"Étudie le patrimoine",
"Studies heritage",
"Estudia el patrimonio",
"Untersucht Kulturerbe",
"Изучает наследие",
"Вивчає спадщину",
"研究遗产",
"يدرس التراث"
],
"Étudie les collections": [
"Étudie les collections",
"Studies collections",
"Estudia las colecciones",
"Untersucht Sammlungen",
"Изучает коллекции",
"Вивчає колекції",
"研究藏品",
"يدرس المجموعات"
],
"Étudie une licence": [
"Étudie une licence",
"Studies a licence",
"Estudia una licencia",
"Untersucht eine Lizenz",
"Изучает лицензию",
"Вивчає ліцензію",
"研究许可",
"يدرس ترخيصًا"
],
"Arrive au stade": [
"Arrive au stade",
"Arrives at the stadium",
"Llega al estadio",
"Kommt am Stadion an",
"Прибывает на стадион",
"Прибуває на стадіон",
"抵达体育场",
"يصل إلى الملعب"
],
"discute de l’exposition": [
"discute de l’exposition",
"Discusses the exhibition",
"Habla de la exposición",
"Bespricht die Ausstellung",
"Обсуждает выставку",
"Обговорює виставку",
"讨论展览",
"يناقش المعرض"
],
"regarde le programme": [
"regarde le programme",
"Looks at the programme",
"Mira el programa",
"Schaut das Programm an",
"Смотрит программу",
"Дивиться програму",
"查看节目单",
"ينظر إلى البرنامج"
],
"attend une visite": [
"attend une visite",
"Waits for a visit",
"Espera una visita",
"Wartet auf einen Besuch",
"Ожидает посещение",
"Очікує відвідування",
"等待参观",
"ينتظر زيارة"
],
"Attend près de l’entrée": [
"Attend près de l’entrée",
"Waits near the entrance",
"Espera cerca de la entrada",
"Wartet am Eingang",
"Ждёт у входа",
"Чекає біля входу",
"在入口附近等待",
"ينتظر قرب المدخل"
],
"Accueil et explications locales": [
"Accueil et explications locales",
"Welcome and local explanations",
"Bienvenida y explicaciones locales",
"Empfang und lokale Erläuterungen",
"Приём и местные объяснения",
"Прийом і місцеві пояснення",
"接待与本地讲解",
"الاستقبال والشروحات المحلية"
]
});
const index=lang=>Math.max(0,PLACE_NAME_LANGS.indexOf(lang));
const langId=lang=>PLACE_NAME_LANGS[index(lang)];
const pick=(table,key,lang)=>Object.hasOwn(table,key)?table[key][index(lang)]:null;
const label=(text,language,localized)=>Object.freeze({text,language,localized});
// Object form checks the actual original name against the authored map.
// A future renamed building remains its actual name until the catalog is updated.
export function localizedBuildingName(buildingOrId,lang){
 const id=typeof buildingOrId==='string'?buildingOrId:buildingOrId?.id,source=typeof buildingOrId==='object'?buildingOrId?.name:null;
 if(!Object.hasOwn(BUILDINGS,id))return source||String(id??'');
 if(typeof source==='string'&&source!==BUILDINGS[id][0])return source;
 return BUILDINGS[id][index(lang)];
}
export function localizedDistrictName(id,lang){return pick(DISTRICTS,id,lang)||String(id??'')}
export function localizedActivityLabel(source,lang){
 if(typeof source!=='string')return label('','fr',false);
 const t=pick(ACTIVITIES,source,lang);if(t!==null)return label(t,langId(lang),true);
 const d=dialogueText(source,lang);return label(d.text,d.language,d.localized);
}
export function localizedResidentRole(source,lang){
 if(typeof source!=='string')return label('','fr',false);lang=langId(lang);
 if(lang==='fr')return label(source,'fr',true);
 const t=pick(ROLES,source,lang);if(t!==null)return label(t,lang,true);
 const d=dialogueText(source,lang);if(d.localized)return label(d.text,d.language,true);
 if(/^Résident XA-\d{4}$/.test(source)){const name=source.slice('Résident '.length),v=dialogueTemplate(source,'Résident {name}',{name},lang);return label(v.text,v.language,v.localized)}
 // Specialty headings are exact reviewed educational topics, never invented roles.
 const specialist=/^Résident (XA-\d{4}) · (.+)$/.exec(source);
 if(specialist){
  const [,name,heading]=specialist;
  const matching=Object.keys(BUILDINGS).filter(id=>moduleTopic(id,'fr')?.title===heading).map(id=>moduleTopic(id,lang));
  const names=new Set(matching.filter(topic=>topic?.locale===lang).map(topic=>topic.title));
  if(matching.length&&matching.every(topic=>topic?.locale===lang)&&names.size===1){
   const base='Résident '+name,v=dialogueTemplate(base,'Résident {name}',{name},lang);
   if(v.localized)return label(v.text+' · '+[...names][0],lang,true);
  }
 }
 // The prefix is a proper character name, not a role. Translate only an
 // exact known descriptive suffix; do not infer gender/occupation or IDs.
 const i=source.indexOf(' · ');if(i>0){const prefix=source.slice(0,i),suffix=source.slice(i+3),role=pick(ROLES,suffix,lang),v=dialogueText(suffix,lang);if(role||v.localized)return label(prefix+' · '+(role||v.text),lang,true);}
 const supporter=/^Supporter (\d{1,2})$/.exec(source);if(supporter){const role=pick(ROLES,'Supporter · Arène des Trois Lunes',lang).split(' · ')[0];return label(role+' '+supporter[1],lang,true)}
 return label(source,'fr',false);
}
export const localizedBuildingIds=Object.freeze(Object.keys(BUILDINGS));
export const localizedRoomRoleSources=Object.freeze(Object.keys(ROLES));
export const localizedActivitySources=Object.freeze(Object.keys(ACTIVITIES));
