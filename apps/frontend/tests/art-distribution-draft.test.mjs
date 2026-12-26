import test from 'node:test'
import assert from 'node:assert/strict'
import {artDistributionManifest,exportArtDistribution,artDistributionChannels} from '../src/lib/artDistributionDraft.mjs'
const draft={role:'artist',kind:'original',stock:'unlisted',title:'Un tableau',artist:'Créatrice',medium:'Huile sur toile',year:'2026',dimensions:'80 x 60 cm',condition:'Bon état',provenance:'Atelier de la créatrice',description:'Tableau original aux pigments bruns.',price:'1250,05',rightsConfirmed:true,channels:Object.keys(artDistributionChannels)}
const png=()=>new File([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64')],'private.jpg.png',{type:'image/png'})
test('seven channels export as drafts, never imply account connection, eligibility, listing or payment',()=>{
 const d=artDistributionManifest(draft);assert.equal(d.status,'private_draft');assert.equal(d.channels.length,7)
 assert.ok(d.channels.every(c=>c.publication==='not_submitted'&&c.eligible===null&&c.policyUrl.startsWith('https://')))
 assert.equal(d.listingEnabled,false);assert.equal(d.transactionEnabled,false);assert.equal(d.rights.ownershipVerified,false);assert.equal(d.rights.licenseGranted,false)
 assert.equal(d.price.askingCents,'125005');assert.equal(d.price.quote,false)
 assert.ok(d.channels.find(c=>c.id==='catawiki').requiresExclusiveReservation)
})
test('unconfirmed and externally listed physical stock stay on hold; all channels unsubmitted',()=>{
 for(const stock of ['listed','reserved','sold','unknown']){
  const d=artDistributionManifest({...draft,stock});assert.equal(d.stock.hold,true);assert.equal(d.stock.synchronized,false)
  assert.ok(d.channels.every(c=>c.reason==='physical_stock_hold'))
 }
})
test('collectors and digital files show channel restrictions rather than false admission',()=>{
 const d=artDistributionManifest({...draft,role:'collector',kind:'digital',dimensions:'',condition:''})
 assert.equal(d.work.dimensions,null);assert.equal(d.work.condition,null)
 assert.equal(d.channels.find(c=>c.id==='artmajeur').reason,'professional_seller_review')
 for(const id of ['catawiki','ebay'])assert.equal(d.channels.find(c=>c.id===id).reason,'digital_not_in_pilot')
 assert.equal(d.channels.find(c=>c.id==='artsy').reason,'gallery_partnership_required')
})
test('no rights declaration, malformed price, duplicate or unrecognized channel, invalid content fail closed',()=>{
 for(const [patch,key] of [[{rightsConfirmed:false},'rights_not_confirmed'],[{price:'1.234'},'invalid_price'],[{price:'1e2'},'invalid_price'],[{price:'0'},'invalid_price'],[{channels:['artmajeur','artmajeur']},'invalid_channels'],[{channels:['__proto__']},'invalid_channels'],[{title:' '},'incomplete_dossier'],[{title:'x'.repeat(121)},'incomplete_dossier'],[{kind:'nft'},'incomplete_dossier'],[{title:'bad\0text'},'incomplete_dossier']]){
  assert.throws(()=>artDistributionManifest({...draft,...patch}),new RegExp(key))
 }
 assert.equal(artDistributionManifest({...draft,price:''}).price.askingCents,null)
})
test('private ZIP includes real input image bytes, stable paths and byte hashes; no network',async()=>{
 const originalFetch=globalThis.fetch;globalThis.fetch=()=>{throw new Error('unexpected network')};try{
 const file=png(),{blob,manifest}=await exportArtDistribution(draft,[file])
 assert.equal(blob.type,'application/zip');assert.equal(manifest.images.length,1);assert.equal(manifest.images[0].path,'images/01.png') // paths are generated, not user filenames
 const data=Buffer.from(await blob.arrayBuffer());let off=0;const local=new Map()
 while(data.readUInt32LE(off)===0x04034b50){const size=data.readUInt32LE(off+18),nl=data.readUInt16LE(off+26),el=data.readUInt16LE(off+28);const name=data.subarray(off+30,off+30+nl).toString();const start=off+30+nl+el;local.set(name,data.subarray(start,start+size));off=start+size}
 assert.deepEqual([...local.keys()],['dossier.json','README.txt','images/01.png'])
 assert.equal(JSON.parse(local.get('dossier.json')).listingEnabled,false)
 assert.deepEqual(local.get('images/01.png'),Buffer.from(await file.arrayBuffer()))
 assert.match(local.get('README.txt').toString(),/No listing submitted/)
 assert.match(manifest.images[0].sha256,/^[a-f0-9]{64}$/)
 assert.equal(data.readUInt32LE(off),0x02014b50)
 assert.equal(data.readUInt32LE(data.length-22),0x06054b50)
 }finally{globalThis.fetch=originalFetch}
})
test('fake image MIME, no photos, too many photos and over limit reject without creating an archive',async()=>{
 await assert.rejects(exportArtDistribution(draft,[]),/invalid_images/)
 await assert.rejects(exportArtDistribution(draft,Array.from({length:6},png)),/invalid_images/)
 await assert.rejects(exportArtDistribution(draft,[new File(['fake'],'x.png',{type:'image/png'})]),/invalid_image_format/)
 await assert.rejects(exportArtDistribution(draft,[new File([new Uint8Array(16*1024*1024+1)],'large.png',{type:'image/png'})]),/invalid_images/)
})
