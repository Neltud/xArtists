import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, realpathSync, statSync, existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { PREMIUM_BOOKSHOP_ASSET_MANIFEST } from '../public/game/premium-bookshop/scene.mjs'
// Read the trusted checked-out static contract, not uploaded JS and not the
// Three-dependent runtime. Keep production artifact verification dependency-free.
const actorRuntimeSource=readFileSync(new URL('../public/game/heritage/giza/actor-runtime.mjs',import.meta.url),'utf8')
function checkedActorContract(mode){
 const m=new RegExp(mode+":makeContract\\('([a-z0-9-]+\\.glb)',([0-9]+),'([a-f0-9]{64})'").exec(actorRuntimeSource)
 assert(m&&m[1]===(mode==='mobile'?'carlos-mobile-1k.glb':'carlos-original-2k.glb'),'Invalid checked-out actor contract: '+mode)
 return {filename:m[1],bytes:Number(m[2]),sha256:m[3]}
}

const BASE = '/'
const REQUIRED_ROUTES = ['/', '/marketplace', '/auction', '/tro/sale', '/finance/tro/sale', '/offres', '/offers', '/create/studio', '/create/nft-factory']
const NELTUD_CATALOG='art/neltud-catalog-v1.mjs'
// Preserve the five already verified, artist-authorized catalogue previews.
// A future catalogue may add more; each additional local reference must
// satisfy exactly the same NFT binding and digest check.
const NELTUD_REQUIRED_PREVIEWS=['87','91','96','97','98'].map(n=>'NFTUDURI-2990b6-'+n)
function verifyNeltudPreviews(file,checked){
  const path=file('game/'+NELTUD_CATALOG)
  assert(statSync(path).size<=1024*1024,'Neltud catalogue exceeds static manifest budget')
  // The committed module is a data-only JSON export. Parse JSON, never
  // import/evaluate arbitrary JavaScript from an upload artifact.
  const source=readFileSync(path,'utf8'),match=source.match(/^\s*(?:\/\/[^\r\n]*\r?\n\s*)*export default (\{[\s\S]*\});\s*$/)
  assert(match,'Invalid Neltud catalogue data-only export')
  const m=JSON.parse(match[1]);
  assert(m?.schema==='xartists-neltud-exhibits/v1'&&m.wallet==='erd1mmh2j5y8esv2tmmyeau3hr4xa2u2te3zc3j9wumn3v5vm8uvsczqnucj5l'&&m.username==='neltud.elrond'&&Array.isArray(m.fields)&&new Set(m.fields).size===m.fields.length&&Array.isArray(m.collections)&&Array.isArray(m.rows)&&m.rows.length===m.count&&m.rows.length<=10000,'Invalid Neltud catalogue identity')
  const fields=['collectionIndex','nonce','artistEvidence','localThumbnail','localThumbnailSha256','fileType']
  const index=Object.fromEntries(fields.map(k=>[k,m.fields.indexOf(k)]))
  assert(Object.values(index).every(i=>i>=0),'Missing Neltud preview manifest fields')
  const found=new Set()
  for(const row of m.rows){
    assert(Array.isArray(row)&&row.length===m.fields.length,'Invalid Neltud catalogue row')
    const local=row[index.localThumbnail],sha=row[index.localThumbnailSha256]
    if(local===''&&sha==='')continue
    const collection=m.collections[row[index.collectionIndex]]?.[0],nonce=row[index.nonce]
    assert(typeof collection==='string'&&/^[A-Z0-9]{3,20}-[a-f0-9]{6}$/.test(collection)&&Number.isSafeInteger(nonce)&&nonce>0,'Invalid Neltud preview token')
    const suffix=nonce.toString(16),id=collection+'-'+(suffix.length%2?'0'+suffix:suffix)
    const name='art/neltud/'+id+'.jpg'
    assert(local==='./'+name&&typeof sha==='string'&&/^[a-f0-9]{64}$/.test(sha)&&['declared-nelson','catalogued-nelson'].includes(row[index.artistEvidence])&&/^image\/(?:jpeg|png)$/.test(row[index.fileType])&&!found.has(id),'Invalid Neltud preview binding: '+id)
    const image=file('game/'+name)
    assert(statSync(image).size<=512*1024,'Neltud preview exceeds thumbnail budget: '+id)
    const bytes=readFileSync(image)
    assert(bytes.length>3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255,'Invalid Neltud JPEG preview: '+id)
    assert.equal(createHash('sha256').update(bytes).digest('hex'),sha,'Neltud preview SHA-256 mismatch: '+id)
    found.add(id);checked.add(name)
  }
  for(const id of NELTUD_REQUIRED_PREVIEWS)assert(found.has(id),'Missing authorized Neltud preview reference: '+id)
}

/** Verify the final upload directory, including Vite's lazy JS/CSS dependency graph. */
export function verifyPagesArtifact({ directory, expectedSha, releaseVersion, requireGame = false }) {
  assert.match(expectedSha, /^[a-f0-9]{40}$/, 'Expected source SHA must be a full commit')
  assert.match(releaseVersion, /^\d+\.\d+\.\d+$/, 'Expected release must come from the root manifest')
  const root = realpathSync(directory)
  const file = name => {
    assert(typeof name === 'string' && name.length > 0 && !name.includes('\\') &&
      !name.startsWith('/') && !/[?#\0]/.test(name) &&
      !name.split('/').some(part => !part || part === '.' || part === '..'), `Invalid artifact path: ${name}`)
    const target = resolve(root, name)
    assert(realpathSync(target).startsWith(root + sep), `File escapes artifact directory: ${name}`)
    const info = statSync(target)
    assert(info.isFile() && info.size > 0, `Missing or empty artifact file: ${name}`)
    return target
  }
  const json = name => JSON.parse(readFileSync(file(name), 'utf8'))
  const info = json('build-info.json')
  assert.equal(info.renderer, 'sites-v3', 'Wrong renderer')
  assert.equal(info.source_sha, expectedSha, 'Artifact source SHA differs from checked-out commit')
  assert.equal(info.release_version, releaseVersion, 'Artifact release differs from root manifest')
  assert.equal(info.version_source, '.release-please-manifest.json', 'Wrong release version source')
  assert.equal(info.base_url, BASE, 'Wrong build base URL')

  const release = json('dapp-release.json')
  assert.equal(release.base_path, BASE, 'Wrong route base path')
  assert(Array.isArray(release.routes) && release.routes.length > 0, 'Missing public routes')
  assert.equal(new Set(release.routes).size, release.routes.length, 'Duplicate public routes')
  assert.equal(info.public_route_count, release.routes.length, 'Stamp and public route count differ')
  for (const route of REQUIRED_ROUTES) assert(release.routes.includes(route), `Missing core public route: ${route}`)

  const manifest = json('.vite/manifest.json')
  assert(manifest && typeof manifest === 'object' && !Array.isArray(manifest), 'Invalid Vite manifest')
  const entry = manifest['index.html']
  assert(entry?.isEntry === true && typeof entry.file === 'string', 'Missing Vite HTML entry')
  const assets = new Set()
  const asset = name => {
    assert(typeof name === 'string' && name.startsWith('assets/'), `Wrong Vite asset base: ${name}`)
    file(name)
    assets.add(name)
  }
  let lazyModules = 0
  for (const [key, chunk] of Object.entries(manifest)) {
    assert(chunk && typeof chunk === 'object' && !Array.isArray(chunk), `Invalid Vite record: ${key}`)
    asset(chunk.file)
    for (const field of ['css', 'assets', 'imports', 'dynamicImports']) {
      assert(chunk[field] === undefined || Array.isArray(chunk[field]), `Invalid ${field} in ${key}`)
    }
    for (const name of [...(chunk.css || []), ...(chunk.assets || [])]) asset(name)
    for (const dependency of [...(chunk.imports || []), ...(chunk.dynamicImports || [])]) {
      assert(Object.hasOwn(manifest, dependency), `Missing Vite dependency ${dependency} from ${key}`)
    }
    if (chunk.isDynamicEntry) lazyModules++
  }

  // Marketplace is a lazy route, but its critical contrast styles must be
  // loaded with the HTML entry, not fetched later as a second CSS chunk.
  // This avoids CSS-preload failures during a Pages release transition.
  const market = manifest['src/pages/MarketplacePage.tsx']
  if (market?.isDynamicEntry) {
    assert.equal((market.css || []).length, 0,
      'Marketplace critical CSS must be eagerly bundled, not a lazy CSS chunk')
    assert((entry.css || []).some(name =>
      readFileSync(file(name), 'utf8').includes('.xa-marketplace-hero')),
      'Marketplace hero contrast styles must exist in entry CSS')
  }

  // Factory uses the same eager-style contract as Marketplace.
  const factory = manifest['src/pages/NftDistributorPage.tsx']
  if (factory?.isDynamicEntry) {
    assert.equal((factory.css || []).length, 0,
      'NFT Factory critical CSS must be eagerly bundled')
    assert((entry.css || []).some(name =>
      readFileSync(file(name), 'utf8').includes('.xa-nft-wizard .xa-factory-step')),
      'NFT Factory wizard styles must exist in entry CSS')
  }

  for (const route of release.routes) {
    assert(typeof route === 'string' && /^\/(?:[a-z0-9_-]+\/?)*$/i.test(route), `Invalid public route: ${route}`)
    const name = route === '/' ? 'index.html' : route.replace(/^\/|\/$/g, '') + '/index.html'
    const html = readFileSync(file(name), 'utf8')
    assert(html.includes(BASE + entry.file), `Route references a different Vite entry: ${route}`)
    for (const match of html.matchAll(/\b(?:src|href)\s*=\s*(["'])([^"']+)\1/g)) {
      if (match[2].startsWith(BASE + 'assets/')) asset(match[2].slice(BASE.length))
    }
  }
  const gameFiles=['art/blason-tuduri.svg','index.html','arcade.html','arena.html','arena.css','arena-ui.mjs','arena-match.mjs','arena-proof.mjs','arena-render.mjs','race.html','race.css','race-ui.mjs','race-simulation.mjs','race-render.mjs','studio.html','city.mjs','city-map.mjs','city-life.mjs','city-motion.mjs','city-visuals.mjs','spatial-screen.mjs','city-art.mjs','city-performance.mjs','city-joystick.mjs','module-host.mjs','room.mjs','ai-architect.mjs','city-camera.mjs','city-character.mjs','city-inspection.mjs','city-interior-design.mjs','city-museum-architecture.mjs','city-museum-world.mjs','city-place-info.mjs','place-information.json','city-silver-moon.mjs','city-museum-doors.mjs','city-assets.mjs','city-polish.css','city-interface.css','city-market.mjs','city-market-screen.mjs','city-rooms.mjs','city-treasure.mjs','city-art-wall.mjs','city-neltud-exhibits.mjs',NELTUD_CATALOG,'city-luxury.mjs','city-signature.mjs','city-stadium-place.mjs','city-signature-rig.mjs','city-signature-stairs.mjs','verified-marketplace.mjs'];
  const checkedGameFiles=new Set(gameFiles)
  if(requireGame){
    for(const name of gameFiles)file('game/'+name);
    const game=readFileSync(file('game/index.html'),'utf8');
    assert(game.includes('src="./city.mjs"'),'Standalone game entrypoint is missing');
    assert(game.includes('id="serviceFrame"'),'Immersive terminal is missing');
    for(const route of ['/workspace/wallet','/explore/daily','/explore/tours']){
      assert(release.routes.includes(route), 'Missing game destination: '+route)
    }
    file('data/art_tour_locations.json')
    for(const name of ['xartists-fonts.css','manrope-regular.ttf','manrope-bold.ttf','space-grotesk-bold.ttf','manrope-OFL.txt','space-grotesk-OFL.txt'])file('fonts/'+name)
    for(const match of game.matchAll(/<script\b[^>]*\bsrc=["']\.\/([\w./-]+\.mjs)["']/g)){
      checkedGameFiles.add(match[1])
    }
    // Set iteration visits newly discovered modules once, even with circular imports.
    for(const name of checkedGameFiles){
      if(!name.endsWith('.mjs'))continue
      const source=readFileSync(file('game/'+name),'utf8')
      const folder=name.slice(0,name.lastIndexOf('/')+1)
      for(const match of source.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)['"]\.\/([\w./-]+\.mjs)['"]/g)){
        checkedGameFiles.add(folder+match[1])
      }
    }
    // A real generated lazy renderer plus all exact verified authored/CC0
    // materials. Read artifact bytes as data; do not evaluate upload code.
    const bookshop='premium-bookshop/';
    for(const name of ['premium.bundle.mjs','renderer.mjs','scene.mjs','visit-contract.mjs','hud.mjs','premium.css','premium-bookshop-assets/asset-provenance.json']){
      file('game/'+bookshop+name);checkedGameFiles.add(bookshop+name);
    }
    assert.equal(Object.keys(PREMIUM_BOOKSHOP_ASSET_MANIFEST).length,46,'Premium bookshop exact material and model inventory changed');
    for(const [name,[sha,size]] of Object.entries(PREMIUM_BOOKSHOP_ASSET_MANIFEST)){
      assert(/^[a-z0-9_-]+\.jpg$/i.test(name)||/^(modern_arm_chair_01|potted_plant_02)\.(gltf|bin)$/.test(name)||/^potted_plant_02-dirt-mobile\.(json|bin)$/.test(name),'Invalid premium bookshop manifest path');
      const rel=bookshop+'premium-bookshop-assets/'+name,bytes=readFileSync(file('game/'+rel));
      assert.equal(bytes.length,size,'Premium bookshop asset byte count mismatch: '+name);
      assert.equal(createHash('sha256').update(bytes).digest('hex'),sha,'Premium bookshop asset SHA-256 mismatch: '+name);
      checkedGameFiles.add(rel);
    }
    // Shared Giza actor original and mobile exact self-contained GLBs. These
    // are not new third-party downloads, and both MIT notices remain local.
    const rigs='heritage/giza/assets/actors/';
    for(const mode of ['mobile','desktop']){
      const c=checkedActorContract(mode),name=rigs+c.filename,bytes=readFileSync(file('game/'+name));
      assert.equal(bytes.length,c.bytes,'Premium actor byte count mismatch: '+mode);
      assert.equal(createHash('sha256').update(bytes).digest('hex'),c.sha256,'Premium actor SHA-256 mismatch: '+mode);
      checkedGameFiles.add(name);
    }
    for(const name of ['LICENSE','upstream-LICENSE.md','THIRD_PARTY_NOTICES.md']){file('game/'+rigs+name);checkedGameFiles.add(rigs+name);}
    verifyNeltudPreviews(file,checkedGameFiles);
    const engine=readFileSync(file('game/city.mjs'),'utf8');
    for(const dependency of ['city-map.mjs','city-life.mjs','city-motion.mjs','city-visuals.mjs','spatial-screen.mjs','city-art.mjs','city-performance.mjs','city-joystick.mjs','module-host.mjs','city-place-info.mjs'])assert(engine.includes('./'+dependency),'Missing game engine import: '+dependency);
  }
  return {
    ...(requireGame?{game_assets_checked:checkedGameFiles.size}:{}),
    source_sha: info.source_sha, release_version: info.release_version,
    routes_checked: release.routes.length, assets_checked: assets.size, lazy_modules_checked: lazyModules,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const options = {}
    for (let i = 2; i < process.argv.length; i += 2) {
      const key = process.argv[i]
      assert(['--directory', '--expected-sha', '--release-manifest'].includes(key) && process.argv[i + 1], `Invalid argument: ${key}`)
      options[key] = process.argv[i + 1]
    }
    const version = JSON.parse(readFileSync(options['--release-manifest'], 'utf8'))['.']
    assert(typeof version === 'string' && /^\d+\.\d+\.\d+$/.test(version), 'Invalid root release version')
    console.log(JSON.stringify(verifyPagesArtifact({
      directory: options['--directory'], expectedSha: options['--expected-sha'], releaseVersion: version,
      requireGame: existsSync(new URL('../public/game/module-host.mjs', import.meta.url)),
    }), null, 2))
  } catch (error) {
    console.error('Pages artifact verification failed: ' + error.message)
    process.exitCode = 1
  }
}
