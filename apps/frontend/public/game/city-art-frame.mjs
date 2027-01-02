import {activeArtRow,selectArtRows,trustedArtImage,artWallFrames,ART_AGE_MS} from './city-art-wall.mjs';
import {insideBlocked} from './city-life.mjs';
// Actual draw-bound, single-frame reading; no quote, purchase, ownership or
// navigation inference. A frame's physical slot and observed row must agree.
export const ART_FRAME_VIEW_METRES=2.4;
// The existing 30-second request-start throttle is unchanged. The button
// becomes available as soon as that throttle has elapsed after completion,
// not another 30s after a slow read; no quote timestamp is ever extended.
export const ART_REFRESH_COOLDOWN_MS=30000;
export function artRefreshAvailability(loading,lastRead,now=Date.now()){
 const remaining=Number.isFinite(lastRead)&&Number.isFinite(now)?Math.max(0,ART_REFRESH_COOLDOWN_MS-(now-lastRead)):ART_REFRESH_COOLDOWN_MS;
 return {disabled:!!loading||remaining>0,remaining,seconds:Math.ceil(remaining/1000)};
}

const IDENTIFIER=/^[A-Z0-9]{3,20}-[a-f0-9]{6}-[a-f0-9]+$/i;
const finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const sameFrame=(a,b)=>a&&b&&['slot','x','y','z','w','h'].every(k=>a[k]===b[k]);
const frameKind=(room)=>room?.id==='market'?'verified':'archive';
function validRow(row,kind,now){
 if(!row||!IDENTIFIER.test(row.identifier)||typeof row.title!=='string')return false;
 if(kind==='verified')return activeArtRow(row,now)&&selectArtRows([row],now,1).length===1;
 return kind==='archive'&&row.source==='https://explorer.multiversx.com/nfts/'+row.identifier;
}
// Intersect a finite segment with a conservative fixture footprint. Test
// even low obstacles rather than offer a frame through a counter.
function hitBox(a,b,o){
 if(!finitePoint(o)||![o.w,o.d].every(Number.isFinite)||o.w<=0||o.d<=0)return false;
 let lo=0,hi=1;
 for(const [p,q,min,max] of [[a.x,b.x,o.x-o.w/2,o.x+o.w/2],[a.z,b.z,o.z-o.d/2,o.z+o.d/2]]){
  const d=q-p;if(Math.abs(d)<1e-10){if(p<min||p>max)return false;continue}
  const t=(min-p)/d,u=(max-p)/d;lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));if(hi<lo)return false;
 }
 return hi>=0&&lo<.995;
}
function obstructed(room,player,hit,rect){
 for(const o of [...(room.objects||[]),...(room.fixtures||[])]){
  // Its own rear mount extends a few centimetres beyond the screen plane.
  // Never ignore a different mount or furniture.
  if(o.kind==='market-art-mount'&&Math.abs(o.x-rect.x)<.001&&Math.abs(o.z-rect.z+.125)<.001)continue;
  if(hitBox(player,hit,o))return true;
 }
 const s=room.wallScreen;
 if(s?.mount&&Array.isArray(s.tangent)&&Number.isFinite(s.width)){
  const w=Math.abs(s.tangent[0])*s.width+.25,d=Math.abs(s.tangent[1])*s.width+.25;
  if(hitBox(player,hit,{...s.mount,w,d}))return true;
 }else if(room.terminal&&finitePoint(room.terminal)&&hitBox(player,hit,{x:room.terminal.x,z:room.terminal.z-1.6,w:5.4,d:.25}))return true;
 return false;
}
export function selectRenderedArtFrame({room,player,yaw,rows,rendered,now=Date.now()}){
 if(!room||!finitePoint(player)||!Number.isFinite(yaw)||!Number.isFinite(now)||!Array.isArray(rows)||rendered?.room!==room||!Number.isFinite(rendered.at)||rendered.at>now||now-rendered.at>1500||!Array.isArray(rendered.frames))return null;
 if(!Array.isArray(room.objects)||insideBlocked(room,player.x,player.z,.65))return null;
 const kind=frameKind(room),rects=artWallFrames(room),dx=-Math.sin(yaw),dz=-Math.cos(yaw);
 if(dz>=-.15)return null;
 const hits=[];
 for(const item of rendered.frames){
  const r=item?.rect,slot=r?.slot;if(!Number.isInteger(slot)||slot<0||!sameFrame(r,rects[slot])||item.kind!==kind||rows[slot]!==item.row||!validRow(item.row,kind,now))continue;
  const t=(r.z-player.z)/dz;if(t<.25||t>ART_FRAME_VIEW_METRES||1.72<r.y||1.72>r.y+r.h)continue;
  const x=player.x+dx*t;if(Math.abs(x-r.x)>r.w/2-.06)continue;
  const hit={x,z:r.z};if(obstructed(room,player,hit,r))continue;
  hits.push({...item,distance:t});
 }
 // Ambiguous hit: fail closed rather than choose overlapping surfaces.
 return hits.length===1?hits[0]:null;
}
export function readableFrame(selection,now=Date.now()){
 if(!selection||!['verified','archive'].includes(selection.kind))return null;
 const {row,kind}=selection;if(!row||!IDENTIFIER.test(row.identifier)||typeof row.title!=='string')return null;
 if(kind==='verified'){
  // Keep the observed identifier/artist, but never display an expired quote
  // as current. This read-only preview contains no price/purchase control.
  if(!Number.isFinite(row.checkedAt)||selectArtRows([row],row.checkedAt,1).length!==1)return null;
  const current=validRow(row,kind,now);
  return {title:row.title,identifier:row.identifier,listingId:row.listingId,kind,status:current?'verified':'expired',image:trustedArtImage(row.image),source:'https://explorer.multiversx.com/nfts/'+row.identifier,artist:null,physical:null,deadline:Number.isFinite(row.checkedAt)?row.checkedAt+ART_AGE_MS+1:null};
 }
 if(!validRow(row,kind,now))return null;
 const allow=['declared-nelson','catalogued-nelson'].includes(row.artistEvidence)&&/^image\/(?:jpeg|png)$/.test(row.fileType||'');
 const local=allow&&row.localThumbnail==='./art/neltud/'+row.identifier+'.jpg'&&/^[a-f0-9]{64}$/.test(row.localThumbnailSha256||'')?row.localThumbnail:null;
 return {title:row.title,identifier:row.identifier,listingId:null,kind,status:'archive',image:allow?(local||trustedArtImage(row.thumbnail)):null,source:row.source,artist:typeof row.artist==='string'?row.artist:null,physical:['physical-sold','physical-excluded','physical-destroyed'].includes(row.physicalStatus)?row.physicalStatus:null,deadline:null};
}
const langs=['fr','en','es','de','ru','uk','zh','ar'],row=s=>s.split('|');
const labels={
 refresh:row('Actualiser les annonces|Refresh listings|Actualizar anuncios|Angebote aktualisieren|Обновить объявления|Оновити оголошення|刷新挂单|تحديث القوائم'),
 refreshing:row('Vérification en cours…|Checking listings…|Verificando anuncios…|Angebote werden geprüft…|Проверка объявлений…|Перевірка оголошень…|正在验证挂单…|جارٍ التحقق من القوائم…'),
 refreshWait:row('Actualiser dans {n} s|Refresh in {n} s|Actualizar en {n} s|Aktualisieren in {n} s|Обновить через {n} с|Оновити через {n} с|{n} 秒后刷新|التحديث بعد {n} ث'),
 cue:row('E · Voir cette œuvre|E · View this artwork|E · Ver esta obra|E · Dieses Werk ansehen|E · Смотреть эту работу|E · Переглянути цей твір|E · 查看此作品|E · عرض هذا العمل'),
 action:row('Œuvre · E|Artwork · E|Obra · E|Werk · E|Работа · E|Твір · E|作品 · E|عمل فني · E'),
 verified:row('Annonce vérifiée lors de la lecture · à revérifier dans le marché.|Listing verified when read · recheck in the marketplace.|Anuncio verificado al leerlo · volver a comprobar en el mercado.|Angebot beim Abruf geprüft · im Markt erneut prüfen.|Объявление проверено при чтении · перепроверь в маркетплейсе.|Оголошення перевірено під час читання · перевір у маркетплейсі.|读取时已验证挂单 · 请在市场重新核验。|تم التحقق من القائمة عند قراءتها · تحقق مجددًا في السوق.'),
 expired:row('Vérification expirée · aucune offre actuelle confirmée.|Verification expired · no current offer confirmed.|Verificación caducada · ninguna oferta actual confirmada.|Prüfung abgelaufen · kein aktuelles Angebot bestätigt.|Проверка истекла · текущее предложение не подтверждено.|Перевірка прострочена · поточна пропозиція не підтверджена.|验证已过期 · 未确认当前报价。|انتهت صلاحية التحقق · لا يوجد عرض حالي مؤكد.'),
 archive:row('Référence de collection · aucune vente ni propriété physique attestée.|Collection reference · no sale or physical ownership attested.|Referencia de colección · no acredita venta ni propiedad física.|Sammlungsreferenz · kein Verkauf oder physischer Besitz belegt.|Коллекционная запись · продажа и физическое владение не подтверждены.|Запис колекції · продаж і фізична власність не підтверджені.|收藏参考 · 未证明出售或实物所有权。|مرجع المجموعة · لا إثبات للبيع أو ملكية العمل المادي.'),
 source:row('Provenance MultiversX ↗|MultiversX provenance ↗|Procedencia MultiversX ↗|MultiversX-Herkunft ↗|Происхождение MultiversX ↗|Походження MultiversX ↗|MultiversX 来源 ↗|مصدر MultiversX ↗'),
 sold:row('Support physique décrit comme vendu.|Physical work described as sold.|Obra física descrita como vendida.|Physisches Werk als verkauft angegeben.|Физическая работа описана как проданная.|Фізичний твір описано як проданий.|实物作品标为已售。|وُصف العمل المادي بأنه مباع.'),
 excluded:row('Support physique exclu de la commercialisation.|Physical work excluded from commercial sale.|Obra física excluida de la venta comercial.|Physisches Werk vom Verkauf ausgeschlossen.|Физическая работа исключена из продажи.|Фізичний твір виключено з продажу.|实物作品不参与销售。|العمل المادي مستبعد من البيع.'),
 destroyed:row('Support physique décrit comme détruit.|Physical work described as destroyed.|Obra física descrita como destruida.|Physisches Werk als zerstört angegeben.|Физическая работа описана как уничтоженная.|Фізичний твір описано як знищений.|实物作品标为已毁。|وُصف العمل المادي بأنه مدمر.')
};
export function frameText(lang,k,vars={}){return (labels[k]?.[Math.max(0,langs.indexOf(lang))]||'').replace(/\{(\w+)\}/g,(_,n)=>String(vars[n]??''))}
