// Deterministic gameplay helpers. No network, wallet, payments or authoritative state.
// P0: improved vehicle physics (arcade-realistic) + existing pathfinding.

import { bounds, cityEntrances, blocked, blockedVehicle, moveVehicle, vehicleDoorRadius } from './city-map.mjs';
import {createCanalNavigator,isCanalNavigationPoint} from './city-canal-navigation.mjs';
const canalNavigation=createCanalNavigator(blocked);

export const CAR_RADIUS = 2.2;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const approach = (a, b, max) => a + clamp(b - a, -max, max);

const PHYS = {
  maxSpeed: 22,
  reverse: 7.2,
  accel: 15.5,
  brake: 34,
  coast: 5.8,
  maxYawRate: 1.35,
  yawSpeedFactor: 0.78,
  lateralGrip: 0.88,
  drag: 0.016,
  collisionSoft: 0.35,
  collisionLight: 0.82
};

export function drive(car, throttle, steer, brake, dt) {
  dt = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.05);
  throttle = clamp(Number.isFinite(throttle) ? throttle : 0, -1, 1);
  steer = clamp(Number.isFinite(steer) ? steer : 0, -1, 1);
  brake = !!brake;

  let speed = Number.isFinite(car.speed) ? car.speed : 0;
  const priorSpeed = Math.abs(speed);
  let heading = Number.isFinite(car.heading) ? car.heading : 0;

  const targetSpeed = brake ? 0 : throttle >= 0 ? throttle * PHYS.maxSpeed : throttle * PHYS.reverse;
  const force = brake ? PHYS.brake : Math.abs(throttle) > 0.05 ? PHYS.accel : PHYS.coast;

  speed = approach(speed, targetSpeed, force * dt);
  speed *= (1 - PHYS.drag * dt);

  if (Math.abs(speed) > 0.18) {
    const speedFactor = 1 - PHYS.yawSpeedFactor * Math.min(1, Math.abs(speed) / PHYS.maxSpeed);
    const yawRate = steer * Math.sign(speed) * PHYS.maxYawRate * speedFactor;
    heading += yawRate * dt;
    heading = Math.atan2(Math.sin(heading), Math.cos(heading));
  }

  const dx = Math.sin(heading) * speed * dt;
  const dz = -Math.cos(heading) * speed * dt;
  const next = moveVehicle(car, dx, dz, CAR_RADIUS);

  const intended = Math.hypot(dx, dz);
  const actual = Math.hypot(next.x - car.x, next.z - car.z);

  if (intended > 0.001) {
    if (actual < intended * 0.55) speed *= PHYS.collisionSoft;
    else if (actual < intended * 0.92) speed *= PHYS.collisionLight;
  }

  return { x: next.x, z: next.z, speed, heading,
    braking: brake || priorSpeed-Math.abs(speed)>Math.max(.001,3*dt),
    signal: Math.abs(steer)>.28&&Math.abs(speed)>.18?Math.sign(steer):0 };

}

export function readCheckpoint(raw) {
  const fallback = { player: { x: 0, z: 0 }, car: { x: 5, z: 0, heading: Math.PI / 2, speed: 0 }, yaw: 0.65 };
  try {
    const c = JSON.parse(raw);
    if (!c || !c.player || !c.car) return fallback;
    const valid = (p, r) => Number.isFinite(p.x) && Number.isFinite(p.z) && !blocked(p.x, p.z, r);
    if (!valid(c.player, 0.65) || !Number.isFinite(c.car.x) || !Number.isFinite(c.car.z)) return fallback;
    // Old checkpoints may have a car parked in newly constructed doorway geometry.
    // Recover the vehicle independently so a valid pedestrian checkpoint survives.
    const carPosition = blockedVehicle(c.car.x,c.car.z,CAR_RADIUS) ? fallback.car : c.car;
    return {
      player: { x: c.player.x, z: c.player.z },
      car: {
        x: carPosition.x, z: carPosition.z,
        heading: Number.isFinite(c.car.heading) ? Math.atan2(Math.sin(c.car.heading), Math.cos(c.car.heading)) : Math.PI / 2,
        speed: 0
      },
      yaw: Number.isFinite(c.yaw) ? Math.atan2(Math.sin(c.yaw), Math.cos(c.yaw)) : 0.65
    };
  } catch { return fallback; }
}

export function segmentClear(a, b, r = 0.75, vehicle = false) {
  const solid = vehicle ? blockedVehicle : blocked;
  const n = Math.max(1, Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / .25));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (solid(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, vehicle ? r : r + 1e-8)) return false;
  }
  return true;
}

const step = 2;
const x0 = bounds.minX + 2, z0 = bounds.minZ + 2;
const NX = Math.floor((bounds.maxX - 2 - x0) / step) + 1;
const NZ = Math.floor((bounds.maxZ - 2 - z0) / step) + 1;
const pos = i => ({ x: x0 + (i % NX) * step, z: z0 + Math.floor(i / NX) * step });
const grids = new Map();

function grid(r, vehicle) {
  const key = r + ":" + vehicle;
  const solid = vehicle ? blockedVehicle : blocked;
  if (grids.has(key)) return grids.get(key);
  const g = Uint8Array.from({ length: NX * NZ }, (_, i) => {
    const p = pos(i);
    return solid(p.x, p.z, r) ? 0 : 1;
  });
  grids.set(key, g);
  return g;
}

function snap(p, g, r, vehicle) {
  const x = Math.round((p.x - x0) / step), z = Math.round((p.z - z0) / step);
  let best = -1, dist = Infinity;
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    const a = x + dx, b = z + dz;
    if (a < 0 || b < 0 || a >= NX || b >= NZ) continue;
    const i = b * NX + a;
    if (!g[i]) continue;
    const q = pos(i), d = Math.hypot(p.x - q.x, p.z - q.z);
    if (d < dist && segmentClear(p, q, r, vehicle)) { best = i; dist = d; }
  }
  return best;
}

// A vehicle route to a building ends at a legal parking approach, not the door.
export function vehicleApproach(door, r = CAR_RADIUS) {
  for (let distance = vehicleDoorRadius(r)+.1; distance <= vehicleDoorRadius(r)+3; distance+=.35) {
    for (let i=0;i<16;i++) {
      const angle=i*Math.PI/8;
      const p={x:door.x+Math.sin(angle)*distance,z:door.z+Math.cos(angle)*distance};
      if (!blockedVehicle(p.x,p.z,r)) return p;
    }
  }
  return null;
}

function findUrbanRoute(start, goal, vehicle = false) {
  const r = vehicle ? CAR_RADIUS : 0.75;
  const solid = vehicle ? blockedVehicle : blocked;
  if (![start.x, start.z, goal.x, goal.z].every(Number.isFinite) || solid(start.x, start.z, r)) return [];
  if (vehicle && cityEntrances.some(b=>b.door.x===goal.x&&b.door.z===goal.z)) goal = vehicleApproach(goal,r);
  if (!goal || solid(goal.x, goal.z, r)) return [];
  if (segmentClear(start, goal, r, vehicle)) return [{ ...start }, { ...goal }];
  const g = grid(r, vehicle), s = snap(start, g, r, vehicle), t = snap(goal, g, r, vehicle);
  if (s < 0 || t < 0) return [];
  const prev = new Int32Array(g.length).fill(-1), q = new Int32Array(g.length);
  let head = 0, tail = 0; q[tail++] = s; prev[s] = s;
  while (head < tail && prev[t] < 0) {
    const u = q[head++], x = u % NX, z = Math.floor(u / NX);
    for (const [a, b] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]]) {
      if (a < 0 || b < 0 || a >= NX || b >= NZ) continue;
      const v = b * NX + a;
      if (!g[v] || prev[v] >= 0 || !segmentClear(pos(u), pos(v), r, vehicle)) continue;
      prev[v] = u; q[tail++] = v;
    }
  }
  if (prev[t] < 0) return [];
  const path = [{ ...goal }];
  for (let i = t; i !== s; i = prev[i]) path.push(pos(i));
  path.push(pos(s), { ...start }); path.reverse();
  const result = [path[0]]; let i = 0;
  while (i < path.length - 1) {
    let j = Math.min(i + 24, path.length - 1);
    while (j > i + 1 && !segmentClear(path[i], path[j], r, vehicle)) j--;
    result.push(path[j]); i = j;
  }
  return result;
}

export function findRoute(start, goal, vehicle = false) {
  if(!vehicle){const local=canalNavigation.route(start,goal,findUrbanRoute);if(local!==null)return local;}
  return findUrbanRoute(start,goal,vehicle);
}

export function routeLength(path) {
  return path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - path[i].x, p.z - path[i].z), 0);
}

export function navigationCue(player, route, yaw, vehicle = false) {
  if (!player || ![player.x, player.z, yaw].every(Number.isFinite) || !Array.isArray(route) || route.length < 2) return null;
  const local=!vehicle&&isCanalNavigationPoint(player);
  const radius = vehicle ? CAR_RADIUS : 0.75;
  const next = local?canalNavigation.cueTarget(player,route):route.slice(1).find(p => Math.hypot(p.x - player.x, p.z - player.z) > 1.3);
  if (!next || !(local?canalNavigation.clear(player,next):segmentClear(player, next, radius, vehicle))) return null;
  const dx = next.x - player.x, dz = next.z - player.z;
  const angle = Math.atan2(Math.sin(Math.atan2(dx, -dz) + yaw), Math.cos(Math.atan2(dx, -dz) + yaw));
  const sector = (Math.round(angle / (Math.PI / 4)) + 8) % 8;
  return { direction: ['↑','↗','→','↘','↓','↙','←','↖'][sector], distance: local?Math.max(1,Math.round(Math.hypot(dx,dz))):Math.round(Math.hypot(dx, dz)) };
}
