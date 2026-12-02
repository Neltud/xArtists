import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
test('optional visual effects honor mouse capability, OS preference and app motion setting',()=>{
 const css=read('../src/experience/finishing-motion.css')
 const app=read('../src/App.tsx')
 assert.match(app,/import '\.\/experience\/finishing-motion\.css'/)
 assert.match(css,/\(hover:hover\) and \(pointer:fine\) and \(prefers-reduced-motion:no-preference\)/)
 assert.match(css,/html\[data-motion="on"\]/)
 assert.match(css,/html\[data-motion="off"\]/)
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/)
 assert.doesNotMatch(css,/@keyframes|animation:.*infinite/)
 assert.match(css,/:focus-visible/)
})
test('market visualizations use available timestamp-filtered observations only',()=>{
 const tape=read('../src/components/LiveAssetTape.tsx')
 assert.match(tape,/coverage=visibleRows\.filter\(row=>row\.usd!==null\)\.length/)
 assert.match(tape,/summarizeCrypto\(visibleRows,now\)/)
 assert.match(tape,/coverage\} \/ \{visibleRows\.length\}/)
 assert.match(tape,/aria-hidden="true"[^>]*>.*breadth\.up/)
 assert.match(tape,/breadth\.up\}.*en hausse/)
 assert.match(tape,/breadth\.down\}.*en baisse/)
 assert.match(tape,/breadth\.flat\}.*stables/)
})
