import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { verifyPagesArtifact } from '../scripts/verify-pages-artifact.mjs'

const SHA = 'a'.repeat(40)
const VERSION = '0.129.1'
const NELTUD_CATALOG='art/neltud-catalog-v1.mjs'
const NELTUD_PREVIEWS=['87','91','96','97','98'].map(n=>'art/neltud/NFTUDURI-2990b6-'+n+'.jpg')
const ROUTES = ['/workspace/wallet','/explore/daily','/explore/tours','/', '/auction', '/marketplace', '/tro/sale', '/finance/tro/sale', '/offres', '/offers', '/create/studio', '/create/nft-factory']

function copyGame(f){
  const game=new URL('../public/game/',import.meta.url)
  const modules=readdirSync(game).filter(name=>name.endsWith('.mjs'))
  const portraits=readdirSync(new URL('art/genesis-npc/',game)).filter(n=>/^(?:xa-\d{4}|roster-\d+)\.mjs$/.test(n)).map(n=>'art/genesis-npc/'+n)
  for(const name of [...modules,'art/blason-tuduri.svg',...portraits,NELTUD_CATALOG,'index.html','arcade.html','arena.html','arena.css','race.html','race.css','studio.html','city-polish.css','city-interface.css','place-information.json']){
    f.write('game/'+name,readFileSync(new URL(name,game),'utf8'))
  }
  for(const name of NELTUD_PREVIEWS)f.write('game/'+name,readFileSync(new URL(name,game)))
  for(const name of ['xartists-fonts.css','manrope-regular.ttf','manrope-bold.ttf','space-grotesk-bold.ttf','manrope-OFL.txt','space-grotesk-OFL.txt']){
    f.write('fonts/'+name,readFileSync(new URL('../public/fonts/'+name,import.meta.url)))
  }
  // Dependency-free artifact fixture: the separate Pages build job validates the real Vite emitter.
  f.write('game/verified-marketplace.mjs',readFileSync(new URL('../src/lib/verifiedMarketplaceBuy.mjs',import.meta.url),'utf8'))
  f.write('game/verified-daily-archive.mjs',readFileSync(new URL('../src/lib/dailyArchive.mjs',import.meta.url),'utf8'))
  f.write('game/verified-library-editorial.mjs',readFileSync(new URL('../src/lib/libraryEditorial.mjs',import.meta.url),'utf8'))
  const purpose=readFileSync(new URL('../src/experience/modulePurpose.ts',import.meta.url),'utf8')
  const declaration='export const MODULE_PURPOSE: Record<string,readonly [string,string,string,string]> ='
  assert(purpose.includes(declaration),'Editorial source declaration changed; update the dependency-free fixture')
  f.write('game/verified-module-purpose.mjs',purpose.replace(declaration,'export const MODULE_PURPOSE ='))
  // Secondary esbuild entry emitted after Vite; dependency-free fixture.
  f.write('game/realism/archives-renderer.mjs','export const fixture=true;')
  // The real post-Vite builder emits the secondary bundle. Like the Archives
  // fixture above, use a small sentinel for path-integrity tests only; all
  // source modules, stylesheet, provenance and photo bytes are actual files.
  // The full build separately proves the genuine bundled Three renderer.
  const premium=new URL('premium-bookshop/',game)
  for(const name of ['renderer.mjs','scene.mjs','visit-contract.mjs','hud.mjs','premium.css'])
    f.write('game/premium-bookshop/'+name,readFileSync(new URL(name,premium)))
  for(const name of readdirSync(new URL('premium-bookshop-assets/',premium)))
    f.write('game/premium-bookshop/premium-bookshop-assets/'+name,readFileSync(new URL('premium-bookshop-assets/'+name,premium)))
  f.write('game/premium-bookshop/premium.bundle.mjs','export const fixture=true;')
  const rigs='heritage/giza/assets/actors/'
  for(const name of ['carlos-mobile-1k.glb','carlos-original-2k.glb','LICENSE','upstream-LICENSE.md','THIRD_PARTY_NOTICES.md'])
    f.write('game/'+rigs+name,readFileSync(new URL(rigs+name,game)))


  f.write('data/art_tour_locations.json',[])
}

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'xartists-pages-integrity-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const write = (name, content) => {
    const target = join(root, name)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, typeof content === 'string' || Buffer.isBuffer(content) ? content : JSON.stringify(content))
  }
  write('build-info.json', {
    renderer: 'sites-v3', source_sha: SHA, release_version: VERSION,
    version_source: '.release-please-manifest.json', base_url: '/', public_route_count: ROUTES.length,
  })
  write('dapp-release.json', { base_path: '/', routes: ROUTES })
  const manifest = {
    'index.html': { file: 'assets/main.js', isEntry: true, imports: ['_react.js'], dynamicImports: ['src/Tro.tsx'] },
    '_react.js': { file: 'assets/react.js' },
    'src/Tro.tsx': { file: 'assets/tro.js', isDynamicEntry: true, css: ['assets/tro.css'], assets: ['assets/token.svg'] },
  }
  write('.vite/manifest.json', manifest)
  for (const name of ['main.js', 'react.js', 'tro.js', 'tro.css', 'token.svg']) write('assets/' + name, 'fixture')
  for (const route of ROUTES) write(route === '/' ? 'index.html' : route.slice(1) + '/index.html',
    '<!doctype html><script type="module" src="/assets/main.js"></script>')
  return {
    root, write, manifest,
    verify: (overrides = {}) => verifyPagesArtifact({ directory: root, expectedSha: SHA, releaseVersion: VERSION, ...overrides }),
  }
}

test('valid artifact checks core route aliases and lazy JS, CSS and image dependencies', t => {
  const f = fixture(t)
  assert.deepEqual(f.verify(), { source_sha: SHA, release_version: VERSION,
    routes_checked: ROUTES.length, assets_checked: 5, lazy_modules_checked: 1 })
})

test('a missing lazy stylesheet is rejected even when root HTML still works', t => {
  const f = fixture(t)
  rmSync(join(f.root, 'assets/tro.css'))
  assert.throws(() => f.verify(), /tro\.css/)
})

test('a missing lazy JavaScript or image file is rejected', t => {
  for (const name of ['tro.js', 'token.svg']) {
    const f = fixture(t)
    rmSync(join(f.root, 'assets', name))
    assert.throws(() => f.verify(), new RegExp(name.replace('.', '\\.')))
  }
})

test('a stale route bundle and a missing auction entry fail before upload', t => {
  const f = fixture(t)
  f.write('auction/index.html', '<script src="/assets/old-main.js"></script>')
  assert.throws(() => f.verify(), /different Vite entry: \/auction/)
  rmSync(join(f.root, 'auction/index.html'))
  assert.throws(() => f.verify(), /auction/)
})

test('a missing manifest record or traversal cannot bypass file checks', t => {
  const f = fixture(t)
  f.manifest['index.html'].dynamicImports.push('missing.tsx')
  f.write('.vite/manifest.json', f.manifest)
  assert.throws(() => f.verify(), /Missing Vite dependency/)
  f.manifest['index.html'].dynamicImports.pop()
  f.manifest['src/Tro.tsx'].css = ['assets/../../outside.css']
  f.write('.vite/manifest.json', f.manifest)
  assert.throws(() => f.verify(), /Invalid artifact path/)
})

test('stale source SHA or release version fails independently of valid assets', t => {
  const f = fixture(t)
  assert.throws(() => f.verify({ expectedSha: 'b'.repeat(40) }), /source SHA differs/)
  assert.throws(() => f.verify({ releaseVersion: '0.130.0' }), /release differs/)
})

test('CLI returns a failing process status for a broken upload directory', t => {
  const f = fixture(t)
  copyGame(f)
  f.write('release-manifest.json', { '.': VERSION })
  const script = fileURLToPath(new URL('../scripts/verify-pages-artifact.mjs', import.meta.url))
  const args = [script, '--directory', f.root, '--expected-sha', SHA,
    '--release-manifest', join(f.root, 'release-manifest.json')]
  assert.equal(JSON.parse(execFileSync(process.execPath, args, { encoding: 'utf8' })).source_sha, SHA)
  rmSync(join(f.root, 'assets/tro.css'))
  assert.throws(() => execFileSync(process.execPath, args, { stdio: 'pipe' }),
    error => error.status === 1 && /tro\.css/.test(error.stderr.toString()))
})


test('Marketplace CSS is eager in entry styles and never a lazy route stylesheet', t => {
  const f = fixture(t)
  f.manifest['index.html'].css = ['assets/main.css']
  f.manifest['index.html'].dynamicImports.push('src/pages/MarketplacePage.tsx')
  f.manifest['src/pages/MarketplacePage.tsx'] = {
    file: 'assets/market.js', isDynamicEntry: true, css: ['assets/market.css'],
  }
  f.write('assets/main.css', '.xa-marketplace-hero{color:var(--xa-text)}')
  f.write('assets/market.js', 'market page')
  f.write('assets/market.css', '.xa-marketplace-hero{color:#222}')
  f.write('.vite/manifest.json', f.manifest)
  assert.throws(() => f.verify(), /Marketplace critical CSS must be eagerly bundled/)
  f.manifest['src/pages/MarketplacePage.tsx'].css = []
  f.write('.vite/manifest.json', f.manifest)
  assert.equal(f.verify().routes_checked, ROUTES.length)
  f.write('assets/main.css', 'missing required marketplace styles')
  assert.throws(() => f.verify(), /Marketplace hero contrast styles must exist in entry CSS/)
})


test('Factory wizard CSS must travel with the entry, not a lazy route asset', t => {
  const f = fixture(t)
  f.manifest['index.html'].css = ['assets/main.css']
  f.manifest['index.html'].dynamicImports.push('src/pages/NftDistributorPage.tsx')
  f.manifest['src/pages/NftDistributorPage.tsx'] = {file:'assets/factory.js',isDynamicEntry:true,css:['assets/factory.css']}
  f.write('assets/main.css','.xa-nft-wizard .xa-factory-step{color:var(--xa-text)}')
  f.write('assets/factory.js','factory fixture')
  f.write('assets/factory.css','fixture')
  f.write('.vite/manifest.json',f.manifest)
  assert.throws(()=>f.verify(),/NFT Factory critical CSS must be eagerly bundled/)
  f.manifest['src/pages/NftDistributorPage.tsx'].css=[]
  f.write('.vite/manifest.json',f.manifest)
  assert.equal(f.verify().routes_checked,ROUTES.length)
  f.write('assets/main.css','missing wizard CSS')
  assert.throws(()=>f.verify(),/NFT Factory wizard styles must exist in entry CSS/)
})

test('standalone game is required by the production artifact gate',t=>{
 const f=fixture(t);
 assert.throws(()=>f.verify({requireGame:true}),/game/);
 copyGame(f)
 const count=f.verify({requireGame:true}).game_assets_checked;
 rmSync(join(f.root,'game/place-information.json'));
 assert.throws(()=>f.verify({requireGame:true}),/place-information\.json/);
 copyGame(f)
 rmSync(join(f.root,'game/verified-module-purpose.mjs'));
 assert.throws(()=>f.verify({requireGame:true}),/verified-module-purpose/);
 copyGame(f)
 assert(count>0);
 f.write('game/city-relics.mjs',"import './second.mjs'")
 assert.throws(()=>f.verify({requireGame:true}),/second\.mjs/)
 f.write('game/second.mjs',"import './city-relics.mjs'; import('./third.mjs')")
 assert.throws(()=>f.verify({requireGame:true}),/third\.mjs/)
 f.write('game/third.mjs','export default true')
 assert.equal(f.verify({requireGame:true}).game_assets_checked,count+2)
 rmSync(join(f.root,'game/city-world-coverage.mjs'))
 assert.throws(()=>f.verify({requireGame:true}),/city-world-coverage/)
 copyGame(f)
 rmSync(join(f.root,'game/module-host.mjs'));
 assert.throws(()=>f.verify({requireGame:true}),/module-host/);
});

test('standalone game refuses the missing canonical library catalogue module',t=>{
 const f=fixture(t);copyGame(f);
 const source=readFileSync(new URL('../src/lib/libraryEditorial.mjs',import.meta.url),'utf8');
 assert.equal(readFileSync(join(f.root,'game/verified-library-editorial.mjs'),'utf8'),source);
 assert(f.verify({requireGame:true}).game_assets_checked>0);
 rmSync(join(f.root,'game/verified-library-editorial.mjs'));
 assert.throws(()=>f.verify({requireGame:true}),/verified-library-editorial\.mjs/);
});

test('the game requires the atlas dataset and wallet route',t=>{
 const f=fixture(t)
 copyGame(f)
 rmSync(join(f.root,'data/art_tour_locations.json'))
 assert.throws(()=>f.verify({requireGame:true}),/art_tour_locations/)
 copyGame(f)
 const routes=ROUTES.filter(path=>path!=='/workspace/wallet')
 f.write('dapp-release.json',{base_path:'/',routes})
 const info=JSON.parse(readFileSync(join(f.root,'build-info.json'),'utf8'))
 f.write('build-info.json',{...info,public_route_count:routes.length})
 assert.throws(()=>f.verify({requireGame:true}),/Missing game destination: \/workspace\/wallet/)
})

test('standalone game refuses a missing Genesis character pack',t=>{const f=fixture(t);copyGame(f);rmSync(join(f.root,'game/art/genesis-npc/xa-0032.mjs'));assert.throws(()=>f.verify({requireGame:true}),/xa-0032/);});

test('standalone game refuses missing new Genesis pack, interface CSS or licensed font',t=>{const f=fixture(t);copyGame(f);rmSync(join(f.root,'game/art/genesis-npc/xa-0054.mjs'));assert.throws(()=>f.verify({requireGame:true}),/xa-0054/);copyGame(f);rmSync(join(f.root,'game/city-interface.css'));assert.throws(()=>f.verify({requireGame:true}),/city-interface/);copyGame(f);rmSync(join(f.root,'fonts/manrope-regular.ttf'));assert.throws(()=>f.verify({requireGame:true}),/manrope-regular/);});

test('standalone game refuses the missing original Archives mesh',t=>{const f=fixture(t);copyGame(f);rmSync(join(f.root,'game/city-archives-pack.mjs'));assert.throws(()=>f.verify({requireGame:true}),/city-archives-pack/);});

test('standalone game refuses missing realistic road geometry module',t=>{const f=fixture(t);copyGame(f);rmSync(join(f.root,'game/city-road-detail.mjs'));assert.throws(()=>f.verify({requireGame:true}),/city-road-detail/);});

test('standalone game refuses the missing original material gallery geometry',t=>{const f=fixture(t);copyGame(f);rmSync(join(f.root,'game/city-material-gallery.mjs'));assert.throws(()=>f.verify({requireGame:true}),/city-material-gallery/);});

test('standalone game refuses missing Archives PBR secondary renderer',t=>{const f=fixture(t);copyGame(f);rmSync(join(f.root,'game/realism/archives-renderer.mjs'));assert.throws(()=>f.verify({requireGame:true}),/archives-renderer/);});

// The real build verifier must reject missing or swapped nested previews,
// not only notice the missing import of the data-only catalogue module.
test('standalone game refuses the missing Neltud creator catalogue and any of its five authorized previews',t=>{
 const f=fixture(t),game=new URL('../public/game/',import.meta.url);copyGame(f);assert(f.verify({requireGame:true}).game_assets_checked>0);
 rmSync(join(f.root,'game',NELTUD_CATALOG));assert.throws(()=>f.verify({requireGame:true}),/neltud-catalog-v1/);
 f.write('game/'+NELTUD_CATALOG,readFileSync(new URL(NELTUD_CATALOG,game),'utf8'));
 for(const name of NELTUD_PREVIEWS){rmSync(join(f.root,'game',name));assert.throws(()=>f.verify({requireGame:true}),new RegExp(name.split('/').at(-1).replace('.', '\\.')));f.write('game/'+name,readFileSync(new URL(name,game)))}
 assert(f.verify({requireGame:true}).game_assets_checked>0);
});

test('standalone game verifies Neltud preview SHA, exact NFT path and data-only export without evaluating JS',t=>{
 const f=fixture(t),game=new URL('../public/game/',import.meta.url);copyGame(f);
 const name=NELTUD_PREVIEWS[0],bytes=readFileSync(new URL(name,game));const damaged=Buffer.from(bytes);damaged[damaged.length-8]^=1;
 f.write('game/'+name,damaged);assert.throws(()=>f.verify({requireGame:true}),/Neltud preview SHA-256 mismatch: NFTUDURI-2990b6-87/);f.write('game/'+name,bytes);
 const source=readFileSync(new URL(NELTUD_CATALOG,game),'utf8'),m=JSON.parse(source.slice(source.indexOf('export default ')+15).trim().slice(0,-1)),local=m.fields.indexOf('localThumbnail'),sha=m.fields.indexOf('localThumbnailSha256');
 const row=m.rows.find(r=>r[local]==='./'+name),original=[row[local],row[sha]];
 const write=()=>f.write('game/'+NELTUD_CATALOG,'export default '+JSON.stringify(m)+';');
 row[local]='./'+NELTUD_PREVIEWS[1];write();assert.throws(()=>f.verify({requireGame:true}),/Invalid Neltud preview binding: NFTUDURI-2990b6-87/);
 row[local]='';row[sha]='';write();assert.throws(()=>f.verify({requireGame:true}),/Missing authorized Neltud preview reference: NFTUDURI-2990b6-87/);
 row[local]=original[0];row[sha]=original[1];write();assert(f.verify({requireGame:true}).game_assets_checked>0);
 f.write('game/'+NELTUD_CATALOG,source+'throw new Error("must not execute");');assert.throws(()=>f.verify({requireGame:true}),/Invalid Neltud catalogue data-only export/);
});

test('premium bookshop renderer, source stylesheet, provenance and exact textures are required',t=>{
 const f=fixture(t);copyGame(f);assert(f.verify({requireGame:true}).game_assets_checked>0);
 for(const name of ['premium.bundle.mjs','premium.css','premium-bookshop-assets/asset-provenance.json']){
  rmSync(join(f.root,'game/premium-bookshop',name));assert.throws(()=>f.verify({requireGame:true}),new RegExp(name.split('/').at(-1).replace('.', '\\.'),'i'));copyGame(f);
 }
 const path='game/premium-bookshop/premium-bookshop-assets/wood_table_001-Diffuse.jpg',bytes=readFileSync(join(f.root,path));
 bytes[50]^=1;f.write(path,bytes);assert.throws(()=>f.verify({requireGame:true}),/Premium bookshop asset SHA-256 mismatch/);
 copyGame(f);f.write(path,Buffer.alloc(10));assert.throws(()=>f.verify({requireGame:true}),/Premium bookshop asset byte count mismatch/);
});

test('verified premium actor GLBs and both rights notices remain required by artifact gate',t=>{
 const f=fixture(t);copyGame(f);assert(f.verify({requireGame:true}).game_assets_checked>0);
 const actor='game/heritage/giza/assets/actors/carlos-mobile-1k.glb',bytes=readFileSync(join(f.root,actor));bytes[100]^=1;f.write(actor,bytes);
 assert.throws(()=>f.verify({requireGame:true}),/Premium actor SHA-256 mismatch: mobile/);copyGame(f);
 rmSync(join(f.root,'game/heritage/giza/assets/actors/upstream-LICENSE.md'));assert.throws(()=>f.verify({requireGame:true}),/upstream-LICENSE/);
});

test('refined book pages and new rough wood scan are required exact assets',t=>{
 const f=fixture(t);copyGame(f);assert(f.verify({requireGame:true}).game_assets_checked>0);
 const rel='game/premium-bookshop/premium-bookshop-assets/atlas-page-left.jpg';rmSync(join(f.root,rel));assert.throws(()=>f.verify({requireGame:true}),/atlas-page-left/);copyGame(f);
 const wood='game/premium-bookshop/premium-bookshop-assets/rough_wood-Rough.jpg',bytes=readFileSync(join(f.root,wood));bytes[99]^=1;f.write(wood,bytes);assert.throws(()=>f.verify({requireGame:true}),/Premium bookshop asset SHA-256 mismatch/);
});

test('licensed foreground models, source metadata, textures and deterministic dirt LOD are exact required bytes',t=>{
 const f=fixture(t);copyGame(f);assert(f.verify({requireGame:true}).game_assets_checked>0);
 const prefix='game/premium-bookshop/premium-bookshop-assets/';
 for(const name of ['modern_arm_chair_01.gltf','potted_plant_02-dirt-mobile.json','wood_floor-Diffuse.jpg','oak_wood_planks-Rough.jpg']){
  const rel=prefix+name,bytes=readFileSync(join(f.root,rel));rmSync(join(f.root,rel));assert.throws(()=>f.verify({requireGame:true}),new RegExp(name.replace('.', '\\.')));f.write(rel,bytes);
 }
 const rel=prefix+'potted_plant_02-dirt-mobile.bin',bytes=readFileSync(join(f.root,rel)),damaged=Buffer.from(bytes);damaged[damaged.length-5]^=1;f.write(rel,damaged);assert.throws(()=>f.verify({requireGame:true}),/Premium bookshop asset SHA-256 mismatch/);f.write(rel,bytes);
 const chair=prefix+'modern_arm_chair_01.bin';f.write(chair,Buffer.alloc(10));assert.throws(()=>f.verify({requireGame:true}),/Premium bookshop asset byte count mismatch/);
});
