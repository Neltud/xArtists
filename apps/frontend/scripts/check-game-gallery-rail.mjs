/** Dedicated gallery test. Six synthetic listings, no mainnet transaction.
 * The built files stay untouched. A local HTTP test-only observer is added to
 * the verified renderer response after its real gl.drawArrays call; no fake
 * clock, altered render geometry, relaxed CSP, or production feature flags.
 */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createServer} from 'node:http'
import {mkdir,readFile,stat,writeFile} from 'node:fs/promises'
import {resolve,dirname,extname,sep} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {artWallFrames,artRailFrames,ART_AGE_MS} from '../public/game/city-art-wall.mjs'
import {buildings} from '../public/game/city-map.mjs'
import {roomFor} from '../public/game/city-rooms.mjs'

const root=resolve(process.argv[2]||'dist')
const proof=resolve(process.env.GALLERY_RAIL_PROOF_DIR||'gallery-rail-proof')
const source=resolve(dirname(fileURLToPath(import.meta.url)),'../public/game')
await mkdir(proof,{recursive:true})
const sha=b=>createHash('sha256').update(b).digest('hex')
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const checked={}
for(const name of ['city-art-wall.mjs','city.mjs','city-market-screen.mjs','city-polish.css','index.html','city-life.mjs','city-map.mjs','city-rooms.mjs']){
  const original=await readFile(resolve(source,name)),built=await readFile(resolve(root,'game',name))
  assert.deepEqual(built,original,'Build/source byte mismatch: '+name)
  checked[name]={sha256:sha(built),gitBlob:gitBlob(built)}
}
const verifier=await readFile(resolve(source,'../../src/lib/verifiedMarketplaceBuy.mjs'))
const builtVerifier=await readFile(resolve(root,'game/verified-marketplace.mjs'))
assert.deepEqual(builtVerifier,verifier,'Built verified listing reader differs from source')
checked['verified-marketplace.mjs']={sha256:sha(builtVerifier),gitBlob:gitBlob(builtVerifier)}
const originalScreen=await readFile(resolve(root,'game/city-market-screen.mjs'),'utf8')
// The original Antibes preview may legitimately be unready. Observe only a
// successful real draw; retain the exact renderer null guard and bind instance.
const drawAnchor='const texture=textureFor(symbol,rows[symbol],now,panel);if(!texture)continue;gl.bindTexture(gl.TEXTURE_2D,texture);gl.drawArrays(gl.TRIANGLES,0,6);onDraw?.(panel);'
assert.equal(originalScreen.split(drawAnchor).length,2,'Renderer draw anchor must be exact and unique')
const observer=`${drawAnchor}
   // Test response only, after the actual GL call. Never shipped.
   if(panel.art&&window.__galleryRailObserve&&!document.getElementById('artWallDialog')?.open){
    const row=panel.row,entry=textures.get(symbol),trace=window.__galleryRailTrace||(window.__galleryRailTrace=[]);
    if(trace.length<1600){
      const mul=(m,a)=>[0,1,2,3].map(i=>m[i]*a[0]+m[4+i]*a[1]+m[8+i]*a[2]+m[12+i]*a[3]);
      const clip=mul(p,mul(v,[rect.x,rect.y+rect.h/2,rect.z,1]));
      const ndc=clip.slice(0,3).map(n=>n/clip[3]);
      trace.push({at:Date.now(),symbol,x:rect.x,y:rect.y,z:rect.z,w:rect.w,h:rect.h,listingId:row?.listingId??null,identifier:row?.identifier??null,checkedAt:row?.checkedAt??null,active:activeArtRow(row,now),textureKey:entry?.key??null,textureBound:entry?.texture===texture,visible:clip[3]>0&&ndc.every(n=>n>=-1&&n<=1),ndc});
    }
   }`
const observedScreen=originalScreen.replace(drawAnchor,observer)
assert.notEqual(observedScreen,originalScreen)
await writeFile(resolve(proof,'build-proof.json'),JSON.stringify({checked,observer:{originalSha256:sha(originalScreen),testResponseSha256:sha(observedScreen),testOnly:true,clock:'Date.now (unmodified)'},fixture:'Six synthetic test listings, NOT live mainnet stock'},null,2))
const mime={'.glb':'model/gltf-binary','.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.ttf':'font/ttf','.wav':'audio/wav','.mp3':'audio/mpeg','.ogg':'audio/ogg','.webm':'video/webm','.mp4':'video/mp4'}
const localWrites=[]
const server=createServer(async(req,res)=>{try{
  if(req.method!=='GET'&&req.method!=='HEAD'){localWrites.push({method:req.method,url:req.url});res.writeHead(405).end();return}
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
  if(path==='/game/city-market-screen.mjs'){res.writeHead(200,{'Content-Type':mime['.mjs'],'Cache-Control':'no-store'});res.end(req.method==='HEAD'?undefined:observedScreen);return}
  let file=resolve(root,'.'+path)
  if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return}
  if((await stat(file)).isDirectory())file=resolve(file,'index.html')
  const body=await readFile(file)
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'})
  res.end(req.method==='HEAD'?undefined:body)
}catch{res.writeHead(404).end('not found')}})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const origin='http://127.0.0.1:'+server.address().port
assert(process.env.PLAYWRIGHT_MODULE,'PLAYWRIGHT_MODULE (pinned dependency) required')
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href)
const contract='erd1qqqqqqqqqqqqqpgqx0araa285cdepdsfe8s23mer30r3dh9lvhxqq8txmm'
const token='ART-abcdef',tokenBytes=Buffer.from(token)
const uint=(n,size)=>{const b=Buffer.alloc(size);let v=BigInt(n);for(let i=size-1;i>=0;i--){b[i]=Number(v&255n);v>>=8n}return b}
const amount=uint('250000000000000001',8)
const fixtureId=n=>token+'-'+n.toString(16).padStart(2,'0')
const fixtureListing=n=>Buffer.concat([Buffer.alloc(32,1),uint(tokenBytes.length,4),tokenBytes,uint(n,8),uint(amount.length,4),amount,uint(200,2),Buffer.alloc(32),uint(1,1)]).toString('base64')
const ids=[1,2,3,4,5,6]
const media='https://media.multiversx.com/nfts/asset/test-art'
const cors={'access-control-allow-origin':'*'}
const queryEndpoints=['https://gateway.multiversx.com/vm-values/query','https://api.multiversx.com/query']
const market='https://api.multiversx.com/accounts/'+contract
const near=(a,b)=>Math.abs(a-b)<1e-5
// A minimally sampled trace is not a completed animation. A faster compositor
// may produce four valid intermediate draws before the 720ms rail reaches rest.
function railObservationComplete(trace,frames,start,reduced){
  return [5,6].every((id,i)=>{
    const rows=trace.filter(x=>x.listingId===id&&x.active)
    if(rows.length<4)return false
    if(reduced)return rows.every(x=>near(x.x,frames[i].x))
    const startIndex=rows.findIndex(x=>near(x.x,start[i].x))
    return startIndex>=0&&rows.slice(startIndex+1).some(x=>near(x.x,frames[i].x))
  })
}
async function scenario(browser,{name,reduced=false,uiOnly=false,viewport={width:640,height:480}}){
  const requests=[],forbidden=[],errors=[]
  const context=await browser.newContext({viewport,reducedMotion:reduced?'reduce':'no-preference',serviceWorkers:'block'})
  await context.route('**/*',route=>{
    const req=route.request(),url=req.url(),method=req.method()
    if(url.startsWith(origin+'/')){
      if(method!=='GET'&&method!=='HEAD'){forbidden.push({url,method});return route.abort()}
      return route.continue()
    }
    requests.push({url,method})
    const json=value=>route.fulfill({status:200,headers:cors,json:value})
    const reject=reason=>{forbidden.push({url,method,reason});return route.abort()}
    if(method==='POST'){
      if(!queryEndpoints.includes(url))return reject('unknown write')
      let body;try{body=req.postDataJSON()}catch{return reject('invalid JSON')}
      if(body?.scAddress!==contract||!['getListing','getFeeBps','isPaused'].includes(body.funcName)||!Array.isArray(body.args))return reject('unexpected VM call')
      if(body.funcName==='getListing'&&(body.args.length!==1||!ids.some(n=>body.args[0]===uint(n,1).toString('hex'))))return reject('unexpected listing')
      if(body.funcName!=='getListing'&&body.args.length!==0)return reject('unexpected VM args')
      const data=body.funcName==='isPaused'?['']:body.funcName==='getFeeBps'?['ZA==']:[fixtureListing(Number.parseInt(body.args[0],16))]
      return json(url.includes('gateway.')?{code:'successful',data:{data:{ReturnCode:0,ReturnData:data}}}:{returnCode:0,returnData:data})
    }
    if(method==='OPTIONS')return queryEndpoints.includes(url)?route.fulfill({status:204,headers:{...cors,'access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type'}}):route.abort()
    if(method!=='GET')return reject('unexpected external method')
    if(url===media)return route.fulfill({status:200,contentType:'image/png',headers:cors,body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==','base64')})
    if(url===market)return json({address:contract,codeHash:'8TTszCmNyPZXjrzQ/fSKXX8+QzW7wFtCfdmiKsZBgFc=',isPayable:true,code:'abcd'})
    if(url===market+'/nfts?size=100')return json(ids.map(n=>({identifier:fixtureId(n),collection:token,balance:'1',nonce:n,name:'Œuvre vérifiée de test '+n,media:[{url:media}]})))
    if(url===market+'/transactions?function=listNft&size=20&from=0&withLogs=true')return json(ids.map(n=>({status:'success',function:'listNft',sender:'erd1'+'q'.repeat(58),logs:{events:[{address:contract,identifier:'listNft',topics:['bGlzdA==',uint(n,8).toString('base64'),Buffer.alloc(32).toString('base64')]}]}})))
    // Read-only external services are unavailable, never contacted.
    return route.abort()
  })
  const page=await context.newPage()
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>errors.push(e.message))
  const status=async(selector,contains)=>{
    const deadline=Date.now()+60000
    while(Date.now()<deadline){
      if((await page.locator(selector).textContent())?.includes(contains))return
      await new Promise(r=>setTimeout(r,150))
    }
    throw Error('Timed out waiting for '+selector+' '+contains)
  }
  let result={name,reduced,uiOnly,viewport,fixture:'Six synthetic listings',requests,forbidden,errors}
  try{
    await page.goto(origin+'/game/?place=market',{waitUntil:'domcontentloaded',timeout:90000})
    await status('#renderStatus','Ville 3D locale')
    await page.evaluate(()=>{const s=document.querySelector('#qualityMode');s.value='performance';s.dispatchEvent(new Event('change',{bubbles:true}));window.__galleryRailTrace=[];window.__galleryRailObserve=true})
    await page.locator('#artWallButton').click()
    await status('#artWallStatus','6 annonces vérifiées')
    await status('#artWallPage','Page 1 / 2')
    assert.equal(await page.locator('#artWallItems article').count(),4)
    assert(await page.locator('#artWallPrev').isDisabled())
    assert.equal(await page.locator('#artWallItems').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),viewport.width<=560?1:2)
    assert((await page.locator('#artWallPrev').boundingBox()).y<(await page.locator('#artWallItems').boundingBox()).y)
    await page.locator('#artWallNext').click()
    await status('#artWallPage','Page 2 / 2')
    assert.equal(await page.locator('#artWallItems article').count(),2)
    const nextLinks=await page.locator('#artWallItems a[href^="/marketplace/"]').evaluateAll(links=>links.map(a=>{const u=new URL(a.href);return {listing:u.searchParams.get('cityListing'),network:u.searchParams.get('network'),view:u.searchParams.get('view'),hash:u.hash}}))
    assert.deepEqual(nextLinks,[5,6].map(n=>({listing:n+'.'+fixtureId(n),network:'multiversx',view:'page',hash:'#xa-market-live-shelf'})))
    assert(await page.locator('#artWallNext').isDisabled())
    result.nextLinks=nextLinks
    if(uiOnly){
      await page.locator('#artWallPrev').click()
      await status('#artWallPage','Page 1 / 2')
      assert.equal(await page.locator('#artWallItems article').count(),4)
      result.pages=['1/2','2/2','1/2']
    }else{
      // Observe after close, with no screenshot or forced timing in the critical path.
      await page.evaluate(()=>{window.__galleryRailTrace=[]})
      await page.locator('#artWallClose').click()
      const frames=artWallFrames(roomFor(buildings.find(b=>b.id==='market'),'hall'))
      const start=artRailFrames(frames,0,1)
      const waitBegan=Date.now(),deadline=waitBegan+30000
      let waitReason='timeout'
      while(Date.now()<deadline){
        const trace=await page.evaluate(()=>window.__galleryRailTrace||[])
        if(railObservationComplete(trace,frames,start,reduced)){waitReason='observed';break}
        const quoteStamps=trace.filter(x=>x.active&&(x.listingId===5||x.listingId===6)).map(x=>x.checkedAt)
        if(quoteStamps.length&&Date.now()>=Math.min(...quoteStamps)+ART_AGE_MS){waitReason='quote_expired';break}
        await new Promise(r=>setTimeout(r,200))
      }
      result.observationWait={reason:waitReason,elapsedMs:Date.now()-waitBegan}
      const observed=await page.evaluate(()=>({trace:window.__galleryRailTrace,gl:document.querySelector('#world').getContext('webgl')?.getError()}))
      result.observed=observed
      assert.equal(observed.gl,0)
      const samples=[]
      for(const [i,id] of [5,6].entries()){
        const rows=observed.trace.filter(x=>x.listingId===id&&x.active)
        assert(rows.length>=4,'Missing actual WebGL draws for '+id)
        assert(rows.every(x=>x.visible&&x.textureBound&&x.identifier===fixtureId(id)&&x.textureKey?.split(':')[1]===String(id)&&x.at-x.checkedAt>=0&&x.at-x.checkedAt<=ART_AGE_MS))
        assert.equal(new Set(rows.map(x=>x.textureKey)).size,1)
        assert(rows.every(x=>near(x.y,frames[i].y)&&near(x.z,frames[i].z)&&near(x.w,frames[i].w)&&near(x.h,frames[i].h)))
        if(reduced)assert(rows.every(x=>near(x.x,frames[i].x)),'Reduced motion moved a display')
        else{
          const startIndex=rows.findIndex(x=>near(x.x,start[i].x))
          assert(startIndex>=0,'No actual start-position draw')
          assert(rows.slice(startIndex+1).some(x=>near(x.x,frames[i].x)),'No actual return-to-rest draw')
          assert(rows.every(x=>x.x>=Math.min(frames[i].x,start[i].x)-1e-5&&x.x<=Math.max(frames[i].x,start[i].x)+1e-5),'Quad escaped rail')
        }
        samples.push({id,start:start[i].x,rest:frames[i].x,observed:rows.map(x=>({x:x.x,at:x.at,textureKey:x.textureKey,visible:x.visible})),midpointObserved:rows.some(x=>!near(x.x,start[i].x)&&!near(x.x,frames[i].x))})
      }
      result.samples=samples
      // An intermediate frame is not required on software WebGL. Never infer FPS.
    }
    result.passed=true
    assert.deepEqual(errors,[])
    assert.deepEqual(forbidden,[])
    await page.screenshot({path:resolve(proof,name+'.png'),timeout:60000})
    console.log('PASS '+name+' — exact current listing links and '+(uiOnly?'page 1→2→1':reduced?'static reduced-motion quads':'actual start→rest quad positions'))
  }catch(e){result.passed=false;result.failure=String(e);throw e}
  finally{
    await writeFile(resolve(proof,name+'.json'),JSON.stringify(result,null,2))
    await context.close()
  }
}
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
 await scenario(browser,{name:'gallery-mobile-page-turn',uiOnly:true,viewport:{width:390,height:844}})
 await scenario(browser,{name:'gallery-rail-motion'})
 await scenario(browser,{name:'gallery-rail-reduced',reduced:true})
 assert.deepEqual(localWrites,[])
 // Prove the observer was never written to built output.
 for(const [name,hash] of Object.entries(checked))assert.equal(sha(await readFile(resolve(root,'game',name))),hash.sha256,'Built asset mutated: '+name)
}finally{
 await writeFile(resolve(proof,'local-write-requests.json'),JSON.stringify(localWrites,null,2))
 await browser?.close()
 server.close()
}
