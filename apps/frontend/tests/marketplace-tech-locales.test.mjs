import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import * as nodeModule from 'node:module'
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
const encode=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const entry=new URL('../src/experience/marketTechnicalCopy.ts',import.meta.url)
const strip=nodeModule.stripTypeScriptTypes
const catalogue=strip?await import(encode(strip(readFileSync(entry,'utf8').replace("'../i18n/types'",JSON.stringify(encode(strip(read('../src/i18n/types.ts')))))))):
 await import(encode((await import('esbuild')).buildSync({entryPoints:[fileURLToPath(entry)],bundle:true,format:'esm',platform:'node',write:false,logLevel:'silent'}).outputFiles[0].contents))
const {marketTechnicalCopy:copy,marketTechnicalKeys:keys}=catalogue
const langs=['fr','en','es','de','ru','uk','zh','ar']
const art=read('../src/components/market/ArtpriceOfficialPanel.tsx'),lia=read('../src/components/market/LiaAndEscrowNfts.tsx'),rwa=read('../src/components/market/RwaPhysicalPanel.tsx')
test('all 32 technical marketplace labels are bound to an eight-language catalogue',()=>{
 assert.equal(keys.length,32)
 for(const source of [art,lia,rwa]){assert.match(source,/const \{lang\}=useI18n\(\)/);assert.match(source,/marketTechnicalCopy\(lang,key\)/)}
 for(const key of keys){const source=key.startsWith('artprice')?art:key.startsWith('lia')?lia:rwa;assert.ok(source.includes(`c('${key}')`),key);const values=langs.map(lang=>copy(lang,key));assert(values.every(v=>typeof v==='string'&&v.trim()));assert(new Set(values).size>=6,key);assert(values.slice(1).every(v=>v!==values[0]),key);}
 assert.equal(copy('en','liaPreview'),'Preview unavailable');assert.equal(copy('fr','liaPreview'),'Aperçu indisponible');assert.equal(copy('zh','liaPreview'),'预览不可用');assert.equal(copy('ar','liaPreview'),'المعاينة غير متاحة')
})
test('source and sale limitations remain explicit in each language',()=>{
 const patterns=[[/API publique MultiversX.*pas une preuve directe.*pas nécessairement en vente.*getListing/,/100 premiers.*24 résultats/,/licence officielle en attente.*Aucune cote/,/non une cote en temps réel/],
 [/public MultiversX API.*not direct blockchain proof.*not necessarily for sale.*getListing/,/first 100.*24 eligible/,/official licence pending.*No valuations/,/not a real-time valuation/],
 [/API pública de MultiversX.*no una prueba directa.*no está necesariamente.*getListing/,/primeros 100.*24 resultados/,/licencia oficial pendiente.*No se publican/,/no una cotización en tiempo real/],
 [/öffentlichen MultiversX-API.*kein direkter Blockchain-Nachweis.*nicht zwangsläufig.*getListing/,/ersten 100.*24 geeignete/,/offizielle Lizenz steht aus.*Keine Bewertungen/,/keine Echtzeitbewertung/],
 [/публичного API MultiversX.*не прямое доказательство.*не обязательно.*getListing/,/первыми 100.*24 подходящих/,/ожидается официальная лицензия.*не публикуются/,/не оценка в реальном времени/],
 [/публічного API MultiversX.*не прямий доказ.*не обов’язково.*getListing/,/першими 100.*24 відповідних/,/очікується офіційна ліцензія.*не публікуються/,/не оцінка в реальному часі/],
 [/MultiversX 公共 API.*并非直接链上证明.*不一定出售.*getListing/,/前 100.*24 项/,/尚待官方许可.*未发布/,/并非实时估值/],
 [/واجهة MultiversX العامة.*ليست إثباتًا مباشرًا.*أنه معروض للبيع.*getListing/,/أول 100.*24 نتيجة/,/الترخيص الرسمي قيد الانتظار.*لا تُنشر/,/ليس تقييمًا لحظيًا/]]
 for(let i=0;i<langs.length;i++)for(const [j,key] of ['liaIntro','liaSample','artpricePending','artpriceHistorical'].entries())assert.match(copy(langs[i],key),patterns[i][j],langs[i]+' '+key)
 assert.match(lia,/nfts\?size=100/);assert.match(lia,/items\.slice\(0,24\)/);assert.doesNotMatch(lia,/items\.length===100/);assert.match(art,/licensed === false && body\.records_available === false/)
 assert.doesNotMatch(art+lia,/sendTransaction|signTransaction|mintNft|method:\s*['"]POST/)
})

test('physical art panel documents evidence per work; never promises custody, escrow or delivery',()=>{
 const unavailable=[/Documentation uniquement.*Garde physique, séquestre et logistique non disponibles.*aucune livraison ni vente/,/Documentation only.*Physical custody, escrow and logistics unavailable.*no delivery or sale/,/Solo documentación.*Custodia física, depósito en garantía y logística no disponibles.*no hay entrega ni venta/,/Nur Dokumentation.*Physische Verwahrung, Treuhand und Logistik nicht verfügbar.*weder Lieferung noch Verkauf/,/Только документация.*Физическое хранение, эскроу и логистика недоступны.*доставка и продажа.*не активированы/,/Лише документація.*Фізичне зберігання, ескроу та логістика недоступні.*доставку й продаж.*не активовано/,/仅用于记录.*实物保管、托管和物流不可用.*未启用交付或销售/,/للتوثيق فقط.*الحفظ المادي والضمان والخدمات اللوجستية غير متاحة.*لا تسليم أو بيع/];
 const noOwnership=[/ne vérifie pas lui-même la provenance ou la propriété/,/does not itself verify provenance or ownership/,/no verifica por sí mismo la procedencia ni la propiedad/,/prüft Provenienz oder Eigentum nicht selbst/,/сам не подтверждает происхождение или право собственности/,/сам не підтверджує походження чи право власності/,/本身不核实来源或所有权/,/لا تتحقق هذه اللوحة بنفسها من المصدر أو الملكية/];
 for(let i=0;i<langs.length;i++){assert.match(copy(langs[i],'rwaUnavailable'),unavailable[i],langs[i]);assert.match(copy(langs[i],'rwaBody'),noOwnership[i],langs[i]);assert.match(copy(langs[i],'rwaEvidence'),/IPFS.*NFT/);assert.match(copy(langs[i],'rwaNfc'),/NFC/)}
 assert.match(rwa,/to="\/studio"/);assert.match(rwa,/to="\/agents"/);assert.doesNotMatch(rwa,/market\.rwa\.li3|rwa_escrow|fetch\(|signTransaction|sendTransaction|POST/)
})
