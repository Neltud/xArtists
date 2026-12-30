// Proper names retained. Translate descriptive labels and common exonyms only.
const labels={
3:['Grand Menhir brisé','Great Broken Menhir','Gran Menhir Partido','Großer zerbrochener Menhir','Большой расколотый менгир','Великий розколотий менгір','大断裂立石','المنهير الكبير المكسور'],
8:['Sanctuaire de Corseul','Corseul sanctuary','Santuario de Corseul','Heiligtum von Corseul','Святилище Корсёля','Святилище Корселя','Corseul 圣所','معبد Corseul'],
10:['Arènes de Nîmes','Nîmes amphitheatre','Anfiteatro de Nîmes','Amphitheater von Nîmes','Амфитеатр Нима','Амфітеатр Німа','尼姆圆形竞技场','مدرج نيم'],
11:['Théâtre d’Orange','Theatre of Orange','Teatro de Orange','Theater von Orange','Театр Оранжа','Театр Оранжа','奥朗日剧院','مسرح أورانج'],
12:['Temple de Taffeh','Temple of Taffeh','Templo de Taffeh','Tempel von Taffeh','Храм Таффеха','Храм Таффеха','塔费神庙','معبد تافه'],
14:['Panthéon','Pantheon','Panteón','Pantheon','Пантеон','Пантеон','万神殿','البانثيون'],
16:['Plateau de Gizeh · Grande pyramide','Giza plateau · Great Pyramid','Meseta de Guiza · Gran Pirámide','Plateau von Gizeh · Große Pyramide','Плато Гиза · Великая пирамида','Плато Гіза · Велика піраміда','吉萨高原 · 大金字塔','هضبة الجيزة · الهرم الأكبر'],
17:['Colisée','Colosseum','Coliseo','Kolosseum','Колизей','Колізей','罗马斗兽场','الكولوسيوم'],
18:['Forum de Pompéi','Forum of Pompeii','Foro de Pompeya','Forum von Pompeji','Форум Помпей','Форум Помпеїв','庞贝广场','منتدى بومبي'],
21:['Arc d’Hadrien','Arch of Hadrian','Arco de Adriano','Hadriansbogen','Арка Адриана','Арка Адріана','哈德良拱门','قوس هادريان'],
22:['Bucegi · Babele et Sfinxul','Bucegi · Babele and Sfinxul','Bucegi · Babele y Sfinxul','Bucegi · Babele und Sfinxul','Бучеджи · Бабеле и Сфинксул','Бучеджі · Бабеле та Сфінксул','布切吉 · Babele 与 Sfinxul','بوتشيجي · Babele و Sfinxul']};
export const siteLabel=(i,lang,source)=>labels[i]?.[['fr','en','es','de','ru','uk','zh','ar'].indexOf(lang)]??source;
