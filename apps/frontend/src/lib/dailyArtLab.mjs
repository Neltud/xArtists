// Original procedural art, independent of the reviewed news archive.
// All SVG markup and colors are authored here; no user strings or remote assets.
const palettes = [
  ['#11131e','#eee8d7','#aa82ff','#ffbf69'],
  ['#102522','#e8f0d7','#5bd5ae','#f5a66b'],
  ['#21151b','#f4e3d3','#e66b83','#80c8e8']
];
export function createDailyStudy(seed = 1, palette = 0) {
  if (!Number.isInteger(seed) || seed < 1 || seed > 9999) throw new RangeError('Invalid study seed');
  if (!Number.isInteger(palette) || palette < 0 || palette >= palettes.length) throw new RangeError('Invalid palette');
  const [bg, paper, accent, light] = palettes[palette];
  let state = seed;
  const next = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  const n = v => Math.round(v * 10) / 10;
  const strands = Array.from({length: 19}, (_, i) => {
    const x = 70 + i * 27, y = 95 + next() * 170, end = 290 + next() * 280;
    return '<path d="M'+x+' 60 Q'+n(x + (next()-.5)*130)+' '+n(y)+' 320 '+n(end)+'" fill="none" stroke="'+(i%3===0?accent:paper)+'" stroke-opacity="'+n(.2+next()*.6)+'" stroke-width="'+(i%3===0?2:1)+'"/>';
  }).join('');
  const fragments = Array.from({length: 9}, (_, i) => {
    const angle = i * Math.PI * 2 / 9 + next() * .25;
    const r = 104 + next() * 75, x = n(320 + Math.cos(angle)*r), y = n(390 + Math.sin(angle)*r);
    return '<rect x="'+(x-12)+'" y="'+(y-12)+'" width="24" height="24" rx="2" fill="'+(i%2?paper:accent)+'" opacity=".8" transform="rotate('+n(next()*180)+' '+x+' '+y+')"/>';
  }).join('');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="800" viewBox="0 0 640 800" role="img"><title>Human and machine — procedural study</title><rect width="640" height="800" fill="'+bg+'"/><rect x="34" y="34" width="572" height="732" fill="none" stroke="'+paper+'" stroke-opacity=".35"/><circle cx="320" cy="390" r="205" fill="none" stroke="'+accent+'" stroke-opacity=".3"/>'+strands+'<path d="M320 260 C210 260 195 440 320 510 C445 440 430 260 320 260Z" fill="'+paper+'"/><path d="M320 260V510 C445 440 430 260 320 260Z" fill="'+accent+'"/>'+fragments+'<circle cx="320" cy="380" r="42" fill="'+bg+'"/><circle cx="320" cy="380" r="13" fill="'+light+'"/><path d="M320 510V660M250 660H390" stroke="'+paper+'" stroke-width="2"/><circle cx="320" cy="660" r="8" fill="'+light+'"/></svg>';
  return {svg, seed, palette, filename: 'xartists-study-'+seed+'-'+palette+'.svg'};
}
