import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('canonical venue and museum-wall screens have no payment, simulated-rent or ownership-grant path',()=>{
 for(const page of ['src/pages/VenuePage.tsx','src/components/museum/VenueWallAssign.tsx']){
  const source=read(page)
  assert.match(source,/RentalEligibilityCard placement="gallery_wall"/)
  assert(!/useVenueRentTx|rentPay|markWallOwned|sendTransaction|Payer \$|Loué on-chain|Réserver sans paiement/i.test(source),page)
 }
})
test('old local wall arrangements and editing are retained and explicitly not rental rights',()=>{
 const source=read('src/components/museum/VenueWallAssign.tsx')
 assert.match(source,/loadOwnedWalls\(\)/);assert.match(source,/toggleNftOnWall\(wallId,id\)/)
 assert.match(source,/anciens brouillons restent sur cet appareil/)
 assert.match(source,/ne prouvent aucun droit de location/)
 assert(!/removeItem|clear\(|saveOwnedWalls/.test(source))
 assert.match(read('src/pages/MuseumPage.tsx'),/Aucun accrochage local dans ce brouillon/)
})
