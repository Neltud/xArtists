// Presentation-only translations of the exact 48 authored canonical quizzes.
// IDs, answer order, correct index, scoring, source URLs and provenance remain canonical.
import {quests} from './city-life.mjs';
export const QUIZ_LANGUAGES=Object.freeze(['fr','en','es','de','ru','uk','zh','ar']);
// id | title | question | answer 0 | answer 1 | answer 2 | explanation | optional clue
// '=' means the canonical explanation is exactly the correct answer plus a period.
const raw=Object.freeze({
 en:`guide|The city map|How do you reach another module?|Choose a destination and follow the route|Sign a payment to walk|Share your private key|=
museum|Ways of seeing|Which art movement represents several viewpoints in a single composition?|Cubism|Pointillism|Fauvism|Cubism deconstructs the single perspective, notably in Braque and Picasso's work.
maison|The artist and their time|Which process lets a printmaker produce several impressions of the same image?|Print from a matrix|Mix fresh pigment into paper|Number each drawing before painting it|A print is taken from a matrix, such as an engraved plate or a wooden block.
tours|Tracing the Silk Roads|Which map would best represent the Silk Roads?|A single overland route from China to Rome|A network of land and sea routes|A sea route reserved for silk|These routes connected several regions by land and sea. Goods travelled along them, as did skills and ideas.|At the globe, compare overland routes with those following the coasts.
history|Three scripts on one stone|Which scripts appear on the Rosetta Stone?|Hieroglyphs, Latin and Phoenician|Cuneiform, ancient Greek and Demotic|Hieroglyphs, Demotic and ancient Greek|The stone presents the decree in three scripts. The ancient Greek version gave researchers a point of comparison with the two Egyptian versions.|At the research desk, imagine three versions of the same decree arranged one below another.
editions|Setting a Gutenberg page|What was used to set the text of the Gutenberg Bible?|Movable metal type|An engraved wooden block for each page|Stencils cut for each printing|Metal type was assembled to print the text and then reused for other pages. This work is a milestone in Western European printing, not its global starting point.|At the press, imagine lines that the printer can dismantle before setting the next page.
venues|Cultural event|What should be confirmed before an event?|Only the decoration|Date, venue and access arrangements|The organizer's password|=
daily|Fact and interpretation|Two newspapers cite the same report for a figure. How many independent sources does this figure have here?|Two|One|None: a report cannot be a source|Both articles refer to the same primary source. Their number does not constitute independent confirmation.
studio|Seaweed without a camera|How did Anna Atkins make her cyanotypes of algae?|By placing algae on sensitized paper before exposing it to light|By engraving each silhouette on a copper plate|By painting the outlines on blue paper|Atkins placed algae directly on the paper. Light reached the background around the specimen and revealed its silhouette: no camera was necessary.|Imagine an herbarium sheet with a blue background and a pale algae silhouette.
twin|Measuring rather than imagining|How does photogrammetry reconstruct the shape of an object?|It infers shape from a single shadow|It measures pixel temperature|It identifies the same details in photos taken from several angles|Correspondences between several images help estimate the distance and position of points in 3D.
academy|The repeating star|Which operation creates a regular network of geometric patterns?|Change the pattern randomly in each cell|Enlarge a single pattern without repeating it|Repeat and orient simple shapes according to a rule|In many Islamic geometric decorations, circles, squares and polygons are repeated, oriented or interlaced to form complex compositions.|Imagine an eight-pointed star and look for the simple shapes it might contain.
lab|The experiment|What does a control group enable?|Guaranteeing the result|Comparing an intervention with a reference|Removing observations|=
gallery-builder|Carrying water across a valley|What was the Pont du Gard's main role in the Roman aqueduct?|Protecting the fortified entrance to Nîmes|Carrying a water conduit across the Gardon|Linking two roads for land convoys|The bridge allowed the water conduit to cross the Gardon. It was part of an approximately 50 km aqueduct supplying ancient Nîmes.|At the model, look for what passed along the very top of the Pont du Gard.
collective-gallery|The shared gallery|What should be checked before exhibiting a work?|The frame colour|Rights and permission to exhibit|The account's popularity|Check rights and permissions.
makers-house|Building together|Does a local architectural preview confer a title of ownership?|Always|Only with a 3D image|No, it remains a draft|A local preview confers no title.
world-rights|The rights register|What should you consult before reusing a work?|Its licence and applicable permissions|The number of views|The file's colour|=
legal|The creator's rights|Does owning an NFT automatically transfer all associated copyright?|Always|No, rights depend notably on licences and contracts|Only when the NFT is rare|Transferring a token and transferring copyright are distinct.
nft-factory|The fingerprint workshop|Which process compares the integrity of two digital files?|Change their extensions|Compare their cryptographic fingerprints|Reduce their size|A cryptographic fingerprint can detect a change; it does not by itself certify quality or authorship.
rwa|The certificate|Is a digital certificate sufficient to prove physical ownership?|Yes, always|Yes, if the file is large|No, the documents and associated rights must be checked|=
market|The collector's eye|What should be checked before acquiring an NFT?|Collection, contract, price and rights|Only the logo|A promise of returns|=
auction|The hammer|What should you read before bidding?|Only the photo|The auction terms, fees and rules|Other bidders' balances|=
portfolio|The personal cabinet|Which information distinguishes a real asset from a game object?|Its colour|Its size on screen|Its provenance and verifiable reference|=
ads|The advertising wall|How can advertising be distinguished from editorial content?|Clearly identify sponsored content|Hide the sponsor|Invent a recommendation|=
tip|Voluntary patronage|What must precede an actual donation?|An explicit choice of beneficiary and amount|An automatic character action|A hidden transfer|=
app|First visit|How do you access a real service from the city?|Send funds spontaneously|Use the place's terminal|Install an unknown wallet|=
identity|The attestation|Does a blockchain address alone prove civil identity?|Yes, always|Yes, if it contains letters|No, suitable evidence is necessary|=
account|The personal office|Which measure protects an account?|Share your credentials|Use available protections and limit access|Disable all controls|=
wallet|What gives control|What enables a self-custodial wallet to authorize a transaction?|The public address|The private key that produces the signature|The chosen wallet name|The address is public. The private key is used to sign and must not be shared.
payments|The receipt|What should you check before confirming a payment?|Recipient, amount, currency and fees|Only the animation|The game score|=
sale|The quote|What must a commercial offer specify?|A promise of guaranteed profit|Only the logo|The service, price and terms|=
packs|The chosen service|What should you compare before subscribing to an agent service?|Its capabilities, limits and terms|Only its avatar|A promise of profit|=
status|The network signal|Should an inaccessible service be presented as operational?|Yes, always|Yes, if the site looks good|No, its status must be indicated with caution|=
lightning|The network|What should be checked before a network operation?|Network, recipient and amount|Only the interface colour|The character's name|=
entities|The connections|Does an observed relationship prove causation?|No, further evidence is needed|Yes, always|Yes, if it is recent|=
agents|Delegation|What should be defined before assigning an action to an agent?|Unlimited access to all funds|Its permissions and limits|No rules|=
lia|The oracle and evidence|What should an AI agent do before presenting uncertain information as fact?|Invent a source|Rely on its popularity|Verify its sources and indicate uncertainty|A reliable answer distinguishes facts, hypotheses and the limits of evidence.
simulation|The difference between a test and proof|A simulated strategy performs well on historical data. What should be done before drawing a conclusion?|Present it as guaranteed returns|Evaluate it over another period and account for fees|Discard periods of declining performance|Testing on new data with realistic fees helps identify overfitting. It does not guarantee future results.
command|Eagle's arrival on the Moon|In which lunar 'sea' did Apollo 11's Eagle module land in 1969?|Sea of Rains|Sea of Tranquility|Sea of Serenity|NASA locates the Apollo 11 landing site in the Sea of Tranquility, a vast dark region of the lunar surface.|At the control centre, compare the names of the Moon's great plains: these 'seas' are not oceans.
analytics|Purchasing power|If the price of a representative basket rises by 10% and your income stays the same, what happens?|You can buy less of the basket|Your income rises in real value|You can buy the same amount|With the same nominal income, a more expensive basket reduces purchasing power. The exact effect depends on what you buy.
trading|Risk|Does past performance guarantee future gains?|Yes|No|Only with an agent|=
tro|Token documentation|Where should you look for verifiable token characteristics?|A rumour|Game decor|Contract and official documentation|=
tro-crosschain|The right network|What should you check before a transfer between networks?|Compatibility, address and fees|Only the symbol|The district name|=
staking|Staking conditions|What should you check before delegating assets?|Only the displayed rate|Risks, lockup and terms|An oral guarantee|=
liquidity|Reserves|Does providing liquidity involve risks?|No, never|Only at night|Yes, including impermanent loss depending on the pool|=
hatom|Collateral|Before a collateralized loan, what risk should you understand?|Liquidation if collateral is insufficient|A change of decor|The number of NPCs|=
burnify|The transaction register|How can an actual token burn be verified?|Rely on an animation|Consult on-chain evidence and operations|Read a slogan|=
dao|The city deliberates|Which principle reduces conflicts of interest in a collective decision?|Transparency and explicit voting rules|Absence of rules|Secrecy about personal interests|Transparency about interests and decision-making rules promotes responsible governance.
civic-hall|The public square|How can a shared space be preserved?|Respect common rules|Appropriate all plots|Publish private data|=`,
 es:`guide|El mapa de la ciudad|¿Cómo llegar a otro módulo?|Elegir un destino y seguir la ruta|Firmar un pago para caminar|Compartir la clave privada|=
museum|Formas de mirar|¿Qué movimiento artístico representa varios puntos de vista en una misma composición?|El cubismo|El puntillismo|El fauvismo|El cubismo deconstruye la perspectiva única, especialmente en Braque y Picasso.
maison|El artista y su época|¿Qué procedimiento permite a un grabador producir varias estampas de una misma imagen?|Imprimir a partir de una matriz|Mezclar pigmento fresco en el papel|Numerar cada dibujo antes de pintarlo|La estampa se obtiene de una matriz, por ejemplo una placa grabada o una plancha de madera.
tours|Trazar las rutas de la seda|¿Qué mapa representaría mejor las rutas de la seda?|Una única ruta terrestre de China a Roma|Una red de rutas terrestres y marítimas|Una ruta marítima reservada a la seda|Estas rutas conectaban varias regiones por tierra y mar. Por ellas circulaban productos, saberes e ideas.|En el globo, compara los trayectos terrestres y los que siguen las costas.
history|Tres escrituras en una piedra|¿Qué escrituras aparecen en la piedra de Rosetta?|Jeroglíficos, latín y fenicio|Cuneiforme, griego antiguo y demótico|Jeroglíficos, demótico y griego antiguo|La piedra presenta el decreto en tres escrituras. La versión en griego antiguo permitió comparar las dos versiones egipcias.|En la mesa de investigación, imagina tres versiones del mismo decreto colocadas una debajo de otra.
editions|Componer una página de Gutenberg|¿Con qué se componía el texto de la Biblia de Gutenberg?|Tipos móviles de metal|Una plancha de madera grabada para cada página|Plantillas recortadas para cada impresión|Los tipos metálicos se ensamblaban para imprimir y se reutilizaban en otras páginas. La obra es un hito de la imprenta en Europa occidental, no su origen mundial.|Ante la prensa, imagina las líneas que el impresor puede desmontar antes de componer la siguiente página.
venues|Cita cultural|¿Qué confirmar antes de un evento?|Solo la decoración|Fecha, lugar y condiciones de acceso|La contraseña del organizador|=
daily|El hecho y la interpretación|Dos periódicos citan el mismo informe para una cifra. ¿Cuántas fuentes independientes tiene esa cifra aquí?|Dos|Una|Ninguna: un informe no puede ser una fuente|Ambos artículos remiten a la misma fuente primaria. Su número no equivale a una confirmación independiente.
studio|El alga sin cámara|¿Cómo obtuvo Anna Atkins sus cianotipos de algas?|Colocando algas sobre papel sensibilizado antes de exponerlo a la luz|Grabando cada silueta en una placa de cobre|Pintando los contornos sobre papel azul|Atkins colocaba las algas directamente sobre el papel. La luz alcanzaba el fondo alrededor del espécimen y revelaba su silueta: no necesitaba cámara.|Imagina una hoja de herbario con fondo azul y silueta clara de alga.
twin|Medir en vez de imaginar|¿Cómo reconstruye la fotogrametría el relieve de un objeto?|Deduce el relieve de una sola sombra|Mide la temperatura de los píxeles|Identifica los mismos detalles en fotos tomadas desde varios ángulos|Las correspondencias entre imágenes permiten estimar la distancia y posición de los puntos en 3D.
academy|La estrella que se repite|¿Qué operación permite crear una red regular de motivos geométricos?|Cambiar el motivo al azar en cada casilla|Ampliar un único motivo sin repetirlo|Repetir y orientar formas simples según una regla|En muchos decorados geométricos islámicos se repiten, orientan o entrelazan círculos, cuadrados y polígonos para formar conjuntos complejos.|Imagina una estrella de ocho puntas y busca las formas simples que podría contener.
lab|El experimento|¿Qué permite un grupo de control?|Garantizar el resultado|Comparar una intervención con una referencia|Eliminar observaciones|=
gallery-builder|Hacer cruzar un valle al agua|¿Cuál era la función principal del Pont du Gard en el acueducto romano?|Proteger la entrada fortificada de Nîmes|Conducir una tubería de agua a través del Gardon|Unir dos carreteras para convoyes terrestres|El puente permitía a la conducción de agua cruzar el Gardon. Formaba parte de un acueducto de unos 50 km que abastecía a la antigua Nîmes.|Ante la maqueta, busca qué pasaba por lo más alto del Pont du Gard.
collective-gallery|La galería compartida|¿Qué verificar antes de exponer una obra?|El color del marco|Los derechos y la autorización de exposición|La popularidad de la cuenta|Verificar derechos y autorizaciones.
makers-house|Construir juntos|¿Un proyecto arquitectónico local concede un título de propiedad?|Siempre|Solo con una imagen 3D|No, sigue siendo un borrador|Una vista previa local no concede ningún título.
world-rights|El registro de derechos|Antes de reutilizar una obra, ¿qué consultar?|Su licencia y las autorizaciones aplicables|El número de vistas|El color del archivo|=
legal|Los derechos del creador|¿Poseer un NFT transfiere automáticamente todos los derechos de autor asociados?|Siempre|No, los derechos dependen especialmente de licencias y contratos|Solo si el NFT es raro|La transferencia de un token y la de derechos de autor son distintas.
nft-factory|El taller de huellas|¿Qué procedimiento compara la integridad de dos archivos digitales?|Cambiar su extensión|Comparar sus huellas criptográficas|Reducir su tamaño|Una huella criptográfica permite detectar un cambio; por sí sola no certifica la calidad ni la autoría.
rwa|El certificado|¿Basta un certificado digital para demostrar la propiedad física?|Sí, siempre|Sí, si el archivo es grande|No, deben verificarse los documentos y derechos asociados|=
market|La mirada del coleccionista|Antes de adquirir un NFT, ¿qué verificar?|Colección, contrato, precio y derechos|Solo el logotipo|Una promesa de rentabilidad|=
auction|El martillo|¿Qué leer antes de pujar?|Solo la foto|Las condiciones, comisiones y reglas de la subasta|El saldo de otros postores|=
portfolio|El gabinete personal|¿Qué información distingue un activo real de un objeto del juego?|Su color|Su tamaño en pantalla|Su procedencia y referencia verificable|=
ads|El muro publicitario|¿Cómo distinguir publicidad de contenido editorial?|Identificar claramente el carácter patrocinado|Ocultar al patrocinador|Inventar una recomendación|=
tip|El mecenazgo voluntario|¿Qué debe preceder a una donación real?|Una elección explícita del beneficiario y del importe|Una acción automática del personaje|Una transferencia oculta|=
app|Primera visita|¿Cómo acceder a un servicio real desde la ciudad?|Enviar fondos espontáneamente|Utilizar el terminal del lugar|Instalar una cartera desconocida|=
identity|La acreditación|¿Una dirección blockchain demuestra por sí sola la identidad civil?|Sí, siempre|Sí, si contiene letras|No, se necesita una prueba adecuada|=
account|La oficina personal|¿Qué medida protege una cuenta?|Compartir las credenciales|Utilizar las protecciones disponibles y limitar los accesos|Desactivar todos los controles|=
wallet|Lo que da el control|¿Qué permite a una cartera autónoma autorizar una transacción?|La dirección pública|La clave privada que produce la firma|El nombre elegido para la cartera|La dirección es pública. La clave privada sirve para firmar y no debe compartirse.
payments|El recibo|¿Qué verificar antes de confirmar un pago?|Destinatario, importe, moneda y comisiones|Solo la animación|La puntuación del juego|=
sale|El presupuesto|¿Qué debe precisar una oferta comercial?|Una promesa de beneficio garantizado|Solo el logotipo|El servicio, el precio y las condiciones|=
packs|El servicio elegido|¿Qué comparar antes de contratar un servicio de agente?|Sus capacidades, límites y condiciones|Solo su avatar|Una promesa de beneficio|=
status|La señal de red|¿Debe presentarse como operativo un servicio inaccesible?|Sí, siempre|Sí, si el sitio es bonito|No, su estado debe indicarse con cautela|=
lightning|La red|¿Qué verificar antes de una operación en una red?|Red, destinatario e importe|Solo el color de la interfaz|El nombre del personaje|=
entities|Las conexiones|¿Una relación observada demuestra causalidad?|No, hacen falta pruebas adicionales|Sí, siempre|Sí, si es reciente|=
agents|La delegación|¿Qué definir antes de confiar una acción a un agente?|Acceso ilimitado a todos los fondos|Sus permisos y límites|Ninguna regla|=
lia|El oráculo y la prueba|¿Qué debe hacer un agente de IA antes de presentar información incierta como un hecho?|Inventar una fuente|Confiar en su popularidad|Verificar sus fuentes e indicar su incertidumbre|Una respuesta fiable distingue hechos, hipótesis y límites de las pruebas.
simulation|La diferencia entre prueba y evidencia|Una estrategia simulada se comporta bien con datos históricos. ¿Qué hacer antes de concluir?|Presentarla como garantía de rentabilidad|Evaluarla en otro periodo y tener en cuenta las comisiones|Excluir los periodos en que baja el resultado|Probar con datos nuevos y comisiones realistas ayuda a detectar el sobreajuste. No garantiza resultados futuros.
command|La llegada de Eagle a la Luna|¿En qué «mar» lunar se posó el módulo Eagle del Apolo 11 en 1969?|Mar de las Lluvias|Mar de la Tranquilidad|Mar de la Serenidad|La NASA sitúa el alunizaje del Apolo 11 en el Mar de la Tranquilidad, una vasta región oscura de la superficie lunar.|En el centro de control, compara los nombres de las grandes llanuras lunares: estos «mares» no son océanos.
analytics|El poder adquisitivo|Si el precio de una cesta representativa sube un 10 % y tu ingreso no cambia, ¿qué sucede?|Puedes comprar menos de esa cesta|Tu ingreso aumenta en valor real|Puedes comprar la misma cantidad|Con el mismo ingreso nominal, la cesta más cara reduce el poder adquisitivo. El efecto exacto depende de lo que compras.
trading|El riesgo|¿La rentabilidad pasada garantiza ganancias futuras?|Sí|No|Solo con un agente|=
tro|La documentación del token|¿Dónde buscar características verificables de un token?|Un rumor|Un decorado del juego|Contrato y documentación oficial|=
tro-crosschain|La red correcta|¿Qué controlar antes de una transferencia entre redes?|Compatibilidad, dirección y comisiones|Solo el símbolo|El nombre del barrio|=
staking|Las condiciones del staking|¿Qué verificar antes de delegar activos?|Solo la tasa mostrada|Riesgos, bloqueo y condiciones|Una garantía oral|=
liquidity|Las reservas|¿Proporcionar liquidez implica riesgos?|No, nunca|Solo en modo nocturno|Sí, entre ellos la pérdida impermanente según el pool|=
hatom|Las garantías|Antes de un préstamo garantizado, ¿qué riesgo comprender?|Liquidación por garantía insuficiente|El cambio de decorado|El número de PNJ|=
burnify|El registro de operaciones|¿Cómo verificar la destrucción efectiva de tokens?|Confiar en una animación|Consultar las pruebas y operaciones on-chain|Leer un eslogan|=
dao|La ciudad delibera|¿Qué principio reduce los conflictos de intereses en una decisión colectiva?|La transparencia y reglas de voto explícitas|La ausencia de reglas|El secreto sobre los intereses personales|La transparencia de los intereses y las reglas de decisión favorecen una gobernanza responsable.
civic-hall|La plaza común|¿Cómo preservar un espacio compartido?|Respetar las reglas comunes|Apropiarse de todas las parcelas|Publicar datos privados|=`,
 de:`guide|Der Stadtplan|Wie gelangst du zu einem anderen Modul?|Ein Ziel wählen und der Route folgen|Eine Zahlung fürs Gehen unterschreiben|Den privaten Schlüssel teilen|=
museum|Arten des Sehens|Welche Kunstrichtung zeigt mehrere Blickwinkel in einer einzigen Komposition?|Kubismus|Pointillismus|Fauvismus|Der Kubismus löst die einheitliche Perspektive auf, insbesondere bei Braque und Picasso.
maison|Der Künstler und seine Zeit|Mit welchem Verfahren kann ein Druckgrafiker mehrere Abzüge desselben Bildes herstellen?|Von einer Druckmatrix drucken|Frisches Pigment ins Papier mischen|Jede Zeichnung vor dem Malen nummerieren|Ein Druck wird von einer Matrix abgezogen, etwa einer gravierten Platte oder einem Holzstock.
tours|Die Seidenstraßen nachzeichnen|Welche Karte würde die Seidenstraßen am besten darstellen?|Eine einzige Landroute von China nach Rom|Ein Netz aus Land- und Seewegen|Eine nur für Seide bestimmte Seeroute|Diese Wege verbanden mehrere Regionen zu Land und zu Wasser. Waren, Fertigkeiten und Ideen wurden darüber ausgetauscht.|Vergleiche am Globus Landwege mit solchen entlang der Küsten.
history|Drei Schriften auf einem Stein|Welche Schriften finden sich auf dem Rosetta-Stein?|Hieroglyphen, Latein und Phönizisch|Keilschrift, Altgriechisch und Demotisch|Hieroglyphen, Demotisch und Altgriechisch|Der Stein zeigt das Dekret in drei Schriften. Die altgriechische Fassung bot Forschern einen Vergleichspunkt mit den beiden ägyptischen Fassungen.|Stell dir am Forschungstisch drei untereinander angeordnete Fassungen desselben Dekrets vor.
editions|Eine Gutenberg-Seite setzen|Womit wurde der Text der Gutenberg-Bibel gesetzt?|Bewegliche Metalllettern|Eine gravierte Holzplatte für jede Seite|Für jeden Druck ausgeschnittene Schablonen|Metalllettern wurden zum Drucken zusammengesetzt und für weitere Seiten wiederverwendet. Das Werk ist ein Meilenstein des Druckwesens in Westeuropa, nicht dessen weltweiter Ursprung.|Stell dir an der Presse die Zeilen vor, die der Drucker vor dem Setzen der nächsten Seite zerlegen kann.
venues|Kulturtermin|Was sollte vor einer Veranstaltung bestätigt werden?|Nur die Dekoration|Datum, Ort und Zugangsbedingungen|Das Passwort des Veranstalters|=
daily|Tatsache und Interpretation|Zwei Zeitungen nennen denselben Bericht für eine Zahl. Wie viele unabhängige Quellen hat diese Zahl hier?|Zwei|Eine|Keine: Ein Bericht kann keine Quelle sein|Beide Artikel beziehen sich auf dieselbe Primärquelle. Ihre Anzahl ist keine unabhängige Bestätigung.
studio|Algen ohne Kamera|Wie erzeugte Anna Atkins ihre Cyanotypien von Algen?|Algen auf sensibilisiertes Papier legen und es dem Licht aussetzen|Jede Silhouette in eine Kupferplatte gravieren|Die Umrisse auf blaues Papier malen|Atkins legte die Algen direkt auf das Papier. Das Licht erreichte den Hintergrund um das Exemplar und ließ seine Silhouette erscheinen: Eine Kamera war nicht nötig.|Stell dir ein Herbarblatt mit blauem Hintergrund und heller Algensilhouette vor.
twin|Messen statt vorstellen|Wie rekonstruiert die Photogrammetrie die Form eines Gegenstands?|Sie leitet die Form aus einem einzigen Schatten ab|Sie misst die Temperatur der Pixel|Sie erkennt dieselben Details auf Fotos aus verschiedenen Blickwinkeln|Übereinstimmungen zwischen mehreren Bildern ermöglichen die Schätzung von Abstand und Position der Punkte in 3D.
academy|Der sich wiederholende Stern|Welcher Vorgang erzeugt ein regelmäßiges Netz geometrischer Muster?|Das Muster in jedem Feld zufällig ändern|Ein einzelnes Muster ohne Wiederholung vergrößern|Einfache Formen nach einer Regel wiederholen und ausrichten|In vielen islamischen geometrischen Verzierungen werden Kreise, Quadrate und Polygone wiederholt, ausgerichtet oder verflochten, um komplexe Muster zu bilden.|Stell dir einen achtzackigen Stern vor und suche die einfachen Formen darin.
lab|Das Experiment|Was ermöglicht eine Kontrollgruppe?|Das Ergebnis garantieren|Eine Intervention mit einer Referenz vergleichen|Beobachtungen entfernen|=
gallery-builder|Wasser über ein Tal führen|Welche Hauptfunktion hatte der Pont du Gard im römischen Aquädukt?|Den befestigten Eingang von Nîmes schützen|Eine Wasserleitung über den Gardon führen|Zwei Straßen für Landkonvois verbinden|Die Brücke führte die Wasserleitung über den Gardon. Sie gehörte zu einem etwa 50 km langen Aquädukt, das das antike Nîmes versorgte.|Suche am Modell, was ganz oben über den Pont du Gard verlief.
collective-gallery|Die gemeinsame Galerie|Was sollte vor der Ausstellung eines Werks geprüft werden?|Die Rahmenfarbe|Rechte und Erlaubnis zur Ausstellung|Die Beliebtheit des Kontos|Rechte und Genehmigungen prüfen.
makers-house|Gemeinsam bauen|Verleiht eine lokale Architekturvorschau einen Eigentumstitel?|Immer|Nur mit einem 3D-Bild|Nein, sie bleibt ein Entwurf|Eine lokale Vorschau verleiht keinen Titel.
world-rights|Das Rechteregister|Was solltest du vor der Wiederverwendung eines Werks konsultieren?|Seine Lizenz und geltende Genehmigungen|Die Zahl der Aufrufe|Die Farbe der Datei|=
legal|Die Rechte des Urhebers|Überträgt der Besitz eines NFTs automatisch alle verbundenen Urheberrechte?|Immer|Nein, die Rechte hängen insbesondere von Lizenzen und Verträgen ab|Nur wenn das NFT selten ist|Die Übertragung eines Tokens und die Übertragung von Urheberrechten sind verschieden.
nft-factory|Die Fingerabdruckwerkstatt|Welches Verfahren erlaubt den Vergleich der Integrität zweier digitaler Dateien?|Die Dateiendung ändern|Ihre kryptografischen Fingerabdrücke vergleichen|Ihre Größe verkleinern|Ein kryptografischer Fingerabdruck kann eine Änderung erkennen; er bescheinigt allein weder Qualität noch Urheberschaft.
rwa|Das Zertifikat|Reicht ein digitales Zertifikat aus, um physisches Eigentum nachzuweisen?|Ja, immer|Ja, wenn die Datei groß ist|Nein, die Unterlagen und verbundenen Rechte müssen geprüft werden|=
market|Der Blick des Sammlers|Was sollte vor dem Erwerb eines NFTs geprüft werden?|Kollektion, Vertrag, Preis und Rechte|Nur das Logo|Ein Renditeversprechen|=
auction|Der Hammer|Was solltest du vor einem Gebot lesen?|Nur das Foto|Bedingungen, Gebühren und Regeln der Auktion|Die Guthaben anderer Bieter|=
portfolio|Das persönliche Kabinett|Welche Information unterscheidet einen realen Vermögenswert von einem Spielgegenstand?|Seine Farbe|Seine Größe auf dem Bildschirm|Seine Herkunft und überprüfbare Referenz|=
ads|Die Werbewand|Wie unterscheidet man Werbung von redaktionellen Inhalten?|Gesponserte Inhalte klar kennzeichnen|Den Sponsor verbergen|Eine Empfehlung erfinden|=
tip|Freiwilliges Mäzenatentum|Was muss einer echten Spende vorausgehen?|Eine ausdrückliche Wahl von Empfänger und Betrag|Eine automatische Aktion der Spielfigur|Eine verborgene Überweisung|=
app|Erster Besuch|Wie nutzt du einen realen Dienst aus der Stadt heraus?|Spontan Geld senden|Das Terminal des Orts nutzen|Ein unbekanntes Wallet installieren|=
identity|Die Bescheinigung|Beweist eine Blockchain-Adresse allein die bürgerliche Identität?|Ja, immer|Ja, wenn sie Buchstaben enthält|Nein, ein geeigneter Nachweis ist erforderlich|=
account|Das persönliche Büro|Welche Maßnahme schützt ein Konto?|Zugangsdaten teilen|Vorhandene Schutzmaßnahmen nutzen und Zugriffe begrenzen|Alle Kontrollen deaktivieren|=
wallet|Was Kontrolle verleiht|Was ermöglicht einem selbstverwalteten Wallet, eine Transaktion zu autorisieren?|Die öffentliche Adresse|Der private Schlüssel, der die Signatur erzeugt|Der gewählte Name des Wallets|Die Adresse ist öffentlich. Der private Schlüssel dient zum Signieren und darf nicht geteilt werden.
payments|Der Beleg|Was solltest du vor Bestätigung einer Zahlung prüfen?|Empfänger, Betrag, Währung und Gebühren|Nur die Animation|Den Spielstand|=
sale|Das Preisangebot|Was muss ein kommerzielles Angebot angeben?|Ein garantiertes Gewinnversprechen|Nur das Logo|Dienstleistung, Preis und Bedingungen|=
packs|Der gewählte Dienst|Was solltest du vor Abschluss eines Agentendienstes vergleichen?|Seine Fähigkeiten, Grenzen und Bedingungen|Nur seinen Avatar|Ein Gewinnversprechen|=
status|Das Netzsignal|Soll ein nicht erreichbarer Dienst als betriebsbereit dargestellt werden?|Ja, immer|Ja, wenn die Seite schön ist|Nein, sein Status muss vorsichtig angegeben werden|=
lightning|Das Netzwerk|Was solltest du vor einem Vorgang in einem Netzwerk prüfen?|Netzwerk, Empfänger und Betrag|Nur die Farbe der Benutzeroberfläche|Den Namen der Spielfigur|=
entities|Die Verbindungen|Beweist ein beobachteter Zusammenhang eine Kausalität?|Nein, weitere Nachweise sind erforderlich|Ja, immer|Ja, wenn er aktuell ist|=
agents|Die Delegation|Was sollte vor der Übertragung einer Aufgabe an einen Agenten festgelegt werden?|Unbegrenzter Zugriff auf alle Gelder|Seine Berechtigungen und Grenzen|Keine Regeln|=
lia|Das Orakel und der Nachweis|Was muss ein KI-Agent tun, bevor er unsichere Informationen als Tatsache darstellt?|Eine Quelle erfinden|Sich auf seine Beliebtheit verlassen|Seine Quellen prüfen und Unsicherheit angeben|Eine verlässliche Antwort unterscheidet Tatsachen, Hypothesen und die Grenzen der Nachweise.
simulation|Unterschied zwischen Test und Nachweis|Eine simulierte Strategie schneidet auf historischen Daten gut ab. Was sollte vor einer Schlussfolgerung geschehen?|Sie als Renditegarantie darstellen|Sie in einem anderen Zeitraum bewerten und Gebühren berücksichtigen|Zeiträume mit schlechteren Ergebnissen ausschließen|Ein Test auf neuen Daten mit realistischen Gebühren hilft, Überanpassung zu erkennen. Er garantiert keine künftigen Ergebnisse.
command|Eagles Ankunft auf dem Mond|In welchem Mondmeer landete das Eagle-Modul von Apollo 11 im Jahr 1969?|Meer des Regens|Meer der Ruhe|Meer der Heiterkeit|Die NASA verortet die Apollo-11-Landestelle im Meer der Ruhe, einer großen dunklen Region der Mondoberfläche.|Vergleiche im Kontrollzentrum die Namen der großen Mondflächen: Diese „Meere“ sind keine Ozeane.
analytics|Die Kaufkraft|Wenn der Preis eines repräsentativen Warenkorbs um 10 % steigt und dein Einkommen gleich bleibt, was passiert?|Du kannst weniger von diesem Warenkorb kaufen|Dein Einkommen steigt real|Du kannst dieselbe Menge kaufen|Bei gleichem Nominaleinkommen senkt der teurere Warenkorb die Kaufkraft. Der genaue Effekt hängt von deinen Einkäufen ab.
trading|Das Risiko|Garantiert vergangene Wertentwicklung künftige Gewinne?|Ja|Nein|Nur mit einem Agenten|=
tro|Die Token-Dokumentation|Wo solltest du nach überprüfbaren Token-Merkmalen suchen?|Ein Gerücht|Eine Spielkulisse|Vertrag und offizielle Dokumentation|=
tro-crosschain|Das richtige Netzwerk|Was solltest du vor einem Transfer zwischen Netzwerken prüfen?|Kompatibilität, Adresse und Gebühren|Nur das Symbol|Den Namen des Stadtviertels|=
staking|Die Staking-Bedingungen|Was solltest du vor der Delegation von Vermögenswerten prüfen?|Nur den angezeigten Zinssatz|Risiken, Sperrfrist und Bedingungen|Eine mündliche Garantie|=
liquidity|Die Reserven|Ist die Bereitstellung von Liquidität mit Risiken verbunden?|Nein, nie|Nur im Nachtmodus|Ja, insbesondere der impermanente Verlust je nach Pool|=
hatom|Die Sicherheiten|Welches Risiko solltest du vor einem besicherten Kredit verstehen?|Liquidation bei unzureichender Sicherheit|Den Wechsel der Kulisse|Die Zahl der NPCs|=
burnify|Das Vorgangsregister|Wie lässt sich eine tatsächliche Token-Vernichtung prüfen?|Sich auf eine Animation verlassen|On-Chain-Nachweise und Vorgänge prüfen|Einen Slogan lesen|=
dao|Die Stadt berät|Welches Prinzip verringert Interessenkonflikte bei einer gemeinsamen Entscheidung?|Transparenz und ausdrückliche Abstimmungsregeln|Das Fehlen von Regeln|Geheimhaltung persönlicher Interessen|Transparenz über Interessen und Entscheidungsregeln unterstützt verantwortungsvolle Governance.
civic-hall|Der gemeinsame Platz|Wie lässt sich ein gemeinsamer Raum bewahren?|Gemeinsame Regeln respektieren|Alle Parzellen an sich nehmen|Private Daten veröffentlichen|=`,
 ru:`guide|Карта города|Как попасть в другой модуль?|Выбрать пункт назначения и следовать маршруту|Подписать платёж, чтобы идти|Поделиться закрытым ключом|=
museum|Способы видеть|Какое художественное направление изображает несколько точек зрения в одной композиции?|Кубизм|Пуантилизм|Фовизм|Кубизм разрушает единую перспективу, в частности в работах Брака и Пикассо.
maison|Художник и его эпоха|Какой способ позволяет гравёру создать несколько оттисков одного изображения?|Печатать с матрицы|Подмешивать свежий пигмент в бумагу|Нумеровать каждый рисунок перед раскрашиванием|Эстамп печатают с матрицы, например гравированной пластины или деревянной доски.
tours|Пути Шёлкового пути|Какая карта лучше всего представляет Шёлковые пути?|Один сухопутный путь из Китая в Рим|Сеть сухопутных и морских путей|Морской путь только для шёлка|Эти пути связывали несколько регионов по суше и морю. По ним перемещались товары, навыки и идеи.|У глобуса сравни сухопутные маршруты с маршрутами вдоль берегов.
history|Три письменности на камне|Какие письменности есть на Розеттском камне?|Иероглифы, латинская и финикийская|Клинопись, древнегреческая и демотическая|Иероглифы, демотическая и древнегреческая|На камне декрет представлен тремя письменностями. Древнегреческая версия дала исследователям основу для сравнения с двумя египетскими версиями.|У исследовательского стола представь три версии одного декрета, расположенные одна под другой.
editions|Набор страницы Гутенберга|Чем набирали текст Библии Гутенберга?|Подвижными металлическими литерами|Гравированной деревянной доской на каждую страницу|Трафаретами, вырезанными для каждой печати|Металлические литеры собирали для печати текста и повторно использовали для других страниц. Этот труд — веха книгопечатания в Западной Европе, а не его мировое начало.|У печатного станка представь строки, которые печатник может разобрать перед набором следующей страницы.
venues|Культурная встреча|Что подтвердить перед мероприятием?|Только декор|Дату, место и условия доступа|Пароль организатора|=
daily|Факт и интерпретация|Две газеты приводят одну цифру из одного отчёта. Сколько независимых источников у этой цифры здесь?|Два|Один|Ни одного: отчёт не может быть источником|Обе статьи ссылаются на один первичный источник. Их количество не является независимым подтверждением.
studio|Водоросль без камеры|Как Анна Аткинс получала цианотипии водорослей?|Клала водоросли на светочувствительную бумагу перед воздействием света|Гравировала каждый силуэт на медной пластине|Рисовала контуры на синей бумаге|Аткинс клала водоросли непосредственно на бумагу. Свет достигал фона вокруг образца и выявлял его силуэт: фотоаппарат не требовался.|Представь лист гербария с синим фоном и светлым силуэтом водоросли.
twin|Измерять, а не воображать|Как фотограмметрия восстанавливает рельеф предмета?|Выводит рельеф из одной тени|Измеряет температуру пикселей|Находит одинаковые детали на снимках с разных ракурсов|Соответствия между несколькими изображениями позволяют оценить расстояние и положение точек в 3D.
academy|Повторяющаяся звезда|Какое действие создаёт регулярную сеть геометрических узоров?|Случайно менять узор в каждой ячейке|Увеличить один узор без повторения|Повторять и ориентировать простые формы по правилу|Во многих исламских геометрических орнаментах круги, квадраты и многоугольники повторяют, ориентируют или переплетают, создавая сложные композиции.|Представь восьмиконечную звезду и найди простые формы, которые могут в ней скрываться.
lab|Эксперимент|Что позволяет контрольная группа?|Гарантировать результат|Сравнить вмешательство с эталоном|Удалить наблюдения|=
gallery-builder|Провести воду через долину|Какова была главная роль Пон-дю-Гар в римском акведуке?|Защищать укреплённый вход в Ним|Провести водовод через Гардон|Соединить две дороги для наземных обозов|Мост позволял водоводу пересечь Гардон. Он входил в акведук длиной около 50 км, снабжавший древний Ним.|У макета найди, что проходило по самому верху Пон-дю-Гар.
collective-gallery|Общая галерея|Что проверить перед выставлением произведения?|Цвет рамы|Права и разрешение на выставку|Популярность аккаунта|Проверить права и разрешения.
makers-house|Строить вместе|Даёт ли локальный архитектурный эскиз право собственности?|Всегда|Только с 3D-изображением|Нет, он остаётся черновиком|Локальный предварительный просмотр не даёт правового титула.
world-rights|Реестр прав|К чему обратиться перед повторным использованием произведения?|К его лицензии и применимым разрешениям|К количеству просмотров|К цвету файла|=
legal|Права автора|Передаёт ли владение NFT автоматически все связанные авторские права?|Всегда|Нет, права зависят, в частности, от лицензий и договоров|Только если NFT редкий|Передача токена и передача авторских прав — разные вещи.
nft-factory|Мастерская отпечатков|Какой способ позволяет сравнить целостность двух цифровых файлов?|Изменить их расширение|Сравнить их криптографические отпечатки|Уменьшить их размер|Криптографический отпечаток позволяет выявить изменение; сам по себе он не удостоверяет качество или авторство.
rwa|Сертификат|Достаточно ли цифрового сертификата для доказательства физической собственности?|Да, всегда|Да, если файл большой|Нет, документы и связанные права нужно проверить|=
market|Взгляд коллекционера|Что проверить перед приобретением NFT?|Коллекцию, контракт, цену и права|Только логотип|Обещание доходности|=
auction|Молоток|Что прочитать перед аукционом?|Только фото|Условия, комиссии и правила аукциона|Баланс других участников торгов|=
portfolio|Личный кабинет коллекционера|Какая информация отличает реальный актив от игрового предмета?|Его цвет|Его размер на экране|Его происхождение и проверяемую ссылку|=
ads|Рекламная стена|Как отличить рекламу от редакционных материалов?|Явно обозначить спонсируемый характер|Скрыть спонсора|Придумать рекомендацию|=
tip|Добровольное меценатство|Что должно предшествовать реальному пожертвованию?|Явный выбор получателя и суммы|Автоматическое действие персонажа|Скрытый перевод|=
app|Первый визит|Как получить доступ к реальному сервису из города?|Спонтанно отправить средства|Использовать терминал места|Установить неизвестный кошелёк|=
identity|Подтверждение|Доказывает ли адрес в блокчейне сам по себе гражданскую личность?|Да, всегда|Да, если в нём есть буквы|Нет, необходимо подходящее доказательство|=
account|Личный офис|Какая мера защищает аккаунт?|Делиться учётными данными|Использовать доступные средства защиты и ограничивать доступ|Отключить все проверки|=
wallet|Что даёт контроль|Что позволяет некастодиальному кошельку авторизовать транзакцию?|Публичный адрес|Закрытый ключ, создающий подпись|Выбранное имя кошелька|Адрес является публичным. Закрытый ключ используется для подписи, и им нельзя делиться.
payments|Квитанция|Что проверить перед подтверждением платежа?|Получателя, сумму, валюту и комиссии|Только анимацию|Игровой счёт|=
sale|Коммерческое предложение|Что должно уточнять коммерческое предложение?|Обещание гарантированной прибыли|Только логотип|Услугу, цену и условия|=
packs|Выбранный сервис|Что сравнить перед подпиской на сервис агента?|Его возможности, ограничения и условия|Только его аватар|Обещание прибыли|=
status|Сетевой сигнал|Следует ли недоступный сервис представлять как работающий?|Да, всегда|Да, если сайт красив|Нет, его состояние нужно указывать с осторожностью|=
lightning|Сеть|Что проверить до операции в сети?|Сеть, получателя и сумму|Только цвет интерфейса|Имя персонажа|=
entities|Связи|Доказывает ли наблюдаемая связь причинность?|Нет, нужны дополнительные доказательства|Да, всегда|Да, если она недавняя|=
agents|Делегирование|Что определить перед поручением действия агенту?|Неограниченный доступ ко всем средствам|Его разрешения и ограничения|Никаких правил|=
lia|Оракул и доказательство|Что должен сделать ИИ-агент прежде, чем представлять неопределённую информацию как факт?|Придумать источник|Полагаться на свою популярность|Проверить источники и указать неопределённость|Надёжный ответ различает факты, гипотезы и ограничения доказательств.
simulation|Разница между тестом и доказательством|Симулированная стратегия хорошо работает на исторических данных. Что нужно сделать перед выводом?|Представить её как гарантию доходности|Оценить её на другом периоде и учесть комиссии|Исключить периоды снижения результата|Тест на новых данных с реалистичными комиссиями помогает выявить переобучение. Он не гарантирует будущих результатов.
command|Прибытие Eagle на Луну|В каком лунном «море» модуль Eagle миссии «Аполлон-11» сел в 1969 году?|Море Дождей|Море Спокойствия|Море Ясности|NASA указывает место посадки «Аполлон-11» в Море Спокойствия, обширной тёмной области лунной поверхности.|В центре управления сравни названия больших лунных равнин: эти «моря» не океаны.
analytics|Покупательная способность|Если цена представительной корзины растёт на 10 %, а доход не меняется, что происходит?|Ты можешь купить меньше товаров из этой корзины|Твой доход растёт в реальном выражении|Ты можешь купить столько же|При том же номинальном доходе более дорогая корзина снижает покупательную способность. Точный эффект зависит от покупок.
trading|Риск|Гарантирует ли прошлая доходность будущие прибыли?|Да|Нет|Только с агентом|=
tro|Документация токена|Где искать проверяемые характеристики токена?|В слухе|В игровом декоре|В контракте и официальной документации|=
tro-crosschain|Правильная сеть|Что проверить перед переводом между сетями?|Совместимость, адрес и комиссии|Только символ|Название района|=
staking|Условия стейкинга|Что проверить перед делегированием активов?|Только показанную ставку|Риски, блокировку и условия|Устную гарантию|=
liquidity|Резервы|Сопряжено ли предоставление ликвидности с рисками?|Нет, никогда|Только в ночном режиме|Да, включая непостоянные потери в зависимости от пула|=
hatom|Гарантии|Какой риск нужно понять перед обеспеченным займом?|Ликвидацию при недостаточном обеспечении|Смену декора|Число NPC|=
burnify|Реестр операций|Как проверить фактическое уничтожение токенов?|Полагаться на анимацию|Проверить доказательства и операции в блокчейне|Прочитать лозунг|=
dao|Город обсуждает|Какой принцип уменьшает конфликты интересов при коллективном решении?|Прозрачность и явные правила голосования|Отсутствие правил|Секретность личных интересов|Прозрачность интересов и правил принятия решений способствует ответственному управлению.
civic-hall|Общая площадь|Как сохранять общее пространство?|Соблюдать общие правила|Присваивать все участки|Публиковать частные данные|=`,
 uk:`guide|Карта міста|Як потрапити до іншого модуля?|Обрати пункт призначення й слідувати маршрутом|Підписати платіж, щоб іти|Поділитися приватним ключем|=
museum|Способи бачити|Який мистецький напрям зображує кілька поглядів в одній композиції?|Кубізм|Пуантилізм|Фовізм|Кубізм деконструює єдину перспективу, зокрема у творах Брака й Пікассо.
maison|Митець і його епоха|Який процес дає граверу змогу виготовити кілька відбитків одного зображення?|Друкувати з матриці|Змішувати свіжий пігмент із папером|Нумерувати кожен малюнок перед розфарбовуванням|Естамп друкують з матриці, наприклад гравійованої пластини чи дерев’яної дошки.
tours|Прокласти Шовкові шляхи|Яка карта найкраще представляє Шовкові шляхи?|Єдиний сухопутний шлях з Китаю до Рима|Мережа сухопутних і морських шляхів|Морський шлях лише для шовку|Ці шляхи з’єднували кілька регіонів сушею й морем. Ними переміщалися товари, уміння та ідеї.|Біля глобуса порівняй сухопутні маршрути з маршрутами вздовж узбережжя.
history|Три писемності на камені|Які писемності є на Розетському камені?|Ієрогліфи, латинська й фінікійська|Клинопис, давньогрецька й демотична|Ієрогліфи, демотична й давньогрецька|Камінь представляє декрет трьома писемностями. Давньогрецька версія дала дослідникам основу для порівняння з двома єгипетськими.|Біля дослідницького столу уяви три версії одного декрету, розміщені одна під одною.
editions|Скласти сторінку Гутенберга|Чим складали текст Біблії Гутенберга?|Рухомими металевими літерами|Гравійованою дерев’яною дошкою для кожної сторінки|Трафаретами, вирізаними для кожного друку|Металеві літери збирали для друку тексту й повторно використовували на інших сторінках. Це віха друкарства в Західній Європі, а не його світовий початок.|Біля преса уяви рядки, які друкар може розібрати перед набором наступної сторінки.
venues|Культурна зустріч|Що підтвердити перед подією?|Лише декор|Дату, місце й умови доступу|Пароль організатора|=
daily|Факт та інтерпретація|Дві газети наводять одну цифру з одного звіту. Скільки незалежних джерел має ця цифра тут?|Два|Одне|Жодного: звіт не може бути джерелом|Обидві статті посилаються на одне первинне джерело. Їхня кількість не є незалежним підтвердженням.
studio|Водорість без камери|Як Анна Аткінс отримувала ціанотипії водоростей?|Клала водорості на світлочутливий папір перед впливом світла|Гравіювала кожен силует на мідній пластині|Малювала контури на синьому папері|Аткінс клала водорості безпосередньо на папір. Світло досягало тла навколо зразка й виявляло його силует: фотоапарат не був потрібен.|Уяви аркуш гербарію з синім тлом і світлим силуетом водорості.
twin|Вимірювати, а не уявляти|Як фотограмметрія відтворює рельєф предмета?|Виводить рельєф з однієї тіні|Вимірює температуру пікселів|Знаходить однакові деталі на фото з кількох ракурсів|Відповідності між зображеннями дають змогу оцінити відстань і положення точок у 3D.
academy|Зірка, що повторюється|Яка дія створює регулярну мережу геометричних візерунків?|Випадково змінювати візерунок у кожній клітинці|Збільшити один візерунок без повторення|Повторювати й орієнтувати прості форми за правилом|У багатьох ісламських геометричних орнаментах кола, квадрати й багатокутники повторюють, орієнтують або переплітають для створення складних композицій.|Уяви восьмикутну зірку й шукай прості форми, які може містити її візерунок.
lab|Експеримент|Що дає змогу контрольна група?|Гарантувати результат|Порівняти втручання з еталоном|Видалити спостереження|=
gallery-builder|Провести воду через долину|Яка була головна роль Пон-дю-Гар у римському акведуку?|Захищати укріплений вхід до Німа|Провести водогін через Гардон|З’єднати дві дороги для наземних обозів|Міст давав водогону перетнути Гардон. Він був частиною акведука завдовжки близько 50 км, що постачав воду до стародавнього Німа.|Біля макета знайди, що проходило по самому верху Пон-дю-Гар.
collective-gallery|Спільна галерея|Що перевірити перед виставленням твору?|Колір рами|Права й дозвіл на виставку|Популярність акаунта|Перевірити права й дозволи.
makers-house|Будувати разом|Чи надає локальний архітектурний ескіз титул власності?|Завжди|Лише з 3D-зображенням|Ні, залишається чернеткою|Локальний попередній перегляд не надає титулу.
world-rights|Реєстр прав|Що переглянути перед повторним використанням твору?|Його ліцензію та застосовні дозволи|Кількість переглядів|Колір файлу|=
legal|Права автора|Чи володіння NFT автоматично передає всі пов’язані авторські права?|Завжди|Ні, права залежать, зокрема, від ліцензій і договорів|Лише якщо NFT рідкісний|Передача токена й передача авторських прав — різні речі.
nft-factory|Майстерня відбитків|Який спосіб дає змогу порівняти цілісність двох цифрових файлів?|Змінити їхні розширення|Порівняти їхні криптографічні відбитки|Зменшити їхній розмір|Криптографічний відбиток дає змогу виявити зміну; сам по собі він не засвідчує якість чи авторство.
rwa|Сертифікат|Чи достатньо цифрового сертифіката для доказу фізичної власності?|Так, завжди|Так, якщо файл великий|Ні, документи й пов’язані права потрібно перевірити|=
market|Погляд колекціонера|Що перевірити перед придбанням NFT?|Колекцію, контракт, ціну й права|Лише логотип|Обіцянку дохідності|=
auction|Молоток|Що прочитати перед торгами?|Лише фото|Умови, комісії та правила аукціону|Баланс інших учасників торгів|=
portfolio|Особистий кабінет колекціонера|Яка інформація відрізняє реальний актив від ігрового предмета?|Його колір|Його розмір на екрані|Його походження й перевірюване посилання|=
ads|Рекламна стіна|Як відрізнити рекламу від редакційного матеріалу?|Чітко позначити спонсорований характер|Приховати спонсора|Вигадати рекомендацію|=
tip|Добровільне меценатство|Що має передувати реальній пожертві?|Явний вибір отримувача й суми|Автоматична дія персонажа|Прихований переказ|=
app|Перший візит|Як отримати доступ до реальної послуги з міста?|Спонтанно надіслати кошти|Використати термінал місця|Встановити невідомий гаманець|=
identity|Підтвердження|Чи доводить блокчейн-адреса сама по собі цивільну особу?|Так, завжди|Так, якщо містить літери|Ні, потрібен належний доказ|=
account|Особистий офіс|Який захід захищає обліковий запис?|Ділитися обліковими даними|Використовувати доступні засоби захисту й обмежувати доступ|Вимкнути всі перевірки|=
wallet|Що дає контроль|Що дає некастодіальному гаманцю змогу авторизувати транзакцію?|Публічна адреса|Приватний ключ, що створює підпис|Обране ім’я гаманця|Адреса є публічною. Приватний ключ використовується для підписання, ним не можна ділитися.
payments|Квитанція|Що перевірити перед підтвердженням платежу?|Отримувача, суму, валюту й комісії|Лише анімацію|Ігровий рахунок|=
sale|Комерційна пропозиція|Що має уточнювати комерційна пропозиція?|Обіцянку гарантованого прибутку|Лише логотип|Послугу, ціну й умови|=
packs|Обрана послуга|Що порівняти перед підпискою на послугу агента?|Його можливості, межі й умови|Лише його аватар|Обіцянку прибутку|=
status|Мережевий сигнал|Чи варто недоступну послугу представляти як робочу?|Так, завжди|Так, якщо сайт гарний|Ні, її стан слід зазначати обережно|=
lightning|Мережа|Що перевірити до операції в мережі?|Мережу, отримувача й суму|Лише колір інтерфейсу|Ім’я персонажа|=
entities|Зв’язки|Чи доводить спостережуваний зв’язок причинність?|Ні, потрібні додаткові докази|Так, завжди|Так, якщо він недавній|=
agents|Делегування|Що визначити перед дорученням дії агенту?|Необмежений доступ до всіх коштів|Його дозволи й обмеження|Жодних правил|=
lia|Оракул і доказ|Що має зробити ШІ-агент, перш ніж представляти невизначену інформацію як факт?|Вигадати джерело|Покладатися на свою популярність|Перевірити джерела й зазначити невизначеність|Надійна відповідь розрізняє факти, гіпотези й обмеження доказів.
simulation|Різниця між тестом і доказом|Симульована стратегія добре працює на історичних даних. Що зробити перед висновком?|Представити її як гарантію дохідності|Оцінити її на іншому періоді й урахувати комісії|Виключити періоди зниження результату|Тест на нових даних із реалістичними комісіями допомагає виявити перенавчання. Він не гарантує майбутніх результатів.
command|Прибуття Eagle на Місяць|У якому місячному «морі» модуль Eagle місії «Аполлон-11» сів 1969 року?|Море Дощів|Море Спокою|Море Ясності|NASA визначає місце посадки «Аполлон-11» у Морі Спокою, великій темній області місячної поверхні.|У центрі керування порівняй назви великих місячних рівнин: ці «моря» не океани.
analytics|Купівельна спроможність|Якщо ціна репрезентативного кошика зростає на 10 %, а дохід незмінний, що відбувається?|Ти можеш купити менше товарів із цього кошика|Твій дохід зростає в реальному вираженні|Ти можеш купити ту саму кількість|За того самого номінального доходу дорожчий кошик зменшує купівельну спроможність. Точний ефект залежить від покупок.
trading|Ризик|Чи гарантує минула дохідність майбутні прибутки?|Так|Ні|Лише з агентом|=
tro|Документація токена|Де шукати перевірювані характеристики токена?|У чутці|В ігровому декорі|У контракті й офіційній документації|=
tro-crosschain|Правильна мережа|Що перевірити перед переказом між мережами?|Сумісність, адресу й комісії|Лише символ|Назву району|=
staking|Умови стейкінгу|Що перевірити перед делегуванням активів?|Лише показану ставку|Ризики, блокування й умови|Усну гарантію|=
liquidity|Резерви|Чи має надання ліквідності ризики?|Ні, ніколи|Лише в нічному режимі|Так, зокрема непостійні втрати залежно від пулу|=
hatom|Гарантії|Який ризик потрібно зрозуміти перед забезпеченою позикою?|Ліквідацію за недостатнього забезпечення|Зміну декору|Кількість NPC|=
burnify|Реєстр операцій|Як перевірити фактичне знищення токенів?|Покладатися на анімацію|Переглянути докази й операції в блокчейні|Прочитати гасло|=
dao|Місто обговорює|Який принцип зменшує конфлікти інтересів під час колективного рішення?|Прозорість і явні правила голосування|Відсутність правил|Таємниця щодо особистих інтересів|Прозорість інтересів і правил ухвалення рішень сприяє відповідальному врядуванню.
civic-hall|Спільна площа|Як зберегти спільний простір?|Дотримуватися спільних правил|Привласнювати всі ділянки|Публікувати приватні дані|=`,
 zh:`guide|城市地图|如何前往另一个模块？|选择目的地并沿路线前进|签署付款才能步行|分享私钥|=
museum|观看的方式|哪种艺术运动在同一构图中呈现多个视角？|立体主义|点彩派|野兽派|立体主义解构单一透视，尤其体现在布拉克和毕加索的作品中。
maison|艺术家与时代|哪种工艺能让版画家制作同一图像的多张印本？|利用印版进行印刷|将新鲜颜料混入纸中|绘画前给每张图编号|版画从印版拓印，例如雕刻的金属板或木板。
tours|描绘丝绸之路|哪幅地图最适合表示丝绸之路？|一条从中国通往罗马的陆路|陆路与海路组成的网络|只运输丝绸的海路|这些路线通过陆地和海洋连接多个地区。商品、技艺与思想都沿这些路线流通。|在地球仪前，比较陆路与沿海路线。
history|一块石碑上的三种文字|罗塞塔石碑上有哪些文字？|象形文字、拉丁文和腓尼基文|楔形文字、古希腊文和世俗体|象形文字、世俗体和古希腊文|石碑以三种文字呈现法令。古希腊文版本使研究者能够比较两个埃及文字版本。|在研究桌前，想象同一法令的三个版本上下排列。
editions|排印古腾堡的一页|古腾堡《圣经》的正文用什么排印？|金属活字|每页一块雕刻木版|每次印刷都切割模板|金属活字组合起来印刷文字，之后再用于其他页。这部作品是西欧印刷史上的里程碑，并非世界印刷的起点。|在印刷机前，想象印刷者排印下一页前可以拆开的文字行。
venues|文化活动|活动前应确认什么？|仅装饰|日期、地点与入场条件|主办者的密码|=
daily|事实与解读|两家报纸引用同一报告中的数字。这一数字在此有多少个独立来源？|两个|一个|没有：报告不能作为来源|两篇文章都引用同一原始来源。文章数量并不构成独立确认。
studio|无需相机的藻类|安娜·阿特金斯如何制作藻类蓝晒作品？|把藻类放在感光纸上再曝光|在铜板上雕刻每个轮廓|在蓝色纸上绘制轮廓|阿特金斯直接把藻类放在纸上。光照到标本周围的底色，显现其轮廓，无需照相机。|想象一张蓝色背景、藻类轮廓浅色的植物标本纸。
twin|测量而非想象|摄影测量如何重建物体的立体形态？|从单一阴影推断立体形态|测量像素温度|识别不同角度拍摄照片中的相同细节|多幅图像之间的对应关系可以估计三维点的距离与位置。
academy|重复的星形|哪种操作能够创建规则的几何图案网络？|在每个格子随机改变图案|放大单一图案但不重复|按规则重复并调整简单形状的方向|在许多伊斯兰几何装饰中，圆形、方形和多边形被重复、定向或交织，形成复杂组合。|想象一个八角星，寻找其中可能包含的简单形状。
lab|实验|对照组有什么作用？|保证结果|将干预与参照进行比较|删除观察结果|=
gallery-builder|让水跨越山谷|加尔桥在罗马输水渠中的主要作用是什么？|保护尼姆的坚固城门|让输水管道跨越加尔东河|连接两条供陆路车队通行的道路|加尔桥让输水管道跨越加尔东河，是一条约50公里长、向古代尼姆供水的输水渠的一部分。|在模型前，寻找加尔桥最上方经过的东西。
collective-gallery|共享画廊|展出作品前应核查什么？|画框颜色|权利与展出许可|账户的受欢迎程度|核查权利和许可。
makers-house|共同建造|本地建筑预览是否授予所有权凭证？|总是|仅有3D图像时|否，仍然只是草稿|本地预览不授予任何所有权凭证。
world-rights|权利登记册|重新使用作品前应查阅什么？|作品许可及适用授权|浏览次数|文件颜色|=
legal|创作者的权利|持有NFT是否自动转移所有相关著作权？|总是|否，权利尤其取决于许可与合同|仅在NFT稀有时|代币转移与著作权转移是不同的。
nft-factory|指纹工坊|哪种方法可以比较两个数字文件的完整性？|更改文件扩展名|比较它们的加密指纹|缩小文件大小|加密指纹可以检测变更，本身不能证明质量或作者身份。
rwa|证书|数字证书本身足以证明实体所有权吗？|是，总是|是，如果文件很大|否，必须核查相关文件和权利|=
market|收藏者的眼光|购买NFT前应核查什么？|收藏系列、合约、价格和权利|仅标志|收益承诺|=
auction|拍卖槌|竞拍前应阅读什么？|仅照片|拍卖条件、费用和规则|其他竞拍者的余额|=
portfolio|个人收藏室|哪项信息区分真实资产和游戏物品？|它的颜色|它在屏幕上的大小|它的来源及可验证的参考信息|=
ads|广告墙|如何区分广告与编辑内容？|清楚标明赞助性质|隐藏赞助者|编造推荐|=
tip|自愿赞助|实际捐赠前必须做什么？|明确选择受益者和金额|游戏角色自动行动|隐藏转账|=
app|初次访问|如何从城市访问真实服务？|自行发送资金|使用地点的终端|安装未知钱包|=
identity|身份凭证|区块链地址本身能证明民事身份吗？|是，总是|是，如果包含字母|否，需要适当证明|=
account|个人办公室|什么措施可以保护账户？|分享登录凭证|使用现有保护措施并限制访问|禁用所有控制|=
wallet|控制权的来源|什么使自托管钱包能够授权交易？|公开地址|生成签名的私钥|为钱包选择的名称|地址是公开的。私钥用于签名，不得分享。
payments|收据|确认支付前应核查什么？|收款方、金额、货币和费用|仅动画|游戏得分|=
sale|报价单|商业报价必须说明什么？|保证利润的承诺|仅标志|服务、价格与条件|=
packs|所选服务|订阅智能体服务前应比较什么？|其能力、限制和条件|仅其头像|利润承诺|=
status|网络信号|不可访问的服务应被展示为正在运行吗？|是，总是|是，如果网站美观|否，应谨慎标明其状态|=
lightning|网络|在网络上执行操作之前应核查什么？|网络、收款方和金额|仅界面颜色|角色名称|=
entities|连接关系|观察到的关系能够证明因果关系吗？|否，需要更多证据|是，总是|是，如果是近期的|=
agents|委托|将操作交给智能体前应明确什么？|无限制访问所有资金|其权限和限制|没有规则|=
lia|预言机与证据|AI智能体在将不确定信息作为事实呈现之前应该怎么做？|编造来源|依赖自身受欢迎程度|核查来源并说明不确定性|可靠回答区分事实、假设和证据的局限。
simulation|测试与证明的区别|一项模拟策略在历史数据上表现良好。得出结论前应做什么？|将其呈现为收益保证|在另一时期评估并计入费用|排除结果下降的时期|用新数据和现实费用测试，有助于识别过拟合，但不能保证未来结果。
command|鹰号抵达月球|1969年阿波罗11号鹰号登月舱在哪个“月海”着陆？|雨海|静海|澄海|NASA将阿波罗11号着陆点定位于静海，这是一片广阔的月球表面暗区。|在控制中心，比较月球广阔平原的名称：这些“海”并非海洋。
analytics|购买力|如果有代表性的一篮子商品价格上涨10%，而收入不变，会发生什么？|可以买到更少的这类商品|实际收入增加|可以买到相同数量|名义收入不变时，更贵的商品篮子降低购买力。确切影响取决于你购买的商品。
trading|风险|过去的表现可以保证未来收益吗？|是|否|仅在使用智能体时|=
tro|代币文档|在哪里查找可验证的代币特征？|传闻|游戏装饰|合约和官方文档|=
tro-crosschain|正确的网络|跨网络转移前应核查什么？|兼容性、地址和费用|仅符号|街区名称|=
staking|质押条件|委托资产前应核查什么？|仅显示的利率|风险、锁定和条件|口头保证|=
liquidity|储备|提供流动性是否有风险？|不，从来没有|仅夜间模式|是，包括取决于资金池的无常损失|=
hatom|担保|在担保借贷前应了解什么风险？|担保不足时被清算|场景变化|NPC数量|=
burnify|操作登记册|如何核实代币实际销毁？|相信动画|查询链上证据和操作|阅读标语|=
dao|城市审议|什么原则能减少集体决策中的利益冲突？|透明度和明确的投票规则|没有规则|隐瞒个人利益|利益与决策规则的透明有利于负责任的治理。
civic-hall|公共广场|如何保护共享空间？|尊重共同规则|占有所有地块|发布私人数据|=`,
 ar:`guide|خريطة المدينة|كيف تصل إلى وحدة أخرى؟|اختر وجهة واتبع المسار|وقّع دفعة مالية لكي تمشي|شارك مفتاحك الخاص|=
museum|طرق النظر|أي حركة فنية تمثل عدة وجهات نظر في تكوين واحد؟|التكعيبية|التنقيطية|الوحشية|تفكك التكعيبية المنظور الواحد، ولا سيما في أعمال براك وبيكاسو.
maison|الفنان وعصره|أي طريقة تتيح لحفّار إنتاج عدة طبعات للصورة نفسها؟|الطباعة من قالب|خلط صبغة طازجة في الورق|ترقيم كل رسم قبل تلوينه|تُستخرج الطبعة من قالب، مثل لوح محفور أو قالب خشبي.
tours|رسم طرق الحرير|أي خريطة تمثل طرق الحرير على أفضل وجه؟|طريق بري واحد من الصين إلى روما|شبكة من الطرق البرية والبحرية|طريق بحري مخصص للحرير وحده|ربطت هذه الطرق مناطق عدة برًّا وبحرًا. وانتقلت عبرها السلع والمهارات والأفكار.|عند المجسم الكروي، قارن الطرق البرية وتلك الممتدة بمحاذاة السواحل.
history|ثلاث كتابات على حجر واحد|أي كتابات تظهر على حجر رشيد؟|الهيروغليفية واللاتينية والفينيقية|المسمارية واليونانية القديمة والديموطيقية|الهيروغليفية والديموطيقية واليونانية القديمة|يعرض الحجر نصّ المرسوم بثلاث كتابات. أتاحت النسخة اليونانية القديمة للباحثين نقطة مقارنة مع النسختين المصريتين.|عند مكتب البحث، تخيّل ثلاث نسخ من المرسوم نفسه مرتبة إحداها تحت الأخرى.
editions|تنضيد صفحة لغوتنبرغ|بماذا نُضّد نص الكتاب المقدس لغوتنبرغ؟|حروف معدنية متحركة|لوح خشبي محفور لكل صفحة|قوالب مفرغة تُقص لكل طبعة|جُمعت الحروف المعدنية لطباعة النص ثم أعيد استخدامها لصفحات أخرى. هذا العمل محطة بارزة في الطباعة بأوروبا الغربية، وليس بدايتها عالميًا.|عند المطبعة، تخيّل الأسطر التي يمكن للطابع تفكيكها قبل تنضيد الصفحة التالية.
venues|موعد ثقافي|ماذا ينبغي تأكيده قبل فعالية؟|الديكور وحده|التاريخ والمكان وشروط الدخول|كلمة مرور المنظّم|=
daily|الحقيقة والتفسير|تستشهد صحيفتان بالتقرير نفسه لرقم معين. كم مصدرًا مستقلاً لهذا الرقم هنا؟|اثنان|واحد|لا شيء: لا يمكن أن يكون التقرير مصدرًا|تحيل المقالتان إلى المصدر الأولي نفسه. ولا يشكل عددهما تأكيدًا مستقلاً.
studio|الطحالب بلا كاميرا|كيف حصلت آنا أتكينز على صور السيانوتايب للطحالب؟|بوضع الطحالب على ورق حساس قبل تعريضه للضوء|بحفر كل ظل على لوح نحاسي|برسم الخطوط الخارجية على ورق أزرق|وضعت أتكينز الطحالب مباشرة على الورق. بلغ الضوء الخلفية حول العينة فأظهر ظلها: لم تكن هناك حاجة إلى كاميرا.|تخيّل ورقة معشبة خلفيتها زرقاء وظل الطحلب فيها فاتح.
twin|القياس بدل التخيل|كيف تعيد تقنية القياس التصويري بناء شكل جسم مجسّم؟|تستنتج الشكل من ظل واحد|تقيس حرارة وحدات البكسل|تتعرف على التفاصيل نفسها في صور ملتقطة من زوايا مختلفة|تتيح المطابقات بين عدة صور تقدير المسافة ومواضع النقاط في ثلاثة أبعاد.
academy|النجمة المتكررة|أي عملية تتيح إنشاء شبكة منتظمة من الزخارف الهندسية؟|تغيير الزخرفة عشوائيًا في كل خلية|تكبير زخرفة واحدة دون تكرارها|تكرار أشكال بسيطة وتوجيهها وفق قاعدة|في كثير من الزخارف الهندسية الإسلامية تُكرَّر الدوائر والمربعات والمضلعات أو توجَّه أو تتشابك لتشكيل تركيبات معقدة.|تخيّل نجمة ذات ثمانية رؤوس وابحث عن الأشكال البسيطة التي قد تخفيها.
lab|التجربة|ماذا تتيح مجموعة الضبط؟|ضمان النتيجة|مقارنة تدخل بمرجع|حذف الملاحظات|=
gallery-builder|عبور الماء للوادي|ما الدور الرئيسي لجسر بون دو غار في القناة الرومانية؟|حماية المدخل المحصّن لمدينة نيم|إمرار قناة ماء عبر نهر غاردون|ربط طريقين لقوافل برية|أتيح لقناة الماء عبور نهر غاردون بفضل الجسر. وكان جزءًا من قناة مائية طولها نحو 50 كم تزود مدينة نيم القديمة.|أمام النموذج، ابحث عما كان يمر في أعلى جسر بون دو غار.
collective-gallery|المعرض المشترك|ماذا يجب التحقق منه قبل عرض عمل فني؟|لون الإطار|الحقوق والإذن بالعرض|شعبية الحساب|التحقق من الحقوق والأذونات.
makers-house|البناء معًا|هل تمنح معاينة معمارية محلية سند ملكية؟|دائمًا|فقط مع صورة ثلاثية الأبعاد|لا، تظل مسودة|المعاينة المحلية لا تمنح أي سند ملكية.
world-rights|سجل الحقوق|ما الذي ينبغي مراجعته قبل إعادة استخدام عمل؟|ترخيصه والأذونات المعمول بها|عدد المشاهدات|لون الملف|=
legal|حقوق المبدع|هل ينقل امتلاك NFT تلقائيًا جميع حقوق المؤلف المرتبطة به؟|دائمًا|لا، تعتمد الحقوق خصوصًا على التراخيص والعقود|فقط عندما يكون NFT نادرًا|نقل الرمز الرقمي ونقل حقوق المؤلف عمليتان مختلفتان.
nft-factory|ورشة البصمات|أي طريقة تتيح مقارنة سلامة ملفين رقميين؟|تغيير امتدادهما|مقارنة بصمتيهما التشفيريتين|تصغير حجمهما|تتيح البصمة التشفيرية اكتشاف التعديل، لكنها لا تشهد وحدها على الجودة أو هوية المؤلف.
rwa|الشهادة|هل تكفي شهادة رقمية لإثبات الملكية المادية؟|نعم، دائمًا|نعم، إذا كان الملف كبيرًا|لا، يجب التحقق من الوثائق والحقوق المرتبطة بها|=
market|نظرة المقتني|ماذا تتحقق منه قبل اقتناء NFT؟|المجموعة والعقد والسعر والحقوق|الشعار وحده|وعد بالعائد|=
auction|المطرقة|ماذا تقرأ قبل المزايدة؟|الصورة وحدها|شروط المزاد ورسومه وقواعده|رصيد المزايدين الآخرين|=
portfolio|الخزانة الشخصية|أي معلومة تميّز أصلًا حقيقيًا عن غرض في اللعبة؟|لونه|حجمه على الشاشة|مصدره ومرجعه القابل للتحقق|=
ads|جدار الإعلانات|كيف تميّز الإعلان عن المحتوى التحريري؟|بيان طابعه الإعلاني المموّل بوضوح|إخفاء الجهة الراعية|اختلاق توصية|=
tip|الرعاية الطوعية|ما الذي يجب أن يسبق تبرعًا حقيقيًا؟|اختيار صريح للمستفيد والمبلغ|حركة تلقائية للشخصية|تحويل خفي|=
app|الزيارة الأولى|كيف تصل إلى خدمة حقيقية من المدينة؟|إرسال الأموال من تلقاء نفسك|استخدام محطة المكان|تثبيت محفظة مجهولة|=
identity|الإثبات|هل يثبت عنوان بلوكتشين وحده الهوية المدنية؟|نعم، دائمًا|نعم، إذا احتوى على حروف|لا، يلزم دليل ملائم|=
account|المكتب الشخصي|أي إجراء يحمي الحساب؟|مشاركة بيانات الدخول|استخدام وسائل الحماية المتاحة وتقييد الوصول|تعطيل كل الضوابط|=
wallet|ما يمنح التحكم|ما الذي يتيح لمحفظة ذاتية الحفظ التصريح بمعاملة؟|العنوان العام|المفتاح الخاص الذي ينتج التوقيع|الاسم المختار للمحفظة|العنوان عام. يُستخدم المفتاح الخاص للتوقيع ولا يجوز مشاركته.
payments|الإيصال|ماذا تتحقق منه قبل تأكيد دفع؟|المستلم والمبلغ والعملة والرسوم|الحركة المرئية وحدها|نتيجة اللعبة|=
sale|عرض السعر|ماذا يجب أن يحدد العرض التجاري؟|وعد بربح مضمون|الشعار وحده|الخدمة والسعر والشروط|=
packs|الخدمة المختارة|ماذا تقارن قبل الاشتراك في خدمة وكيل؟|قدراته وحدوده وشروطه|صورته الرمزية وحدها|وعد بالربح|=
status|إشارة الشبكة|هل ينبغي تقديم خدمة يتعذر الوصول إليها على أنها تعمل؟|نعم، دائمًا|نعم، إذا كان الموقع جميلًا|لا، يجب بيان حالتها بحذر|=
lightning|الشبكة|ماذا تتحقق منه قبل عملية على شبكة؟|الشبكة والمستلم والمبلغ|لون الواجهة وحده|اسم الشخصية|=
entities|الروابط|هل تثبت علاقة ملحوظة وجود علاقة سببية؟|لا، يلزم المزيد من الأدلة|نعم، دائمًا|نعم، إذا كانت حديثة|=
agents|التفويض|ماذا ينبغي تحديده قبل إسناد إجراء إلى وكيل؟|وصول غير محدود إلى جميع الأموال|صلاحياته وحدوده|لا قواعد|=
lia|الأوراكل والدليل|ماذا يجب أن يفعل وكيل ذكاء اصطناعي قبل تقديم معلومة غير مؤكدة بوصفها حقيقة؟|اختلاق مصدر|الاعتماد على شعبيته|التحقق من مصادره وبيان عدم يقينه|تميّز الإجابة الموثوقة بين الحقائق والفرضيات وحدود الأدلة.
simulation|الفرق بين الاختبار والدليل|تؤدي استراتيجية محاكاة أداءً جيدًا على بيانات تاريخية. ماذا تفعل قبل استخلاص نتيجة؟|عرضها بوصفها ضمانًا للعائد|تقييمها على فترة أخرى مع احتساب الرسوم|استبعاد الفترات التي تنخفض فيها النتيجة|يساعد الاختبار ببيانات جديدة ورسوم واقعية على كشف فرط التكيّف. ولا يضمن النتائج المستقبلية.
command|وصول إيغل إلى القمر|في أي «بحر» قمري هبطت مركبة إيغل التابعة لأبولو 11 عام 1969؟|بحر الأمطار|بحر السكون|بحر الصفاء|تحدد ناسا موقع هبوط أبولو 11 في بحر السكون، وهو منطقة داكنة واسعة من سطح القمر.|في مركز التحكم، قارن أسماء السهول القمرية الكبرى: هذه «البحار» ليست محيطات.
analytics|القوة الشرائية|إذا ارتفع سعر سلة تمثيلية بنسبة 10٪ وبقي دخلك ثابتًا، فماذا يحدث؟|تستطيع شراء كمية أقل من هذه السلة|يزداد دخلك بالقيمة الحقيقية|تستطيع شراء الكمية نفسها|مع ثبات الدخل الاسمي، تخفض السلة الأعلى سعرًا القوة الشرائية. ويتوقف الأثر الدقيق على ما تشتريه.
trading|المخاطر|هل يضمن الأداء السابق المكاسب المستقبلية؟|نعم|لا|فقط مع وكيل|=
tro|وثائق الرمز الرقمي|أين تبحث عن خصائص رمز رقمي قابلة للتحقق؟|شائعة|ديكور اللعبة|العقد والوثائق الرسمية|=
tro-crosschain|الشبكة الصحيحة|ماذا تتحقق منه قبل التحويل بين شبكات؟|التوافق والعنوان والرسوم|الرمز وحده|اسم الحي|=
staking|شروط التحصيص (Staking)|ماذا تتحقق منه قبل تفويض الأصول؟|المعدل المعروض وحده|المخاطر وفترة القفل والشروط|ضمان شفهي|=
liquidity|الاحتياطيات|هل ينطوي توفير السيولة على مخاطر؟|لا، أبدًا|في الوضع الليلي فقط|نعم، ولا سيما الخسارة غير الدائمة بحسب المجمع|=
hatom|الضمانات|أي خطر يجب فهمه قبل قرض مضمون؟|التصفية عند عدم كفاية الضمان|تغيير الديكور|عدد الشخصيات غير القابلة للعب|=
burnify|سجل العمليات|كيف تتحقق من إتلاف فعلي للرموز الرقمية؟|الاعتماد على حركة مرئية|مراجعة الأدلة والعمليات على السلسلة|قراءة شعار|=
dao|المدينة تتداول|أي مبدأ يقلل تضارب المصالح عند اتخاذ قرار جماعي؟|الشفافية وقواعد التصويت الصريحة|غياب القواعد|سرية المصالح الشخصية|تدعم شفافية المصالح وقواعد اتخاذ القرار الحوكمة المسؤولة.
civic-hall|الساحة المشتركة|كيف تحافظ على مساحة مشتركة؟|احترام القواعد المشتركة|الاستيلاء على كل قطع الأراضي|نشر البيانات الخاصة|=`
});
const sourceFingerprints=Object.freeze({
 "guide": "276:39b5b983",
 "museum": "299:066f251b",
 "maison": "383:6ca395a5",
 "tours": "626:adc3a36b",
 "history": "723:4dbe290d",
 "editions": "738:a7dbc99b",
 "venues": "249:cd4217c2",
 "daily": "381:66665c8b",
 "studio": "754:b70bfaab",
 "twin": "427:78c0c667",
 "academy": "728:6c5c58f1",
 "lab": "251:c682845e",
 "gallery-builder": "661:6f5bdef0",
 "collective-gallery": "255:5e3b8561",
 "makers-house": "261:2d549dbe",
 "world-rights": "269:e99e477a",
 "legal": "354:5236b9c4",
 "nft-factory": "381:ab261214",
 "rwa": "309:405fd7a6",
 "market": "258:7d3253b1",
 "auction": "255:8ea6b71a",
 "portfolio": "268:492f2f3c",
 "ads": "294:3432f8ab",
 "tip": "289:988467b4",
 "app": "256:e90e3186",
 "identity": "282:03e16b8b",
 "account": "297:e1a0758f",
 "wallet": "348:16915ae2",
 "payments": "241:d8dd4414",
 "sale": "249:3a6934f5",
 "packs": "260:436722b1",
 "status": "285:fffcc8e1",
 "lightning": "251:d9ac4b97",
 "entities": "260:5280ecf0",
 "agents": "249:84d8b4e9",
 "lia": "345:25192550",
 "simulation": "509:90dbe96c",
 "command": "644:9d39dec1",
 "analytics": "416:fb8ffc10",
 "trading": "174:3b3befdb",
 "tro": "256:c67e9424",
 "tro-crosschain": "238:1a68f6c7",
 "staking": "258:43df8c9d",
 "liquidity": "273:c1741b8c",
 "hatom": "270:b951be57",
 "burnify": "282:83198dc8",
 "dao": "365:8e3ba8e0",
 "civic-hall": "248:654d2d19"
});
// A source-revision fingerprint guards stale translations; it is not a
// cryptographic or financial evidence claim. Exact source SHA is in manifest.
function quizFingerprint(q){if(!q)return '';const s=JSON.stringify(q);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return s.length+':'+(h>>>0).toString(16).padStart(8,'0');}
const rows=Object.freeze(Object.fromEntries(Object.entries(raw).map(([lang,text])=>[lang,Object.freeze(Object.fromEntries(text.split('\n').map(line=>{const [id,title,question,a,b,c,explanation,clue]=line.split('|');return [id,Object.freeze({title,question,answers:Object.freeze([a,b,c]),explanation,clue})]})))])));
const themes=Object.freeze({Civilisations:['Civilisations','Civilizations','Civilizaciones','Zivilisationen','Цивилизации','Цивілізації','文明','الحضارات'],Techniques:['Techniques','Techniques','Técnicas','Techniken','Техники','Техніки','技艺','التقنيات'],Arts:['Arts','Arts','Artes','Kunst','Искусство','Мистецтво','艺术','الفنون']});
export const quizSpeechLocale=lang=>({fr:'fr-FR',en:'en-US',es:'es-ES',de:'de-DE',ru:'ru-RU',uk:'uk-UA',zh:'zh-CN',ar:'ar'})[QUIZ_LANGUAGES.includes(lang)?lang:'fr'];
function explanationFor(row,source,lang){if(row.explanation!=='=')return row.explanation;if(source.explanation!==source.answers[source.correct]+'.')return null;const correct=row.answers[source.correct];return correct+(lang==='zh'?'。':'.');}
export function localizeQuizFromSource(id,source,lang){
 if(!source)return {quiz:null,language:'fr',localized:false,reason:'unknown-quiz'};
 const fallback=reason=>({quiz:source,language:'fr',localized:false,reason});
 if(lang==='fr'||!QUIZ_LANGUAGES.includes(lang))return fallback(lang==='fr'?'canonical-french':'unsupported-language');
 if(!Object.hasOwn(sourceFingerprints,id)||quizFingerprint(source)!==sourceFingerprints[id])return fallback('source-revision-mismatch');
 const row=Object.hasOwn(rows[lang],id)?rows[lang][id]:null;
 if(!row||!row.title||!row.question||row.answers.length!==source.answers.length||!row.answers.every(Boolean)||!row.explanation||Boolean(row.clue)!==Boolean(source.clue))return fallback('incomplete-translation');
 const explanation=explanationFor(row,source,lang);if(!explanation)return fallback('stale-explanation');
 const quiz={...source,title:row.title,question:row.question,answers:[...row.answers],explanation};
 if(source.clue)quiz.clue=row.clue;if(source.theme&&Object.hasOwn(themes,source.theme))quiz.theme=themes[source.theme][QUIZ_LANGUAGES.indexOf(lang)];
 // correct, source label/href and any other canonical properties are untouched.
 return {quiz,language:lang,localized:true,reason:'translated'};
}
export function localizedQuiz(id,lang){return localizeQuizFromSource(id,Object.hasOwn(quests,id)?quests[id]:null,lang);}
export function quizLocaleCoverage(){const ids=Object.keys(sourceFingerprints);return {quizzes:ids.length,locales:QUIZ_LANGUAGES.length,choicesPerQuiz:3,clues:ids.filter(id=>quests[id]?.clue).length,complete:ids.every(id=>QUIZ_LANGUAGES.slice(1).every(l=>localizedQuiz(id,l).localized)),sourceMatch:ids.every(id=>quizFingerprint(quests[id])===sourceFingerprints[id])&&Object.keys(quests).length===ids.length,voicePlayback:false};}
// Diagnostics are for tests only; no runtime generation, external translation or scoring.
export function quizLocaleDiagnostics(){const ids=Object.keys(sourceFingerprints);return Object.fromEntries(QUIZ_LANGUAGES.slice(1).map(l=>[l,{rows:Object.keys(rows[l]).length,missing:ids.filter(id=>!localizedQuiz(id,l).localized),extra:Object.keys(rows[l]).filter(id=>!ids.includes(id))}]));}
