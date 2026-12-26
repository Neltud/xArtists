// The marketplace vestibule is outside the solid building footprint.
// Opens automatically in the centered pedestrian approach; only a walking
// threshold crossing enters the existing hall. E may assist that same walk.
export const marketEntryPlane = b => b.door.z - .78;
// Leave enough room to stand clear of the closing leaves and cross again.
export const marketEntryReturn = b => ({x:b.door.x,z:marketEntryPlane(b)+.60});
export const marketEntryAligned = (b, p) =>
  Math.abs(p.x - b.door.x) <= .74 && p.z >= marketEntryPlane(b) - .22 && p.z <= b.door.z + 2.6;
export function marketEntryOpening(value, dt, requested, reduced = false) {
  if (reduced) return requested ? 1 : 0;
  return Math.max(0, Math.min(1, value + (requested ? 1 : -1) * Math.max(0, dt) / .48));
}
export function marketEntryStep(b, from, to, opening) {
  const plane = marketEntryPlane(b);
  if (to.z >= from.z) return {point:to, enters:false};
  const stop = plane + .54;
  if (opening < 1 && from.z >= plane && to.z < stop && Math.abs(to.x - b.door.x) < 1.58) {
    return {point:{x:to.x,z:Math.min(from.z,stop)},enters:false};
  }
  if (opening === 1 && from.z >= plane && to.z < plane) {
    const t = (from.z - plane) / (from.z - to.z);
    const x = from.x + t * (to.x-from.x);
    if (Math.abs(x-b.door.x) <= .74) return {point:to,enters:true,offset:x-b.door.x};
  }
  return {point:to,enters:false};
}
import {materialColor} from './city-luxury.mjs';
export function addMarketEntry(m,b,opening,frame=false) {
  const x=b.door.x,z=marketEntryPlane(b),ink=materialColor([.19,.18,.22],'metal'),brass=materialColor([.78,.65,.43],'metal'),glass=materialColor([.38,.46,.51],'glass'),light=materialColor([.91,.85,.68],'light'),stone=materialColor([.67,.63,.57],'limestone');
  if(frame){
    for(const s of [-1,1]){
      m.box(x+s*1.41,.10,z,.18,2.77,.25,brass);
      m.box(x+s*1.12,.13,z-.13,.59,2.69,.13,ink);
      m.box(x+s*1.53,.10,z,.12,2.77,.24,stone);
      m.box(x+s*1.41,.30,z+.15,.065,2.32,.08,brass);
      m.box(x+s*1.17,.38,z-.04,.32,1.96,.07,glass);
      for(let j=0;j<3;j++)m.box(x+s*1.17,.57+j*.64,z+.01,.32,.035,.025,brass);
      m.box(x+s*1.42,.09,z+.03,.28,.19,.28,stone);
    }
    m.box(x,2.82,z,3.05,.20,.28,ink);
    m.box(x,2.90,z+.16,2.64,.045,.06,light);
    m.box(x,3.02,z,3.20,.12,.35,stone);
    m.box(x,3.14,z,3.10,.075,.29,brass);
    return;
  }
  const f=opening*opening*(3-2*opening);
  for(const s of [-1,1]){
    const panel=x+s*(.56+.83*f);
    m.box(panel,.13,z+.036,1.10,2.66,.08,glass);
    m.box(panel,.13,z+.08,1.10,.08,.04,brass);
    m.box(panel,2.72,z+.08,1.10,.07,.04,brass);
    for(const off of [-1,1])m.box(panel+off*.51,.21,z+.083,.055,2.50,.035,brass);
    m.box(panel,.92,z+.084,1.05,.05,.045,brass);
    m.box(panel,1.83,z+.084,1.05,.05,.045,brass);
    m.box(panel,.22,z+.081,.90,.45,.042,ink);
    m.box(panel-s*.42,1.19,z+.115,.05,.35,.045,light);
  }
}
