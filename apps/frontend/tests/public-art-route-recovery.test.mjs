import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8')
test('RWA shared disclosure styles are available from the route entry', () => {
  assert.match(read('../src/experience/modules.ts'), /import '\.\.\/components\/publicDisclosure\.css'/)
})
test('Leaflet satellite layer leaves absent subdomains at library defaults', () => {
  const map = read('../src/components/ArtWorldMap.tsx')
  assert.match(map, /\.\.\.\(bm\.subdomains \? \{ subdomains: bm\.subdomains \} : \{\}\)/)
  assert.equal((map.match(/L\.tileLayer\(bm\.url, tileOptions\(bm\)\)/g) || []).length, 2)
  assert.match(map, /popupText\(p\.name/)
  assert.match(map, /popupText\(loc\.city\)/)
  assert.match(map, /href="\/explore\/museum\?room=/)
})
