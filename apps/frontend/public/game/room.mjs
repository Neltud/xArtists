// Deterministic, free procedural preview; no wallet, GPU lease, or AI generation.
// Re-exports AI Architect for progressive migration. Original API preserved.

import {
  architectSpec,
  buildArchitectPreview,
  estimateGenerationCost,
  validateArchitectPlacement,
  toGltf as architectToGltf
} from './ai-architect.mjs';

export function roomSpec(input = {}) {
  const num = (v, d, min, max) => {
    v = Number(v);
    return Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : d;
  };
  return {
    width: num(input.width ?? 10, 10, 6, 24),
    depth: num(input.depth ?? 12, 12, 6, 24),
    height: num(input.height ?? 4, 4, 3, 7),
    theme: ["violet", "ivory", "industrial"].includes(input.theme) ? input.theme : "violet",
    slots: num(input.slots ?? 6, 6, 2, 12)
  };
}

const palettes = {
  violet: { wall: [0.24, 0.19, 0.34], floor: [0.17, 0.16, 0.23], art: [0.64, 0.32, 0.94], trim: [0.8, 0.72, 1] },
  ivory: { wall: [0.85, 0.82, 0.76], floor: [0.48, 0.41, 0.35], art: [0.23, 0.38, 0.55], trim: [0.94, 0.85, 0.66] },
  industrial: { wall: [0.31, 0.35, 0.37], floor: [0.17, 0.2, 0.22], art: [0.8, 0.44, 0.17], trim: [0.78, 0.82, 0.84] }
};

export function buildRoom(input) {
  if (input.materials || input.furniture || input.style || input.parcelId) {
    return buildArchitectPreview(input);
  }
  const spec = roomSpec(input);
  const { width: w, depth: d, height: h, slots } = spec;
  const p = palettes[spec.theme];
  const positions = [], colors = [];
  function box(x, y, z, a, b, c, rgb) {
    const v = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
    const faces = [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]];
    const shade = [0.78,0.93,0.72,0.84,0.55,1];
    faces.forEach((face, i) => {
      for (const n of [0,1,2,0,2,3]) {
        const q = v[face[n]];
        positions.push(x + q[0]*a/2, y + q[1]*b/2, z + q[2]*c/2);
        colors.push(...rgb.map(v => v * shade[i]));
      }
    });
  }
  box(0, -0.12, 0, w, 0.24, d, p.floor);
  box(0, h/2, -d/2, w, h, 0.2, p.wall);
  box(-w/2, h/2, 0, 0.2, h, d, p.wall);
  box(0, 0.12, -d/2+0.15, w, 0.23, 0.1, p.trim);
  box(-w/2+0.15, 0.12, 0, 0.1, 0.23, d, p.trim);
  const back = Math.ceil(slots/2), side = slots - back;
  for (let i = 0; i < back; i++) {
    const x = -w/2 + (i+0.5)*w/back, aw = Math.min(w/back*0.65, 2.1);
    box(x, h*0.55, -d/2+0.19, aw, 1.55, 0.14, p.trim);
    box(x, h*0.55, -d/2+0.28, aw*0.88, 1.36, 0.06, p.art.map((v,k) => Math.min(1, v*(0.8+i%3*0.15)+(k===i%3?0.07:0))));
  }
  for (let i = 0; i < side; i++) {
    const z = -d/2 + (i+0.5)*d/side, aw = Math.min(d/side*0.65, 2.1);
    box(-w/2+0.19, h*0.55, z, 0.14, 1.55, aw, p.trim);
    box(-w/2+0.28, h*0.55, z, 0.06, 1.36, aw*0.88, p.art.map((v,k) => Math.min(1, v*(0.85+i%3*0.13)+(k===i%3?0.09:0))));
  }
  box(w*0.12, 0.34, -d*0.05, 1.6, 0.68, 1.2, p.trim);
  box(w*0.12, 0.93, -d*0.05, 0.65, 0.5, 0.65, p.art);
  return { spec, positions: new Float32Array(positions), colors: new Float32Array(colors) };
}

export function toGltf(room) {
  return architectToGltf(room);
}

export { architectSpec, buildArchitectPreview, estimateGenerationCost, validateArchitectPlacement };
