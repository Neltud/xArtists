import {test,expect,type Page} from '@playwright/test'

// All chain responses in this local-build UX spec are synthetic. No wallet
// connection, actual signer, signature, POST transaction, PSP or live query.
const market='erd1qqqqqqqqqqqqqpgqx0araa285cdepdsfe8s23mer30r3dh9lvhxqq8txmm'
const hash='8TTszCmNyPZXjrzQ/fSKXX8+QzW7wFtCfdmiKsZBgFc='
const seller='erd1'+'p'.repeat(58),reader='erd1'+'z'.repeat(58)
const alphabet='qpzry9x8gf2tvdw0s3jn54khce6mua7l'
function addressBytes(a:string){
 let buffer=0,bits=0;const out=[]
 for(const c of a.slice(4,-6)){buffer=(buffer<<5)|alphabet.indexOf(c);bits+=5;if(bits>=8){bits-=8;out.push((buffer>>>bits)&255)}}
 return Buffer.from(out)
}
const u32=(n:number)=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
const u16=(n:number)=>{const b=Buffer.alloc(2);b.writeUInt16BE(n);return b}
const u64=(n:bigint)=>{const b=Buffer.alloc(8);b.writeBigUInt64BE(n);return b}
const token='ART-abcdef'
function fixtureListing(){
 const t=Buffer.from(token),price=Buffer.from('8ac7230489e80000','hex')
 return Buffer.concat([addressBytes(seller),u32(t.length),t,u64(1n),u32(price.length),price,u16(700),Buffer.alloc(32,2),Buffer.from([1])]).toString('base64')
}
const emptyBid=Buffer.alloc(36).toString('base64')
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,accept'}
async function installChainFixture(page:Page){
 let closed=false,unsafePosts=0,bidReads=0
 const fulfillView=async(route:import('@playwright/test').Route)=>{
  if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers})
  if(route.request().method()!=='POST'){unsafePosts++;return route.abort()}
  const args=route.request().postDataJSON()
  if(args.scAddress!==market||!['getListing','getBid','isPaused','getFeeBps'].includes(args.funcName)){
   unsafePosts++;return route.abort()
  }
  if(args.funcName==='getBid')bidReads++
  const raw=args.funcName==='getListing'?[fixtureListing()]:
    args.funcName==='getBid'?[emptyBid]:args.funcName==='isPaused'?['']:[u16(300).toString('base64')]
  if(route.request().url().includes('gateway.multiversx.com'))
   return route.fulfill({headers,json:{code:'successful',data:{data:{ReturnCode:'ok',ReturnMessage:'',ReturnData:raw}}}})
  return route.fulfill({headers,json:{returnCode:'ok',returnMessage:'',returnData:raw}})
 }
 await page.route('https://gateway.multiversx.com/**',route=>{
  if(new URL(route.request().url()).pathname==='/vm-values/query')return fulfillView(route)
  if(route.request().method()!=='GET')unsafePosts++
  return route.abort()
 })
 await page.route('https://api.multiversx.com/**',route=>{
  const path=new URL(route.request().url()).pathname
  if(path==='/query')return fulfillView(route)
  if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers})
  if(route.request().method()!=='GET'){unsafePosts++;return route.abort()}
  if(path==='/accounts/'+market)return route.fulfill({headers,json:{address:market,codeHash:closed?'mismatch':hash,code:'0061736d',isPayable:true,balance:'0'}})
  if(path==='/accounts/'+market+'/nfts')return route.fulfill({headers,json:[{identifier:token+'-01',collection:token,nonce:1,balance:'1',name:'Fixture NFT; not live'}]})
  if(path==='/accounts/'+market+'/transactions')return route.fulfill({headers,json:[{status:'success',function:'listNft',sender:seller,
   logs:{events:[{address:market,identifier:'listNft',topics:['bGlzdA==','Aw==',addressBytes(seller).toString('base64')]}]}}]})
  if(path==='/accounts/'+reader+'/nfts'||path==='/accounts/'+reader+'/tokens')return route.fulfill({headers,json:[]})
  return route.fulfill({headers,status:503,json:{error:'fixture_unavailable'}})
 })
 return {close:()=>{closed=true},unsafe:()=>unsafePosts,bids:()=>bidReads}
}
for(const agent of ['guest','readonly'] as const){
 test(`verified NFT bid panel is discoverable and signing is blocked for ${agent}`,async({page})=>{
  const fixture=await installChainFixture(page)
  if(agent==='readonly')await page.addInitScript(address=>localStorage.setItem('xartists_wallet',JSON.stringify({connected:true,address,method:'paste_readonly'})),reader)
  await page.setViewportSize({width:390,height:844})
  await page.goto('/explore/market/?view=page&lang=fr&network=multiversx',{waitUntil:'domcontentloaded'})
  const shelf=page.locator('#xa-market-live-shelf'),row=shelf.locator('.xa-market-live-items article')
  await expect(row).toHaveCount(1)
  await expect(row.getByText('ART-abcdef-01',{exact:false})).toBeVisible()
  const toggle=row.getByRole('button',{name:'Enchères NFT · EGLD',exact:true})
  await expect(toggle).toHaveAttribute('aria-expanded','false')
  expect(fixture.bids()).toBe(0)
  await toggle.click()
  const panel=row.getByTestId('market-native-bid')
  await expect(panel).toBeVisible()
  await expect(toggle).toHaveAttribute('aria-expanded','true')
  await expect(panel).toContainText('Aucune offre enregistrée lors de la lecture.')
  await expect(panel.getByLabel('Ton offre en EGLD')).toBeDisabled()
  await expect(panel.getByRole('button',{name:'Vérifier et signer l’offre'})).toBeDisabled()
  await expect(panel.getByRole('button',{name:'Retirer ma propre offre'})).toHaveCount(0)
  if(agent==='guest')await expect(panel.getByRole('button',{name:'Connecter pour enchérir'})).toBeVisible()
  expect(fixture.bids()).toBeGreaterThanOrEqual(1)
  expect(fixture.bids()).toBeLessThanOrEqual(2)
  await toggle.click()
  await expect(panel).toHaveCount(0)
  await expect(shelf.getByRole('button',{name:/Mettre un NFT en vente/})).toBeVisible()
  expect(fixture.unsafe()).toBe(0)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
 })
}
test('a later contract mismatch closes native bids on the visible fixture row',async({page})=>{
 const fixture=await installChainFixture(page)
 await page.goto('/explore/market/?view=page&lang=fr&network=multiversx',{waitUntil:'domcontentloaded'})
 const row=page.locator('#xa-market-live-shelf .xa-market-live-items article')
 await expect(row).toHaveCount(1)
 fixture.close()
 await row.getByRole('button',{name:'Enchères NFT · EGLD',exact:true}).click()
 const panel=row.getByTestId('market-native-bid')
 await expect(panel).toContainText('Offre actuelle non vérifiable.')
 await expect(panel.getByRole('button',{name:'Vérifier et signer l’offre'})).toBeDisabled()
 expect(fixture.bids()).toBe(0)
 expect(fixture.unsafe()).toBe(0)
})

// Read-only recovery accepts a hash as a lookup candidate, not payment proof.
test('purchase recovery clears previous proof on hash edit and distinguishes an unrelated pending operation',async({page})=>{
 const fixture=await installChainFixture(page)
 const candidate='a'.repeat(64),unrelated='b'.repeat(64)
 await page.addInitScript(address=>localStorage.setItem('xartists_wallet',JSON.stringify({connected:true,address,method:'paste_readonly'})),reader)
 await page.route('https://api.multiversx.com/transactions/**',route=>{
  const id=new URL(route.request().url()).pathname.split('/').pop()
  if(route.request().method()!=='GET'||(id!==candidate&&id!==unrelated))return route.abort()
  return route.fulfill({headers,json:{txHash:id,status:'pending',sender:reader,receiver:market,value:'100000000000000000',chainID:'1',
   data:id===candidate?'buyNft@03':'placeBid@03'}})
 })
 await page.goto('/explore/market/?view=page&lang=fr&network=multiversx#city-purchase',{waitUntil:'domcontentloaded'})
 const panel=page.locator('#city-purchase details')
 await expect(panel).toBeVisible()
 const input=panel.getByLabel('Hash MultiversX'),verify=panel.getByRole('button',{name:'Vérifier mon achat'})
 await input.fill('bad')
 await expect(verify).toBeDisabled()
 await expect(panel.getByRole('link')).toHaveCount(0)
 await input.fill(candidate)
 await expect(verify).toBeEnabled()
 await expect(panel.getByRole('link',{name:/Consulter ce hash sur Explorer/})).toHaveAttribute('href','https://explorer.multiversx.com/transactions/'+candidate)
 await verify.click()
 await expect(panel.getByRole('status')).toContainText('Aucun achat confirmé.')
 await input.fill(unrelated)
 await expect(panel.getByRole('status')).toBeEmpty()
 await verify.click()
 await expect(panel.getByRole('status')).toContainText('Impossible de rattacher ce hash')
 await expect(panel.getByRole('button',{name:'Afficher dans le jeu'})).toHaveCount(0)
 expect(fixture.unsafe()).toBe(0)
})
