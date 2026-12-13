import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import vm from 'node:vm'
import { loadSource, frontend } from './load-source.mjs'
import { fallbackHtml, publicRoutes, publicAvailabilityPlugin, commercialSeoHtml } from '../scripts/publicAvailability.mjs'

test('commercial /offres and /offers static HTML have truthful crawler-readable SEO and social cards', () => {
  const template = '<html><head><title>Generic xArtists</title><meta name="description" content="generic" /><meta property="og:title" content="generic" /><meta property="og:url" content="https://xartists.art/" /><link rel="canonical" href="https://xartists.art/" /></head><body>sites-v3-release</body></html>'
  const fr = commercialSeoHtml(template, '/offres')
  const en = commercialSeoHtml(template, '/offers')
  for (const html of [fr, en]) {
    assert.match(html, /https:\/\/xartists\.art\/offres\//)
    assert.match(html, /name="robots" content="index, follow"/)
    assert.match(html, /property="og:description"/)
    assert.match(html, /name="twitter:description"/)
    assert.doesNotMatch(html, /content="generic"/)
    assert.doesNotMatch(html, /<title>Generic xArtists<\/title>/)
    assert.doesNotMatch(html, /checkout enabled|public sales live|guaranteed returns/i)
    assert.equal((html.match(/rel="canonical"/g) || []).length, 1)
    assert.equal((html.match(/name="description"/g) || []).length, 1)
  }
  assert.match(fr, /<title>xArtists Offres/)
  assert.match(fr, /paiement et mint NFT non activés/)
  assert.match(en, /<title>xArtists Offers/)
  assert.match(en, /public payment and Genesis NFT minting are not yet available/)
  assert.equal(commercialSeoHtml(template, '/museum'), template)
})

test('Pages and legacy hash links restore the destination, query and fragment without leaving the app', () => {
  const { restoredPublicUrl, normalizePublicPath } = loadSource('src/lib/publicRoutes.ts')
  assert.equal(normalizePublicPath('/app/'), '/app')
  assert.equal(normalizePublicPath('/workspace/wallet/'), '/workspace/wallet')
  assert.equal(normalizePublicPath('/'), '/')
  const origin = 'https://example.com', base = '/xArtists/'
  const original = '/xArtists/explore/artwork/XAR-abc-01?lang=fr&label=%C3%A9#details'
  assert.equal(restoredPublicUrl(`${origin}${base}?_xa_route=${encodeURIComponent(original)}`, base), original)
  assert.equal(restoredPublicUrl(`${origin}${base}?lang=en#/wallet?tab=nft#items`, base), '/xArtists/wallet?tab=nft&lang=en#items')
  assert.equal(restoredPublicUrl(`${origin}${base}#/explore/museum`, base), '/xArtists/explore/museum')
  assert.equal(restoredPublicUrl(`${origin}${base}workspace/wallet`, base), null)
  for (const target of ['https://evil.example/xArtists/', '//evil.example/xArtists/', '/xArtists-evil/app', '/xArtists/../other/', '/xArtists/assets/private.js', 'javascript:alert(1)']) {
    assert.equal(restoredPublicUrl(`${origin}${base}?_xa_route=${encodeURIComponent(target)}`, base), null, target)
  }
})

test('the emitted 404 redirect round-trips an artwork URL including wallet callback parameters', () => {
  const location = { pathname: '/xArtists/explore/artwork/XAR-01', search: '?lang=fr&address=erd1fixture', hash: '#details', replace(value) { this.replacement = value } }
  vm.runInNewContext(fallbackHtml('/xArtists/').match(/<script>([\s\S]+)<\/script>/)[1], { location })
  const redirected = new URL(location.replacement, 'https://example.com')
  assert.equal(redirected.pathname, '/xArtists/')
  assert.equal(redirected.searchParams.get('_xa_route'), location.pathname + location.search + location.hash)
})

test('every canonical route and alias is emitted as real HTML, including mobile entry points', async () => {
  const routes = publicRoutes(await fs.readFile(path.join(frontend, 'src/experience/modules.ts'), 'utf8'))
  for (const required of ['/app', '/install', '/mobile', '/workspace/wallet', '/wallet', '/explore/museum', '/museum', '/maison', '/offres', '/offers', '/packs/pulse', '/packs/yield', '/packs/sentinel', '/intelligence/agents/pulse', '/intelligence/agents/yield', '/intelligence/agents/sentinel']) assert(routes.includes(required), required)
  assert.equal(new Set(routes).size, routes.length)
  const runtime = path.join(frontend, '.sites-runtime')
  await fs.mkdir(runtime, { recursive: true })
  const root = await fs.mkdtemp(path.join(runtime, 'availability-'))
  try {
    await fs.mkdir(path.join(root, 'src/experience'), { recursive: true })
    await fs.writeFile(path.join(root, 'src/experience/modules.ts'), "module('wallet','/workspace/wallet',['/wallet'])")
    await fs.mkdir(path.join(root, 'dist'))
    const html = '<html><head><title>Generic xArtists</title><meta name="description" content="generic" /></head><body>sites-v3-release</body></html>'
    await fs.writeFile(path.join(root, 'dist/index.html'), html)
    const plugin = publicAvailabilityPlugin()
    plugin.configResolved({ root, build: { outDir: 'dist' }, base: '/xArtists/', env: { VITE_LIA_LIVE_TRADING: '0' } })
    await plugin.closeBundle()
    assert.equal(await fs.readFile(path.join(root, 'dist/workspace/wallet/index.html'), 'utf8'), html)
    assert.equal(await fs.readFile(path.join(root, 'dist/wallet/index.html'), 'utf8'), html)
    assert.match(await fs.readFile(path.join(root, 'dist/offres/index.html'), 'utf8'), /<title>xArtists Offres/)
    assert.match(await fs.readFile(path.join(root, 'dist/offers/index.html'), 'utf8'), /<title>xArtists Offers/)
    for (const pack of ['pulse', 'yield', 'sentinel']) {
      for (const prefix of ['packs', 'intelligence/agents']) {
        assert.equal(await fs.readFile(path.join(root, 'dist', prefix, pack, 'index.html'), 'utf8'), html)
      }
    }
    assert((await fs.readFile(path.join(root, 'dist/404.html'), 'utf8')).includes('_xa_route'))
    assert.equal(JSON.parse(await fs.readFile(path.join(root, 'dist/dapp-release.json'), 'utf8')).lia_live_trading, false)
  } finally { await fs.rm(root, { recursive: true, force: true }) }
})

test('Vite CSS/JS preload errors ask for explicit full reload, not a React-only retry', async () => {
  const { needsFreshBundle } = loadSource('src/lib/routeChunkRecovery.ts')
  for (const message of [
    'Unable to preload CSS for /xArtists/assets/TroCrosschainPage-B21Qc--r.css',
    'Unable to preload JS for /xArtists/assets/OldPage-aaaa.js',
    'Failed to fetch dynamically imported module: https://xartists.art/assets/OldPage.js',
    'Loading chunk 17 failed',
    'Importing a module script failed.',
    'ChunkLoadError: Loading chunk 12 failed.',
  ]) {
    assert.equal(needsFreshBundle(message), true, message)
  }
  for (const message of ['Network error', 'Invalid React child', null, {}, 'Invalid session', '']) {
    assert.equal(needsFreshBundle(message), false, String(message))
  }
  const boundary = await fs.readFile(path.join(frontend, 'src/components/RouteErrorBoundary.tsx'), 'utf8')
  assert.match(boundary, /needsFreshBundle\(msg\)/)
  assert.match(boundary, /window\.location\.reload\(\)/)
  assert.match(boundary, /onClick=\{this\.retry\}/)
})

test('PWA manifest declares real icon assets (SVG + PNG) and keeps shortcuts inside its scope', async () => {
  const manifest = JSON.parse(await fs.readFile(path.join(frontend, 'public/manifest.webmanifest'), 'utf8'))
  assert.equal(manifest.id, '/')
  assert.equal(manifest.start_url, manifest.scope)
  for (const icon of manifest.icons) {
    const filePath = path.join(frontend, 'public', new URL(icon.src,'https://xartists.art').pathname.slice(1))
    const bytes = await fs.readFile(filePath)
    const isSvg = icon.type === 'image/svg+xml' || String(icon.src).endsWith('.svg')
    if (isSvg) {
      assert.equal(icon.sizes, 'any', `SVG icon ${icon.src} must declare sizes any`)
      assert.match(bytes.toString('utf8'), /^\s*<svg[\s>]/i, `SVG icon ${icon.src} must start with <svg`)
      assert.ok(bytes.length > 40, `SVG icon ${icon.src} looks empty`)
    } else {
      assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `PNG signature for ${icon.src}`)
      assert.equal(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`, icon.sizes, `PNG dimensions for ${icon.src}`)
    }
  }
  for (const shortcut of manifest.shortcuts) assert(shortcut.url.startsWith(manifest.scope))
  const apple = await fs.readFile(path.join(frontend, 'public/icons/apple-touch-icon.png'))
  assert.equal(apple.readUInt32BE(16), 180)
  const metadataIcon = await fs.readFile(path.join(frontend, 'public/xartists-logo.png'))
  assert.equal(metadataIcon.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
})

test('favicon and apple-touch-icon match the formats actually served', async () => {
  const html = await fs.readFile(path.join(frontend, 'index.html'), 'utf8')
  assert.match(html, /rel="icon" type="image\/svg\+xml" href="\/brands\/xartists-dimension\.svg"/)
  assert.match(html, /rel="apple-touch-icon" sizes="180x180" href="\/icons\/apple-touch-icon\.png\?v=x-dimension"/)
  const favicon = await fs.readFile(path.join(frontend, 'public/brands/xartists-dimension.svg'))
  assert.match(favicon.toString('utf8'), /^\s*<svg[\s>]/i)
  const apple = await fs.readFile(path.join(frontend, 'public/icons/apple-touch-icon.png'))
  assert.equal(apple.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.equal(apple.readUInt32BE(16), 180)
  assert.equal(apple.readUInt32BE(20), 180)
})

test('an install prompt survives navigation, is used once, and is not reported installed before appinstalled', async () => {
  const previousWindow = globalThis.window
  const window = new EventTarget()
  window.matchMedia = () => ({ matches: false, addEventListener() {} })
  globalThis.window = window
  try {
    const install = loadSource('src/pwa/installPrompt.ts')
    install.watchInstallPrompt(); install.watchInstallPrompt()
    let calls = 0
    const event = new Event('beforeinstallprompt', { cancelable: true })
    event.prompt = async () => { calls++ }
    event.userChoice = Promise.resolve({ outcome: 'accepted' })
    window.dispatchEvent(event)
    assert(event.defaultPrevented)
    assert.equal(install.getInstallStatus(), 'ready')
    let notifications = 0
    const unsubscribe = install.subscribeInstall(() => { notifications++ })
    await Promise.all([install.installDapp(), install.installDapp()])
    assert.equal(calls, 1)
    assert.equal(install.getInstallStatus(), 'unavailable')
    window.dispatchEvent(new Event('appinstalled'))
    assert.equal(install.getInstallStatus(), 'installed')
    assert.equal(notifications, 2)
    unsubscribe()
  } finally { globalThis.window = previousWindow }
})

async function serviceWorker() {
  const handlers = {}, cached = [], removed = []
  const context = {
    URL, Response,
    self: { location: { href: 'https://example.com/xArtists/service-worker.js' }, clients: { claim: async () => {} }, addEventListener: (name, handler) => { handlers[name] = handler } },
    caches: { open: async () => ({ addAll: async () => {}, put: async (request) => { cached.push(request.url) } }), keys: async () => ['xartists-shell-v10', 'unrelated-app-cache'], delete: async key => { removed.push(key) }, match: async () => undefined },
    fetch: async () => { throw Error('offline') },
  }
  vm.runInNewContext(await fs.readFile(path.join(frontend, 'public/service-worker.js'), 'utf8'), context)
  const request = (pathname, extra = {}) => ({ url: 'https://example.com' + pathname, method: 'GET', mode: 'cors', destination: '', ...extra })
  const send = async request => {
    let response
    const pending = []
    handlers.fetch({ request, respondWith: promise => { response = promise }, waitUntil: promise => pending.push(promise) })
    const result = await response
    await Promise.all(pending)
    return result
  }
  return { handlers, context, cached, removed, request, send }
}

test('service worker leaves wallets, payments, prices and other apps on the network', async () => {
  const sw = await serviceWorker()
  for (const path of ['/xArtists/api/paybox/orders', '/xArtists/data/prices.json', '/xArtists/build-info.json', '/xArtists/dapp-release.json', '/another-app/assets/main.js']) {
    assert.equal(await sw.send(sw.request(path)), undefined, path)
  }
  assert.equal(await sw.send(sw.request('/xArtists/api/orders', { method: 'POST' })), undefined)
  assert.deepEqual(sw.cached, [])
  const pending = []
  sw.handlers.activate({ waitUntil: promise => pending.push(promise) })
  await Promise.all(pending)
  assert.deepEqual(sw.removed, ['xartists-shell-v10'])
})

test('missing JS never receives HTML, offline navigation is explicit, and failed responses are not cached', async () => {
  const sw = await serviceWorker()
  const response = await sw.send(sw.request('/xArtists/assets/missing.js', { destination: 'script' }))
  assert.equal(response.type, 'error')
  sw.context.caches.match = async key => String(key).endsWith('/offline.html') ? new Response('Explicit offline page') : undefined
  assert.equal(await (await sw.send(sw.request('/xArtists/app/', { mode: 'navigate' }))).text(), 'Explicit offline page')
  sw.context.fetch = async () => new Response('Not found', { status: 404 })
  assert.equal((await sw.send(sw.request('/xArtists/assets/missing.js', { destination: 'script' }))).status, 404)
  assert.deepEqual(sw.cached, [])
  sw.context.fetch = async () => {
    const result = new Response('javascript')
    Object.defineProperty(result, 'type', { value: 'basic' })
    return result
  }
  await sw.send(sw.request('/xArtists/assets/app-hashed.js', { destination: 'script' }))
  assert.deepEqual(sw.cached, ['https://example.com/xArtists/assets/app-hashed.js'])
})

test('pack page titles resolve both product route families without labelling them 404', () => {
  const { packNameForPublicPath } = loadSource('src/lib/publicRoutes.ts')
  for (const [id, name] of [['pulse', 'Pulse'], ['yield', 'Yield'], ['sentinel', 'Sentinel']]) {
    for (const prefix of ['packs', 'intelligence/agents']) {
      assert.equal(packNameForPublicPath('/' + prefix + '/' + id), name)
      assert.equal(packNameForPublicPath('/' + prefix + '/' + id + '/'), name)
    }
  }
  for (const path of ['/packs/unknown', '/packs/__proto__', '/packs/pulse/extra', '/workspace/pulse', '/packs']) {
    assert.equal(packNameForPublicPath(path), null)
  }
})
