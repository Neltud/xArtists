import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { verifyPagesArtifact } from '../scripts/verify-pages-artifact.mjs'

const SHA = 'a'.repeat(40)
const VERSION = '0.129.1'
const ROUTES = ['/', '/auction', '/marketplace', '/tro/sale', '/finance/tro/sale', '/offres', '/offers', '/create/studio', '/create/nft-factory']

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'xartists-pages-integrity-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const write = (name, content) => {
    const target = join(root, name)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, typeof content === 'string' ? content : JSON.stringify(content))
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
    routes_checked: 9, assets_checked: 5, lazy_modules_checked: 1 })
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
  for(const name of ['art/blason-tuduri.svg','index.html','arcade.html','studio.html','city.mjs','city-map.mjs','city-life.mjs','city-motion.mjs','city-visuals.mjs','spatial-screen.mjs','city-art.mjs','city-performance.mjs','city-joystick.mjs','module-host.mjs','room.mjs','ai-architect.mjs','city-camera.mjs','city-character.mjs','city-inspection.mjs','city-interior-design.mjs','city-museum-architecture.mjs','city-museum-world.mjs','city-silver-moon.mjs','city-museum-doors.mjs','city-assets.mjs','city-polish.css','city-market.mjs','city-market-screen.mjs','city-rooms.mjs','city-treasure.mjs','city-art-wall.mjs','city-luxury.mjs','city-signature.mjs','city-signature-rig.mjs','city-signature-stairs.mjs','verified-marketplace.mjs'])f.write('game/'+name,readFileSync(new URL(name==='verified-marketplace.mjs'?'../src/lib/verifiedMarketplaceBuy.mjs':'../public/game/'+name,import.meta.url),'utf8'))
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
 const files=['art/blason-tuduri.svg','index.html','arcade.html','studio.html','city.mjs','city-map.mjs','city-life.mjs','city-motion.mjs','city-visuals.mjs','spatial-screen.mjs','city-art.mjs','city-performance.mjs','city-joystick.mjs','module-host.mjs','room.mjs','ai-architect.mjs','city-camera.mjs','city-character.mjs','city-inspection.mjs','city-interior-design.mjs','city-museum-architecture.mjs','city-museum-world.mjs','city-silver-moon.mjs','city-museum-doors.mjs','city-assets.mjs','city-polish.css','city-market.mjs','city-market-screen.mjs','city-rooms.mjs','city-treasure.mjs','city-art-wall.mjs','city-luxury.mjs','city-signature.mjs','city-signature-rig.mjs','city-signature-stairs.mjs','verified-marketplace.mjs'];
 assert.throws(()=>f.verify({requireGame:true}),/game/);
 for(const name of files)f.write('game/'+name,readFileSync(new URL(name==='verified-marketplace.mjs'?'../src/lib/verifiedMarketplaceBuy.mjs':'../public/game/'+name,import.meta.url),'utf8'));
 assert.equal(f.verify({requireGame:true}).game_assets_checked,files.length);
 rmSync(join(f.root,'game/module-host.mjs'));
 assert.throws(()=>f.verify({requireGame:true}),/module-host/);
});
