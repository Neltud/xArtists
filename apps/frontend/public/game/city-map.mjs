import {organicRoads,layout,extent,localPoint} from './city-layout.mjs';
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
  {"id": "editions", "path": "/explore/editions", "group": "explore", "name": "Maison des éditions", "shape": "press", "height": 11},
  {"id": "venues", "path": "/explore/venues", "group": "explore", "name": "Pavillon des événements", "shape": "arena", "height": 9},
  {"id": "studio", "path": "/create/studio", "group": "create", "name": "Creator Studio", "shape": "atelier", "height": 14},
  {"id": "gallery-builder", "path": "/create/gallery", "group": "create", "name": "Galerie 3D · Expositions", "shape": "museum", "height": 11},
  {"id": "nft-factory", "path": "/create/nft-factory", "group": "create", "name": "NFT Factory", "shape": "factory", "height": 15},
  {"id": "twin", "path": "/create/digital-twin", "group": "create", "name": "Laboratoire des jumeaux", "shape": "twin", "height": 13},
  {"id": "academy", "path": "/create/academy", "group": "create", "name": "Académie Sfumato", "shape": "campus", "height": 12},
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
  {"id": "dao", "path": "/finance/governance", "group": "finance", "name": "Parlement DAO", "shape": "parliament", "height": 16},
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

export const bounds = { minX: -142, maxX: 142, minZ: -52, maxZ: 78 };

export const roads = organicRoads;

export const buildings = layout(buildingCatalog,districts);

export const parcels = buildings.map((b) => ({
  id: `parcel-${b.id}`,
  districtId: b.group,
  rect: extent(b,1.5),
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
  const [left,back,right,front]=extent(b,.6);
  const x0 = Math.floor((left - gridMinX) / GRID_STEP);
  const x1 = Math.floor((right - gridMinX) / GRID_STEP);
  const z0 = Math.floor((back - gridMinZ) / GRID_STEP);
  const z1 = Math.floor((front - gridMinZ) / GRID_STEP);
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

export function blocked(x, z, r = 0.65) {
  if (![x, z, r].every(Number.isFinite) || r < 0) return true;
  if (x < bounds.minX + r || x > bounds.maxX - r || z < bounds.minZ + r || z > bounds.maxZ - r) return true;
  for (const b of candidateBuildings(x, z, r)) {
    const q=localPoint(b,x,z);
    if (Math.abs(q.x-b.x) < b.w/2+.6+r && Math.abs(q.z-b.z) < b.depth/2+.6+r) return true;
  }
  return false;
}

export function move(p, dx, dz, r = 0.65) {
  let x = p.x, z = p.z;
  if (!blocked(x + dx, z, r)) x += dx;
  if (!blocked(x, z + dz, r)) z += dz;
  return { x, z };
}

export function nearest(p, max = 4) {
  return buildings.reduce((best, b) => {
    const d = Math.hypot(p.x - b.door.x, p.z - b.door.z);
    return d <= max && (!best || d < best.distance) ? { building: b, distance: d } : best;
  }, null);
}

export function districtAt(x, z = 0) {
  const closest=buildings.reduce((best,b)=>Math.hypot(x-b.x,z-b.z)<Math.hypot(x-best.x,z-best.z)?b:best,buildings[0]);
  return districts.find(d=>d.id===closest.group)||districts[0];
}

export function parcelAt(x, z) {
  return parcels.find(p => !p.buildingId && pointInRect(x,z,p.rect)) || parcels.find(p => pointInRect(x, z, p.rect)) || null;
}

export function freeParcels(districtId = null) {
  return parcels.filter(p => !p.buildingId && (!districtId || p.districtId === districtId));
}

export function communityBuildings() {
  return buildings.filter(b => b.community);
}
