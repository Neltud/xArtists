// AI Architect — P0 foundation
// Free local procedural preview + structured quote (no live billing, no GPU lease yet).
// Aligns with game/GAMING-PASS.md design contract.

export function architectSpec(input = {}) {
  const num = (v, d, min, max) => {
    v = Number(v);
    return Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : d;
  };
  const str = (v, allowed, fallback) => (allowed.includes(v) ? v : fallback);
  return {
    width: num(input.width ?? 10, 10, 6, 28),
    depth: num(input.depth ?? 12, 12, 6, 28),
    height: num(input.height ?? 4, 4, 3, 9),
    theme: str(input.theme, ["violet", "ivory", "industrial", "civic", "atelier"], "violet"),
    materials: str(input.materials, ["ceramic", "brushed-metal", "wood", "concrete", "glass"], "ceramic"),
    furniture: str(input.furniture, ["minimal", "gallery", "lounge", "workshop", "none"], "gallery"),
    slots: num(input.slots ?? 6, 6, 0, 16),
    style: str(input.style, ["contemporary", "classic", "brutalist", "organic"], "contemporary"),
    parcelId: typeof input.parcelId === "string" ? input.parcelId : null,
    prompt: typeof input.prompt === "string" ? input.prompt.slice(0, 280) : ""
  };
}

const PALETTES = {
  violet: { wall: [0.24, 0.19, 0.34], floor: [0.17, 0.16, 0.23], art: [0.64, 0.32, 0.94], trim: [0.8, 0.72, 1] },
  ivory: { wall: [0.85, 0.82, 0.76], floor: [0.48, 0.41, 0.35], art: [0.23, 0.38, 0.55], trim: [0.94, 0.85, 0.66] },
  industrial: { wall: [0.31, 0.35, 0.37], floor: [0.17, 0.2, 0.22], art: [0.8, 0.44, 0.17], trim: [0.78, 0.82, 0.84] },
  civic: { wall: [0.22, 0.28, 0.32], floor: [0.35, 0.38, 0.42], art: [0.4, 0.7, 0.55], trim: [0.7, 0.75, 0.8] },
  atelier: { wall: [0.42, 0.36, 0.3], floor: [0.28, 0.24, 0.2], art: [0.9, 0.55, 0.25], trim: [0.85, 0.78, 0.65] }
};

export function buildArchitectPreview(input) {
  const spec = architectSpec(input);
  const { width: w, depth: d, height: h, slots, theme, furniture } = spec;
  const p = PALETTES[theme] || PALETTES.violet;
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
  if (furniture === "gallery" || furniture === "minimal") {
    box(w*0.12, 0.34, -d*0.05, 1.6, 0.68, 1.2, p.trim);
    box(w*0.12, 0.93, -d*0.05, 0.65, 0.5, 0.65, p.art);
  }
  if (furniture === "lounge") {
    box(-w*0.25, 0.25, d*0.15, 2.2, 0.45, 1.1, p.trim);
    box(w*0.25, 0.25, d*0.15, 2.2, 0.45, 1.1, p.trim);
  }
  if (furniture === "workshop") {
    box(0, 0.55, 0, 3.2, 0.9, 1.4, p.trim);
    box(-w*0.3, 0.4, -d*0.2, 1.1, 1.4, 0.6, p.trim);
  }
  return { spec, positions: new Float32Array(positions), colors: new Float32Array(colors), triangleCount: positions.length/9 };
}

export function estimateGenerationCost(spec) {
  const s = architectSpec(spec);
  const area = s.width * s.depth;
  const complexity = 1 + s.slots * 0.08 + (s.furniture !== "none" ? 0.25 : 0) + (s.style === "organic" ? 0.35 : 0);
  const estimatedGpuSeconds = Math.round(18 + area * 0.35 * complexity);
  const baseUsd = estimatedGpuSeconds * 0.0042;
  const totalUsd = +(baseUsd * 1.18).toFixed(2);
  return {
    quoteId: `qa-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`,
    currency: "USD",
    estimatedGpuSeconds,
    estimatedCostUsd: totalUsd,
    maxCapUsd: +(totalUsd * 1.35).toFixed(2),
    provider: "local-preview-only",
    model: "procedural-v1",
    status: "preview-only",
    liveBilling: false,
    message: "Aperçu local gratuit. Le devis GPU réel sera calculé uniquement après réservation atomique et autorisation explicite.",
    createdAt: new Date().toISOString(),
    spec: s
  };
}

export function toGltf(preview) {
  const a = preview.positions, b = preview.colors;
  const bytes = new Uint8Array(a.byteLength + b.byteLength);
  const dv = new DataView(bytes.buffer);
  for (let i = 0; i < a.length; i++) {
    dv.setFloat32(i*4, a[i], true);
    dv.setFloat32(a.byteLength + i*4, b[i], true);
  }
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
  for (let i = 0; i < a.length; i++) {
    min[i%3] = Math.min(min[i%3], a[i]);
    max[i%3] = Math.max(max[i%3], a[i]);
  }
  return {
    asset: { version: "2.0", generator: "xArtists AI Architect procedural preview" },
    extensionsUsed: ["KHR_materials_unlit"],
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, COLOR_0: 1 }, material: 0 }] }],
    materials: [{ doubleSided: true, extensions: { KHR_materials_unlit: {} } }],
    buffers: [{ byteLength: bytes.length, uri: "data:application/octet-stream;base64," + btoa(s) }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: a.byteLength, target: 34962 },
      { buffer: 0, byteOffset: a.byteLength, byteLength: b.byteLength, target: 34962 }
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: a.length/3, type: "VEC3", min, max },
      { bufferView: 1, componentType: 5126, count: b.length/3, type: "VEC3" }
    ],
    extras: { room: preview.spec, provenance: "Original procedural geometry; no AI compute billed", quoteStatus: "preview-only" }
  };
}
