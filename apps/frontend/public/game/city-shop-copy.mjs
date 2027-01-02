// Native shop navigation labels only. Proper brands, IDs and commerce terms
// remain original; this does not assert availability or activate a sale.
const langs=['fr','en','es','de','ru','uk','zh','ar'];
const row=s=>Object.freeze(s.split('|'));
const labels=Object.freeze({
 summary:row('Commerces · 4 boutiques et 12 vitrines|Shops · 4 stores and 12 displays|Comercios · 4 tiendas y 12 escaparates|Geschäfte · 4 Läden und 12 Schaufenster|Магазины · 4 магазина и 12 витрин|Крамниці · 4 магазини та 12 вітрин|商铺 · 4 家店和 12 个展示橱窗|المتاجر · 4 متاجر و12 واجهة عرض'),
 marketCatalog:row('Voir les annonces NFT en EGLD|View NFT listings in EGLD|Ver anuncios NFT en EGLD|NFT-Angebote in EGLD ansehen|Смотреть объявления NFT в EGLD|Переглянути оголошення NFT в EGLD|查看 EGLD 的 NFT 挂单|عرض قوائم NFT بعملة EGLD'),
 marketRoute:row('Aller au Marketplace 3D|Go to the 3D Marketplace|Ir al Marketplace 3D|Zum 3D-Marktplatz|К 3D-маркетплейсу|До 3D-маркетплейсу|前往 3D 市场|اذهب إلى السوق ثلاثي الأبعاد'),
 marketAccess:row('Consulter le Marketplace sans 3D|View the Marketplace without 3D|Consultar el Marketplace sin 3D|Marktplatz ohne 3D ansehen|Посмотреть маркетплейс без 3D|Переглянути маркетплейс без 3D|无需 3D 查看市场|عرض السوق دون ثلاثية الأبعاد'),
 showroomDemo:row('Galerie 3D : créations et PNJ · aperçu sans vente|3D gallery: artworks and NPCs · preview only, no sales|Galería 3D: obras y PNJ · muestra sin ventas|3D-Galerie: Werke und NPCs · Vorschau ohne Verkauf|3D-галерея: искусство и NPC · просмотр без продаж|3D-галерея: твори та NPC · перегляд без продажів|3D 展厅：作品和 NPC · 仅预览，不销售|معرض ثلاثي الأبعاد: أعمال وشخصيات · معاينة دون بيع'),
 showroomAccess:row('Catalogue accessible : créations et PNJ · aperçu sans vente|Accessible catalogue: artworks and NPCs · preview only, no sales|Catálogo accesible: obras y PNJ · muestra sin ventas|Barrierefreier Katalog: Werke und NPCs · Vorschau ohne Verkauf|Доступный каталог: искусство и NPC · без продаж|Доступний каталог: твори та NPC · без продажів|无障碍目录：作品和 NPC · 仅预览，不销售|كتالوج ميسّر: أعمال وشخصيات · معاينة دون بيع'),
 destination:row('Destination|Destination|Destino|Ziel|Пункт назначения|Місце призначення|目的地|الوجهة'),
 indoor:row('Boutiques à visiter|Walk-in shops|Tiendas visitables|Begehbare Läden|Магазины для посещения|Крамниці для відвідування|可进入的商铺|متاجر قابلة للزيارة'),
 garden:row('Vitrines des jardins|Garden displays|Escaparates de jardines|Gartenvitrinen|Садовые витрины|Садові вітрини|花园展示橱窗|واجهات الحدائق'),
 mall:row('Dans la galerie des Horizons|Inside the Horizons gallery|En la galería Horizons|In der Horizons-Galerie|В галерее Horizons|У галереї Horizons|在 Horizons 展厅内|داخل معرض Horizons'),
 accessible:row('Visite du lieu associé|Visit the associated place|Visita al lugar asociado|Zugehörigen Ort besuchen|Посещение связанного места|Відвідування пов’язаного місця|参观相关地点|زيارة المكان المرتبط'),
 car:row('Descends du véhicule pour suivre le trajet à pied.|Get out of the vehicle to follow the walking route.|Baja del vehículo para seguir la ruta a pie.|Steige aus, um den Fußweg zu nutzen.|Выйди из машины, чтобы идти пешком.|Вийди з автомобіля, щоб іти пішки.|请先下车，再步行前往。|انزل من المركبة لمتابعة المسار سيرًا.'),
 nearEnter:row('À proximité · Entrer|Nearby · Enter|Cerca · Entrar|In der Nähe · Eintreten|Рядом · Войти|Поруч · Увійти|附近 · 进入|بالقرب · دخول'),
 nearView:row('À proximité · Consulter|Nearby · View|Cerca · Consultar|In der Nähe · Ansehen|Рядом · Смотреть|Поруч · Переглянути|附近 · 查看|بالقرب · عرض'),
 distance:row('{n} m à vol d’oiseau|{n} m straight-line distance|{n} m en línea recta|{n} m Luftlinie|{n} м по прямой|{n} м по прямій|直线距离 {n} 米|{n} م بخط مستقيم'),
 dossier:row('Dossier accessible sans marche|Accessible information without walking|Información accesible sin caminar|Barrierefreie Informationen ohne Fußweg|Доступная информация без перемещения|Доступна інформація без переміщення|无需行走即可查看资料|معلومات ميسّرة دون مشي'),
 floor:row('RDC|Ground floor|Planta baja|Erdgeschoss|Первый этаж|Перший поверх|首层|الطابق الأرضي'),
 singleEntry:row('entrée unique puis|single entrance, then|entrada única y luego|einziger Eingang, dann|единственный вход, затем|єдиний вхід, потім|唯一入口，然后|مدخل واحد ثم'),
 view:row('Consulter la destination|View destination|Consultar destino|Ziel ansehen|Посмотреть место|Переглянути місце|查看目的地|عرض الوجهة'),
 indoorRoute:row('Suivre le chemin intérieur|Follow the indoor route|Seguir la ruta interior|Innenweg folgen|Следовать по внутреннему пути|Слідувати внутрішнім шляхом|沿室内路线前行|اتبع المسار الداخلي'),
 galleryRoute:row('Itinéraire vers la galerie|Route to the gallery|Ruta a la galería|Weg zur Galerie|Путь к галерее|Шлях до галереї|前往展厅的路线|المسار إلى المعرض'),
 choose:row('Choisir ce lieu|Choose this place|Elegir este lugar|Diesen Ort wählen|Выбрать это место|Обрати це місце|选择此地点|اختر هذا المكان'),
 walk:row('Itinéraire à pied|Walking route|Ruta a pie|Fußweg|Пеший маршрут|Пішохідний маршрут|步行路线|مسار المشي'),
 cafe:row('GH-04 · Café des voyageurs|GH-04 · Travelers’ café|GH-04 · Café de viajeros|GH-04 · Reisecafé|GH-04 · Кафе путешественников|GH-04 · Кафе мандрівників|GH-04 · 旅行者咖啡馆|GH-04 · مقهى المسافرين'),
 forum:row('Forum des spectacles|Performances forum|Foro de espectáculos|Veranstaltungsforum|Форум представлений|Форум вистав|演出论坛|منتدى العروض')
});
const shopNames=Object.freeze({
 'book-hall':row('Librairie Horizon|Horizon Bookshop|Librería Horizon|Buchhandlung Horizon|Книжный магазин Horizon|Книгарня Horizon|Horizon 书店|مكتبة Horizon'),
 'design-hall':row('Design Lab 2056|Design Lab 2056|Design Lab 2056|Design Lab 2056|Design Lab 2056|Design Lab 2056|Design Lab 2056|Design Lab 2056'),
 'travel-hall':row('Horizon Voyages|Horizon Travel|Horizon Viajes|Horizon Reisen|Horizon Путешествия|Horizon Подорожі|Horizon 旅行社|Horizon للسفر'),
 'stage-hall':row('Galerie des Horizons · Forum des spectacles|Horizons Gallery · Performances forum|Galería Horizons · Foro de espectáculos|Horizons-Galerie · Veranstaltungsforum|Галерея Horizons · Форум представлений|Галерея Horizons · Форум вистав|Horizons 展厅 · 演出论坛|معرض Horizons · منتدى العروض'),
 'explore-original':row('Galerie marchande|Shopping gallery|Galería comercial|Ladengalerie|Торговая галерея|Торгова галерея|商业画廊|معرض تجاري'),
 'art-bookshop':row('Librairie des arts|Art bookshop|Librería de arte|Kunstbuchhandlung|Книжный магазин искусства|Мистецька книгарня|艺术书店|مكتبة الفنون'),
 'create-original':row('Atelier des créateurs|Creators’ studio|Taller de creadores|Kreativatelier|Мастерская авторов|Майстерня творців|创作者工作室|ورشة المبدعين'),
 'design-shop':row('Design & galeries|Design & galleries|Diseño y galerías|Design & Galerien|Дизайн и галереи|Дизайн і галереї|设计与画廊|التصميم والمعارض'),
 'intelligence-original':row('Pavillon des savoirs|Knowledge pavilion|Pabellón del conocimiento|Wissenspavillon|Павильон знаний|Павільйон знань|知识展馆|جناح المعرفة'),
 'world-travel':row('Agence des voyages culturels|Cultural travel agency|Agencia de viajes culturales|Kulturreiseagentur|Агентство культурных путешествий|Агенція культурних подорожей|文化旅行社|وكالة السفر الثقافي'),
 'finance-original':row('Librairie des éditions|Publishers’ bookshop|Librería editorial|Verlagsbuchhandlung|Издательский книжный магазин|Видавнича книгарня|出版社书店|مكتبة دار النشر'),
 'art-exchange':row('Salon des enchères|Auction showroom|Sala de subastas|Auktionssalon|Аукционный салон|Аукціонний салон|拍卖展厅|قاعة المزادات'),
 'workspace-original':row('Maison des collections|House of collections|Casa de colecciones|Haus der Sammlungen|Дом коллекций|Дім колекцій|收藏馆|دار المجموعات'),
 'media-shop':row('Kiosque de presse DAILY|DAILY news kiosk|Quiosco de prensa DAILY|DAILY-Pressekiosk|Пресс-киоск DAILY|Прес-кіоск DAILY|DAILY 报刊亭|كشك صحافة DAILY'),
 'community-original':row('Galerie communautaire|Community gallery|Galería comunitaria|Gemeinschaftsgalerie|Общественная галерея|Громадська галерея|社区画廊|معرض المجتمع'),
 'community-stage':row('Billetterie culturelle|Cultural ticket office|Taquilla cultural|Kulturkasse|Билетная касса культуры|Культурна каса|文化售票处|شباك التذاكر الثقافية')
});
const index=lang=>Math.max(0,langs.indexOf(lang));
export function shopText(lang,key,vars={}){return (labels[key]?.[index(lang)]||'').replace(/\{(\w+)\}/g,(_,n)=>String(vars[n]??''))}
export function shopName(shop,lang){return shopNames[shop?.id]?.[index(lang)]||shop?.name||''}
