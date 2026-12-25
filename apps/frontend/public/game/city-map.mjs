import {lunarCollision,lunarVehicleBlocked} from './city-lunar-access.mjs';
import {secretPathBlocked} from './city-secret-path.mjs';
import {outdoorArtBlocked} from './city-outdoor-art.mjs';
import {civicLandmarkBlocked} from './city-civic-landmarks.mjs';
import {allEntrances,stadiumGates} from './city-stadium-gates.mjs';
import {waterMemoryBlocked} from './city-water-memory.mjs';
import {streetGatheringBlocked} from './city-street-gatherings.mjs';
import {shoppingBlocked} from './city-shopping.mjs';
import {draftFootprintBlocked} from './city-local-draft.mjs';
import {slideMove} from './city-collision.mjs';
import {entranceObstacle} from './city-entrance-layout.mjs';
// Culture City — extensible map (districts, parcels, roads, community buildings)
// One building per module in src/experience/modules.ts. Coverage checked in CI.
// P0: rect-based districts, roads, parcels, spatial collision, community buildings.
// Backward-compatible exports: districts, modules, buildings, bounds, blocked, move, nearest, districtAt

export const districts = [
  { id: "explore", name: "Art District", rect: [-142, -52, -80, 52], color: [0.72, 0.35, 0.95], x: -112 },
  { id: "create", name: "Creator District", rect: [-80, -52, -24, 52], color: [0.25, 0.78, 0.9], x: -56 },
  { id: "intelligence", name: "Intelligence District", rect: [-24, -52, 24, 52], color: [0.72, 0.49, 1], x: 0 },
  { id: "finance", name: "Finance District", rect: [24, -52, 80, 52], color: [0.86, 0.68, 0.32], x: 56 },
  { id: "workspace", name: "Civic District", rect: [80, -52, 142, 52], color: [0.35, 0.8, 0.58], x: 112 },
  { id: "community", name: "Community Hub", rect: [-48, 52, 48, 78], color: [0.48, 0.78, 0.52], x: 0 }
];

const buildingCatalog = [
  {"id": "world-rights", "path": "/create/world-rights", "group": "create", "name": "xRights · Archives des droits", "shape": "archives", "height": 13},
  {"id": "app", "path": "/app", "group": "workspace", "name": "Maison xArtists App", "shape": "portal", "height": 9},
  {"id": "maison", "path": "/explore/maison", "group": "explore", "name": "Maison xArtists", "shape": "villa", "height": 10},
  {"id": "daily", "path": "/explore/daily", "group": "explore", "name": "Rédaction DAILY", "shape": "press", "height": 12},
  {"id": "museum", "path": "/explore/museum", "group": "explore", "name": "Musée xArtists", "shape": "museum", "height": 14},
  {"id": "auction", "path": "/explore/auction", "group": "explore", "name": "Palais des enchères", "shape": "arena", "height": 13},
  {"id": "rwa", "path": "/explore/rwa", "group": "explore", "name": "Coffre des œuvres physiques", "shape": "vault", "height": 10},
  {"id": "market", "path": "/explore/market", "group": "explore", "name": "Marketplace NFT", "shape": "market", "height": 12},
  {"id": "tours", "path": "/explore/tours", "group": "explore", "name": "Office des voyages culturels", "shape": "globe", "height": 9},
  {"id": "analytics", "path": "/explore/analytics", "group": "explore", "name": "Observatoire du marché", "shape": "observatory", "height": 17},
  {"id": "editions", "path": "/explore/editions", "group": "explore", "name": "Bibliothèque des civilisations · Éditions", "shape": "press", "height": 13.5},
  {"id": "venues", "path": "/explore/venues", "group": "explore", "name": "Stade des Trois Lunes", "shape": "arena", "height": 27},
  {"id": "studio", "path": "/create/studio", "group": "create", "name": "Creator Studio", "shape": "atelier", "height": 14},
  {"id": "gallery-builder", "path": "/create/gallery", "group": "create", "name": "Galerie 3D · Expositions", "shape": "museum", "height": 11},
  {"id": "nft-factory", "path": "/create/nft-factory", "group": "create", "name": "NFT Factory", "shape": "factory", "height": 15},
  {"id": "twin", "path": "/create/digital-twin", "group": "create", "name": "Laboratoire des jumeaux", "shape": "twin", "height": 13},
  {"id": "academy", "path": "/create/academy", "group": "create", "name": "Académie Sfumato", "shape": "campus", "height": 17.6},
  {"id": "ads", "path": "/create/visibility", "group": "create", "name": "Maison des médias", "shape": "billboard", "height": 15},
  {"id": "lia", "path": "/intelligence/xorus", "group": "intelligence", "name": "Tour xOrus", "shape": "spire", "height": 25},
  {"id": "agents", "path": "/intelligence/agents", "group": "intelligence", "name": "Agence Pulse · Yield · Sentinel", "shape": "twin", "height": 17},
  {"id": "command", "path": "/intelligence/command", "group": "intelligence", "name": "Centre de commandement", "shape": "command", "height": 16},
  {"id": "lightning", "path": "/intelligence/lightning", "group": "intelligence", "name": "Centrale Lightning", "shape": "spire", "height": 18},
  {"id": "lab", "path": "/intelligence/lab", "group": "intelligence", "name": "Laboratoire IA", "shape": "lab", "height": 12},
  {"id": "simulation", "path": "/intelligence/simulation", "group": "intelligence", "name": "Centre de simulation", "shape": "arena", "height": 11},
  {"id": "entities", "path": "/intelligence/network", "group": "intelligence", "name": "Institut des réseaux", "shape": "network", "height": 14},
  {"id": "trading", "path": "/finance/trading", "group": "finance", "name": "Bourse de Culture City", "shape": "exchange", "height": 17},
  {"id": "tro", "path": "/finance/tro", "group": "finance", "name": "Tour $TRO", "shape": "tower", "height": 19},
  {"id": "tro-crosschain", "path": "/finance/tro/sale", "group": "finance", "name": "Portail Multichain", "shape": "portal", "height": 14},
  {"id": "staking", "path": "/finance/staking", "group": "finance", "name": "Institut du staking", "shape": "vault", "height": 15},
  {"id": "liquidity", "path": "/finance/liquidity", "group": "finance", "name": "Place des liquidités", "shape": "fountain", "height": 11},
  {"id": "hatom", "path": "/finance/hatom", "group": "finance", "name": "Banque Hatom", "shape": "bank", "height": 15},
  {"id": "burnify", "path": "/finance/burnify", "group": "finance", "name": "Centrale Burnify", "shape": "factory", "height": 12},
  {"id": "dao", "path": "/finance/governance", "group": "finance", "name": "Parlement DAO", "shape": "palace", "height": 25},
  {"id": "sale", "path": "/finance/sale", "group": "finance", "name": "Pavillon des ventes", "shape": "market", "height": 9},
  {"id": "tip", "path": "/finance/support", "group": "finance", "name": "Maison du mécénat", "shape": "villa", "height": 8},
  {"id": "wallet", "path": "/workspace/wallet", "group": "workspace", "name": "Maison xPortal", "shape": "vault", "height": 12},
  {"id": "portfolio", "path": "/workspace/portfolio", "group": "workspace", "name": "Résidence Portfolio", "shape": "tower", "height": 16},
  {"id": "packs", "path": "/workspace/agents", "group": "workspace", "name": "Maison des agents", "shape": "twin", "height": 12},
  {"id": "account", "path": "/workspace/account", "group": "workspace", "name": "Hôtel de ville · Compte", "shape": "campus", "height": 12},
  {"id": "identity", "path": "/workspace/identity", "group": "workspace", "name": "Bureau d'identité", "shape": "archives", "height": 10},
  {"id": "payments", "path": "/workspace/payments", "group": "workspace", "name": "Trésorerie des paiements", "shape": "bank", "height": 13},
  {"id": "history", "path": "/workspace/history", "group": "workspace", "name": "Archives des activités", "shape": "archives", "height": 13},
  {"id": "status", "path": "/workspace/status", "group": "workspace", "name": "Observatoire réseau", "shape": "observatory", "height": 15},
  {"id": "legal", "path": "/legal", "group": "workspace", "name": "Palais de justice", "shape": "parliament", "height": 12},
  {"id": "guide", "path": "/guide", "group": "explore", "name": "Office d'accueil", "shape": "villa", "height": 9},
  {"id": "civic-hall", "path": "/guide", "serviceId": "guide", "group": "community", "name": "Hall Communautaire", "shape": "campus", "height": 14, "community": true, "capacity": 80},
  {"id": "collective-gallery", "path": "/explore/museum", "serviceId": "museum", "group": "community", "name": "Galerie Collective", "shape": "museum", "height": 12, "community": true, "capacity": 40},
  {"id": "makers-house", "path": "/create/gallery", "serviceId": "gallery-builder", "group": "community", "name": "Maison des Créateurs", "shape": "atelier", "height": 11, "community": true, "capacity": 25}
];

export const modules = buildingCatalog.filter(b=>!b.community);
export const communityModules = buildingCatalog.filter(b=>b.community);

// New promenades extend only beyond the original plots; all module coordinates stay fixed.
export const bounds = { minX: -346, maxX: 168, minZ: -106, maxZ: 98 };
// Four original open-air works, independent of wallet, modules and discovery XP.
export const exhibitionSites=Object.freeze([
 {dir:'N',name:'Nord · Courants de lumière',x:0,z:-90,door:{x:0,z:-86},color:[.35,.72,.95]},
 {dir:'S',name:'Sud · Sillage d’or',x:-56,z:78,door:{x:-56,z:74},color:[.83,.56,.24]},
 {dir:'E',name:'Est · Jardin de verre',x:153,z:-14,door:{x:157,z:-14},color:[.28,.72,.56]},
 {dir:'O',name:'Ouest · Mémoire minérale',x:-154,z:-15,door:{x:-158,z:-15},color:[.72,.47,.44]}
].map(site=>Object.freeze({...site,id:"exhibition-"+site.dir,openAir:true,door:Object.freeze(site.door),color:Object.freeze(site.color)})));
const gardenServices=['market','studio','academy','editions','museum','collective-gallery'];
const gardenNames=['Galerie marchande','Atelier des créateurs','Pavillon des savoirs','Librairie des éditions','Maison des collections','Galerie communautaire'];
export const gardenSites=Object.freeze(districts.map((d,i)=>{
 const sign=d.id==='community'?-1:1,z=sign===1?d.rect[1]-10:d.rect[3]+10;
 return Object.freeze({id:d.id,x:d.x,z,w:16,depth:12,fountain:i%2===0||d.id==='community',sign,service:gardenServices[i],name:gardenNames[i],kiosk:Object.freeze({x:d.x+3.4,z:z+sign*4.25}),approach:Object.freeze({x:d.x+3.4,z:z+sign*6.15})});
}));
// Six additional independent storefronts, with existing canonical services.
const retailAnnexes=[
 ['art-bookshop','editions','Librairie des arts','BOOKS','books'],
 ['design-shop','gallery-builder','Design & galeries','DESIGN','design'],
 ['world-travel','tours','Agence des voyages culturels','TRAVEL','travel'],
 ['art-exchange','auction','Salon des enchères','AUCTION','auction'],
 ['media-shop','daily','Kiosque de presse DAILY','DAILY','press'],
 ['community-stage','venues','Billetterie culturelle','STAGE','stage']
];
const originalRetail=[
 ['ART','gallery'],['STUDIO','design'],['LEARN','academy'],['BOOKS','books'],['MUSEUM','gallery'],['ART','gallery']
];
export const gardenShops=Object.freeze(gardenSites.flatMap((g,i)=>{
 const [id,service,name,signText,style]=retailAnnexes[i];
 return [
  Object.freeze({...g,shopId:g.id+'-original',signText:originalRetail[i][0],style:originalRetail[i][1]}),
  Object.freeze({...g,shopId:id,service,name,signText,style,
   kiosk:Object.freeze({x:g.x-3.4,z:g.kiosk.z}),
   approach:Object.freeze({x:g.x-3.4,z:g.approach.z})})
 ];
}));
export function nearbyGardenKiosk(p){
 if(!p||![p.x,p.z].every(Number.isFinite))return null;
 return gardenShops.find(g=>Math.hypot(p.x-g.approach.x,p.z-g.approach.z)<=1.4)||null;
}
export function gardenBlocked(x,z,r){
 for(const g of gardenSites){
  if(Math.abs(x-g.x)>g.w/2+r||Math.abs(z-g.z)>g.depth/2+r)continue;
  if(r>=2.2)return true; // promenade is pedestrian-only
  if(Math.hypot(x-g.x,z-g.z)<2.4+r)return true;
  for(const shop of gardenShops)if(shop.id===g.id&&Math.abs(x-shop.kiosk.x)<.94+r&&Math.abs(z-shop.kiosk.z)<.43+r)return true;
  for(const s of [-1,1])for(const dz of [-3.6,3.6]){
   if(Math.hypot(x-(g.x+s*5.8),z-(g.z+dz))<.66+r||Math.hypot(x-(g.x+s*7.2),z-(g.z+dz))<.23+r)return true;
  }
 }
 return false;
}

// An authored, non-uniform plan; all service IDs remain stable.
export const boulevard = [[-137,0],[-114,3],[-84,-2],[-54,2],[-28,-3],[0,0],[28,3],[57,-2],[84,1],[113,-2],[137,0]];
export const roads = [
 {id:'boulevard-central',type:'avenue',path:boulevard,width:9.2},
 {id:'art-north',type:'street',path:[[-137,-31],[-110,-33],[-84,-30],[-55,-32],[-28,-30],[0,-32],[28,-30],[56,-32],[84,-30],[112,-32],[137,-31]],width:3.8},
 {id:'south-promenade',type:'street',path:[[-137,31],[-112,32],[-84,30],[-54,32],[-28,30],[0,32],[28,30],[56,32],[84,30],[112,32],[137,31]],width:3.8},
 ...[-84,-28,28,84].map((x,i)=>({id:'connector-'+i,type:'street',path:[[x,-51],[x+(i%2?1:-1),-26],[x,0],[x+(i%2?-1:1),27],...(i===0?[[-86,31],[-85.8,41]]:[]),[x,49]],width:3.6})),
 {id:'exhibition-ring',type:'avenue',path:[[-137,0],[-149,0],[-157,-5],[-160,-23],[-158,-50],[-151,-70],[-136,-82],[-112,-88],[-74,-82],[-40,-85],[0,-81],[39,-83],[75,-88],[112,-84],[134,-76],[150,-61],[158,-37],[160,-21],[157,-7],[149,0],[137,0]],width:8.2},
 {id:'exhibition-south',type:'street',path:[[-84.5,49],[-84.75,60],[-84.75,66.5],[-70,70],[-56,71],[-53,73]],width:5.6},
 {id:'community-approach',type:'street',path:[[0,32],[3,47],[0,51]],width:3.8},
 {id:'parliament-approach',type:'street',path:[[-70,70],[-64.5,70],[-64.5,67.5]],width:4.2},
 {id:'stadium-approach',type:'avenue',path:[[-137,31],[-155,38],[-162.5,50],[-162.5,81],[-174,84.5],[-218,84.5],[-258,84.5]],width:6.4}
];
// Each tuple is local x, world z, width, depth. Different setbacks, scales and
// staggered rows preserve navigation while avoiding identical blocks.
// Academy extends north into its own setback: front z=-13 and door stay exact.
const layouts={
 explore:[[-13,-43,10,9],[1,-46,9,10],[16,-42,15,12],[-14,-19,12,12],[0,-16,9,8],[15,-21,12,11],[-12,19,9,10],[2,17,11,12],[195,71,30,36],[-146,8,128,96],[4,43,13,9]],
 create:[[-15,-42,10,9],[0,-46,13,12],[16,-42,12,11],[-14,-18,12,10],[2,-20,10,13],[15,-20,12.4,14],[-4,20,14,12]],
 intelligence:[[-15,-43,9,11],[0,-46,12,10],[15,-41,10,12],[-15,-18,9,9],[0,-20,11,12],[15,-17,10,9],[-7,20,13,11]],
 finance:[[-15,-42,11,10],[0,-45,10,11],[15,-41,12,12],[-16,-19,11,9],[0,-17,10,12],[15,-21,12,10],[-15,18,12,12],[-120.5,49,33.6,28],[16,18,10,9],[0,42,11,10]],
 workspace:[[-13,-43,10,12],[1,-45,11,9],[14,-41,10,11],[-15,-18,12,10],[0,-21,9,11],[14,-17,11,9],[-13,19,11,12],[2,17,12,10],[15,21,9,9],[0,42,13,10]],
 community:[[-22,59,13,10],[0,64,14,12],[23,58,11,9]]
};
export const buildings = districts.flatMap(d=>{
 const list=buildingCatalog.filter(m=>m.group===d.id);
 if(list.length!==layouts[d.id].length)throw Error('Missing authored city site: '+d.id);
 return list.map((m,i)=>{
  const [offset,z,w,depth]=layouts[d.id][i],x=d.x+offset;
  return {...m,x,z,w,depth,color:d.color.map((v,k)=>Math.min(.99,v*(.8+(i%4)*.06)+(k===i%3?.07:0))),
   door:{x,z:z+depth/2+2.4}};
 });
});
export const cityEntrances=Object.freeze(allEntrances(buildings));
// Shared arc-length interpolation for road traffic and pedestrian paths.
export function pointAlongPath(path,distance,closed=false){
 const segments=[];let total=0;
 for(let i=1;i<path.length+(closed?1:0);i++){
  const a=path[i-1],b=path[i%path.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  if(length){segments.push({a,dx,dz,length});total+=length;}
 }
 if(!total)return {x:path[0][0],z:path[0][1],heading:0};
 let remain=((distance%total)+total)%total;
 for(const s of segments){if(remain<=s.length)return {x:s.a[0]+s.dx*remain/s.length,z:s.a[1]+s.dz*remain/s.length,heading:Math.atan2(s.dx,-s.dz)};remain-=s.length;}
 const a=path[0];return {x:a[0],z:a[1],heading:0};
}
export function boulevardLoop(offset){
 const first=boulevard.map(([x,z])=>[x,z+offset]),second=boulevard.slice().reverse().map(([x,z])=>[x,z-offset]);
 return first.concat(second);
}

export const parcels = buildings.map((b) => ({
  id: `parcel-${b.id}`,
  districtId: b.group,
  rect: [b.x - b.w / 2 - .65, b.z - b.depth / 2 - .65, b.x + b.w / 2 + .65, b.z + b.depth / 2 + 2.4],
  use: b.community ? "community" : "institutional",
  buildingId: b.id
})).concat([
  { id: "parcel-free-1", districtId: "community", rect: [-45, 52, -35, 62], use: "residential", buildingId: null },
  { id: "parcel-free-2", districtId: "community", rect: [35, 52, 45, 62], use: "commercial", buildingId: null },
  { id: "parcel-free-3", districtId: "community", rect: [-47, 64, -36, 76], use: "community", buildingId: null }
]);

function pointInRect(x, z, rect) {
  return x >= rect[0] && x <= rect[2] && z >= rect[1] && z <= rect[3];
}

const GRID_STEP = 8;
const gridMinX = bounds.minX, gridMinZ = bounds.minZ;
const gridNX = Math.ceil((bounds.maxX - bounds.minX) / GRID_STEP) + 1;
const gridNZ = Math.ceil((bounds.maxZ - bounds.minZ) / GRID_STEP) + 1;
const buildingGrid = Array.from({ length: gridNX * gridNZ }, () => []);

for (const b of buildings) {
  const x0 = Math.floor((b.x - b.w / 2 - gridMinX) / GRID_STEP);
  const x1 = Math.floor((b.x + b.w / 2 - gridMinX) / GRID_STEP);
  const z0 = Math.floor((b.z - b.depth / 2 - gridMinZ) / GRID_STEP);
  const z1 = Math.floor((b.z + b.depth / 2 - gridMinZ) / GRID_STEP);
  for (let gz = Math.max(0, z0); gz <= Math.min(gridNZ - 1, z1); gz++) {
    for (let gx = Math.max(0, x0); gx <= Math.min(gridNX - 1, x1); gx++) {
      buildingGrid[gz * gridNX + gx].push(b);
    }
  }
}

function candidateBuildings(x, z, r = 0) {
  const gx = Math.floor((x - gridMinX) / GRID_STEP);
  const gz = Math.floor((z - gridMinZ) / GRID_STEP);
  const set = new Set();
  const reach = Math.min(Math.max(gridNX, gridNZ), Math.ceil(r / GRID_STEP) + 1);
  for (let dz = -reach; dz <= reach; dz++) {
    for (let dx = -reach; dx <= reach; dx++) {
      const ix = gx + dx, iz = gz + dz;
      if (ix < 0 || iz < 0 || ix >= gridNX || iz >= gridNZ) continue;
      for (const b of buildingGrid[iz * gridNX + ix]) set.add(b);
    }
  }
  return [...set];
}

let localDraftObstacle=null;
export function setLocalDraftObstacle(building){localDraftObstacle=building||null}
let terrainOverride=null;
export function setTerrainOverride(override){terrainOverride=typeof override==='function'?override:null;}
export function baseBlocked(x, z, r = 0.65) {
  if (![x, z, r].every(Number.isFinite) || r < 0) return true;
  const lunar=lunarCollision(x,z,r);if(lunar!==null)return lunar;
  if (x < bounds.minX + r || x > bounds.maxX - r || z < bounds.minZ + r || z > bounds.maxZ - r) return true;
  if (draftFootprintBlocked(localDraftObstacle,x,z,r)||civicLandmarkBlocked(x,z,r)) return true;
  if (waterMemoryBlocked(x,z,r)||outdoorArtBlocked(x,z,r)||secretPathBlocked(x,z,r)) return true;
  if (gardenBlocked(x,z,r)) return true;
  if (shoppingBlocked(x,z,r)||streetGatheringBlocked(x,z,r)) return true;
 if (exhibitionSites.some(site=>Math.hypot(x-site.x,z-site.z)<1.50+r)) return true;
  for (const b of candidateBuildings(x, z, r)) {
    if (Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.depth / 2 + r) return true;
    if (b.id==='venues'?stadiumGates(b).some(g=>entranceObstacle(g,x,z,r)):entranceObstacle(b,x,z,r))return true;
  }
  return false;
}

export function blocked(x,z,r=.65){
 if(terrainOverride){const result=terrainOverride({x,z},r,'pedestrian');if(result!==null)return result!==false;}
 return baseBlocked(x,z,r);
}
// Entrances remain accessible to people, but are protected from vehicle movement.
export const vehicleDoorRadius = r => 3.2 + r * .25;
export function blockedVehicle(x, z, r = 2.2) {
  if (lunarVehicleBlocked(x,z,r)||terrainOverride?.({x,z},r,'vehicle')===true||baseBlocked(x,z,r)||outdoorArtBlocked(x,z,r,true)||secretPathBlocked(x,z,r,{vehicle:true})) return true;
  const radius = vehicleDoorRadius(r);
  return cityEntrances.some(b => Math.hypot(x-b.door.x,z-b.door.z) < radius);
}

export function moveVehicle(p, dx, dz, r = 2.2) {
  return slideMove(p,dx,dz,(x,z)=>blockedVehicle(x,z,r));
}

export function move(p, dx, dz, r = 0.65) {
  return slideMove(p,dx,dz,(x,z)=>blocked(x,z,r));
}

export function nearest(p, max = 4) {
  return cityEntrances.reduce((best, b) => {
    const d = Math.hypot(p.x - b.door.x, p.z - b.door.z);
    return d <= max && (!best || d < best.distance) ? { building: b, distance: d } : best;
  }, null);
}

export function districtAt(x, z = 0) {
  const community = districts.find(d => d.id === "community");
  if (community && pointInRect(x, z, community.rect)) return community;
  for (const d of districts) {
    if (pointInRect(x, z, d.rect)) return d;
  }
  return districts.reduce((best, d) => Math.abs(x - d.x) < Math.abs(x - best.x) ? d : best, districts[0]);
}

export function parcelAt(x, z) {
  return parcels.find(p => pointInRect(x, z, p.rect)) || null;
}

export function freeParcels(districtId = null) {
  return parcels.filter(p => !p.buildingId && (!districtId || p.districtId === districtId));
}

export function communityBuildings() {
  return buildings.filter(b => b.community);
}
