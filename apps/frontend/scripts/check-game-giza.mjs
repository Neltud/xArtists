import {assertAtlasCatalogueDOM,assertBucegiAtlasLink,assertSacsayAtlasLink} from './check-game-atlas-catalogue.mjs';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, stat, realpath } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

// Tests the real built HTML and WebGL path, not a fixture or a substituted renderer.
const root = await realpath(resolve(process.argv[2] || 'dist'));
const width = Number(process.argv[3] || 960);
assert([390,960].includes(width), 'expected viewport 390 or 960');
const out = resolve(process.env.GIZA_PROOF_DIR || 'giza-browser-proof');
const required = ['game/heritage/world-atlas/index.html', 'game/heritage/world-atlas/catalogue.json', 'game/heritage/giza/index.html', 'game/heritage/giza/viewer.bundle.mjs', 'game/heritage/giza/terrain.json'];
for (const path of required) assert((await stat(resolve(root,path))).size > 0, 'missing built asset: '+path);
await mkdir(out,{recursive:true});
const playwright = process.env.PLAYWRIGHT_MODULE;
assert(playwright, 'set PLAYWRIGHT_MODULE to the pinned Playwright entry point');
const { chromium } = await import(pathToFileURL(resolve(playwright)).href);
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.md':'text/plain; charset=utf-8','.txt':'text/plain'};
const server=createServer(async(req,res)=>{
  if(!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
  try {
    let file=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(file!==root&&!file.startsWith(root+sep)) return res.writeHead(403).end();
    if((await stat(file)).isDirectory()) file=resolve(file,'index.html');
    file=await realpath(file);
    if(!file.startsWith(root+sep)) return res.writeHead(403).end();
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(req.method==='HEAD'?undefined:await readFile(file));
  } catch { if(!res.headersSent)res.writeHead(404);res.end(); }
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const result={width,errors:[],writes:[],external:[],httpErrors:[],passed:false};
let browser,context,p;
try {
  const mobile=width===390;
  // Software WebGL fallback on hosted Linux; no bypass of security or page scripts.
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  context=await browser.newContext({viewport:{width,height:mobile?844:800},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,locale:'fr-FR',serviceWorkers:'block'});
  await context.route('**/*',r=>{
    const request=r.request();
    if(!['GET','HEAD'].includes(request.method())){result.writes.push({method:request.method(),url:request.url()});return r.abort();}
    if(request.url().startsWith('blob:'+origin+'/')||request.url().startsWith('data:image/'))return r.continue();
    if(!request.url().startsWith(origin+'/')){result.external.push(request.url());return r.abort();}
    return r.continue();
  });
  p=await context.newPage();p.setDefaultTimeout(90000);
  p.on('pageerror',e=>result.errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)result.httpErrors.push({url:r.url(),status:r.status()});});
  const click=async l=>{await l.scrollIntoViewIfNeeded();if(mobile)await l.tap();else await l.click();};
  const shot=async label=>p.screenshot({path:resolve(out,`${label}-${width}.png`),timeout:90000});
  await p.goto(origin+'/game/heritage/world-atlas/',{waitUntil:'domcontentloaded'});
  await p.locator('#sites .site').first().waitFor();
  const cards=p.locator('#sites .site');
  await assertAtlasCatalogueDOM(p,context.request,origin);
  await assertBucegiAtlasLink(p,click,{marker:true});
  await assertSacsayAtlasLink(p,click);
  await p.locator('#search').fill('Gizeh');assert.equal(await cards.count(),1);
  await click(cards);await click(p.locator('.giza-link'));
  await p.locator('#viewport canvas').waitFor();
  let ready=false;for(let i=0;i<100;i++){ready=await p.evaluate(()=>Boolean(window.__GIZA__?.renderer.info.render.triangles>10000));if(ready)break;await p.waitForTimeout(100);}assert(ready,'actual viewer did not render');
  const read=()=>p.evaluate(()=>{
    const q=window.__GIZA__;
    if(!q)return null;
    const [x,y,z]=q.getCamera();
    return {x,y,z,eye:y-q.ground(x,z),walking:q.getWalking(),triangles:q.renderer.info.render.triangles,drawCalls:q.renderer.info.render.calls,gl:q.renderer.getContext().getError(),webGL2:q.renderer.getContext() instanceof WebGL2RenderingContext,blocked:q.blocked(x,z)};
  });
  const initial=result.initial=await read();
  assert(initial.webGL2&&initial.gl===0&&initial.triangles>10000&&initial.drawCalls>0);
  assert(initial.walking,'default must be first-person walking');
  assert(Math.hypot(initial.x+440,initial.z+60)<.02&&Math.abs(initial.eye-1.72)<.01&&!initial.blocked,'actual first-person spawn and ground clearance');
  assert.equal(await p.locator('[data-place=overview].active').count(),1);
  // Mobile walking now begins with a genuinely compact HUD. Test the
  // explicit menu rather than reaching into the hidden controls.
  const checkCompact=async()=>{
    if(!mobile){assert(await p.locator('#panel').isVisible());assert(!(await p.locator('#mobileControls').isVisible()));return}
    assert(await p.locator('#panel').evaluate(e=>e.hidden&&e.inert),'walking panel must be hidden and inert');
    assert(await p.locator('#heritageJoystick').isVisible()&&await p.locator('#map').isVisible()&&await p.locator('#ascent-start').isVisible());
    assert.equal(await p.locator('#compact-menu-toggle').getAttribute('aria-expanded'),'false');
    const toggle=await p.locator('#compact-menu-toggle').boundingBox();assert(toggle&&toggle.width>=44&&toggle.height>=44);
  };
  await checkCompact();
  if(mobile){await click(p.locator('#compact-menu-toggle'));assert(await p.locator('#panel').isVisible());assert.equal(await p.locator('#compact-menu-toggle').getAttribute('aria-expanded'),'true')}
  await click(p.locator('#walk'));
  const aerial=result.aerial=await read();assert(!aerial.walking&&aerial.gl===0);
  assert(Math.hypot(aerial.x-735,aerial.y-355,aerial.z-770)<0.2,'explicit aerial overview changed unexpectedly');
  result.geometry=await p.evaluate(()=>{
    const q=window.__GIZA__;
    const rows=q.data.pyramids.map(py=>{
      const meshes=q.scene.children.filter(m=>m.isMesh&&Math.abs(m.position.x-py.x)<.001&&Math.abs(m.position.z-py.z)<.001&&Math.abs(m.position.y-py.baseElevation)<.001&&m.geometry?.attributes.position?.count>100&&m.geometry?.attributes.masonryUV);
      if(meshes.length!==1)return {id:py.id,meshes:meshes.length};
      const detail=q.scene.children.filter(m=>m.isMesh&&Math.abs(m.position.x-py.x)<.001&&Math.abs(m.position.z-py.z)<.001&&Math.abs(m.position.y-py.baseElevation)<.001&&m.geometry?.attributes.position?.count>100&&!m.geometry?.attributes.masonryUV);
      const mesh=meshes[0];mesh.geometry.computeBoundingBox();const b=mesh.geometry.boundingBox;
      return {id:py.id,meshes:meshes.length,measured:[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z],metadata:[py.width,py.current,py.depth],detailValid:detail.every(m=>m.userData.blockCount>0&&m.userData.educationId===py.id),centerBlocked:q.blocked(py.x,py.z),eastInsideBlocked:q.blocked(py.x+py.width/2-.25,py.z),northInsideBlocked:q.blocked(py.x,py.z-py.depth/2+.25),westInsideBlocked:q.blocked(py.x-py.width/2+.25,py.z),southInsideBlocked:q.blocked(py.x,py.z+py.depth/2-.25),groundCenter:q.ground(py.x,py.z),base:py.baseElevation};
    });
    return {rows,walkClear:!q.blocked(151,-120),nativeTerrain:[q.data.terrain.nx,q.data.terrain.nz,q.data.terrain.spacing]};
  });
  assert.deepEqual(result.geometry.nativeTerrain,[181,181,10]);
  assert.equal(result.geometry.rows.length,3);assert(result.geometry.walkClear);
  for(const [i,row] of result.geometry.rows.entries()){
    assert.equal(row.meshes,1,`${row.id}: expected a single actual principal mesh`);assert(row.detailValid,'all detailed meshes have explicit same-monument identity');
    assert(row.centerBlocked&&row.eastInsideBlocked&&row.northInsideBlocked&&row.westInsideBlocked&&row.southInsideBlocked,`${row.id}: footprint must block movement`);
    const expected=[[230.363,139,230.363],[215.26,136.4,215.26],[102.2,61,104.6]][i];
    expected.forEach((v,j)=>{assert(Math.abs(row.metadata[j]-v)<.02);assert(Math.abs(row.measured[j]-v)<.02,`${row.id}: mesh size not the measured dimensions`);});
    assert(Math.abs(row.groundCenter-row.base)<.15,`${row.id}: terrain mask mismatch`);
  }
  await shot('giza-overview');
  await click(p.locator('#sources'));assert(await p.locator('#sourceDialog').isVisible());
  assert.match(await p.locator('#sourceDialog').innerText(),/aucun scan ni précision archéologique certifiée/);
  await click(p.locator('#closeDialog'));
  await click(p.locator('[data-place=khufu]'));await click(p.locator('#walk'));
  const start=result.start=await read();assert(start.walking&&Math.abs(start.eye-1.72)<.01&&!start.blocked&&start.gl===0);
  await checkCompact();
  let cdp,held=false;
  try {
    if(mobile){
      const box=await p.locator('#heritageJoystick').boundingBox();assert(box&&box.width>0&&box.height>0);
      cdp=await context.newCDPSession(p);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height*.12}]});held=true;
    }else{await p.keyboard.down('ArrowUp');held=true;}
    const deadline=Date.now()+90000;
    while(Date.now()<deadline){const current=await read();if(Math.hypot(current.x-start.x,current.z-start.z)>.1)break;await p.waitForTimeout(150);}
  }finally{
    if(held){if(cdp){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}else await p.keyboard.up('ArrowUp');}
  }
  const end=result.end=await read();result.distance=Math.hypot(end.x-start.x,end.z-start.z);
  assert(result.distance>.1&&Math.abs(end.eye-1.72)<.01&&end.gl===0&&!end.blocked,'actual touch/keyboard walking and ground constraint failed');
  await shot('giza-walk');await click(p.locator('.atlas-back'));
  await p.locator('#sites .site.selected[data-site="16"]').waitFor();
  assert.match(await p.locator('#details h2').innerText(),/Plateau de Gizeh/);
  await assertAtlasCatalogueDOM(p,context.request,origin);result.selectedReturn=16;
  await shot('giza-return');
  for(const k of ['errors','writes','external','httpErrors'])assert.deepEqual(result[k],[],k);
  result.passed=true;console.log('PASS actual built Giza',width,result.distance);
}catch(e){result.failure=String(e.stack||e);console.error(result.failure);if(p)await p.screenshot({path:resolve(out,`giza-failed-${width}.png`),timeout:10000}).catch(()=>{});process.exitCode=1;}
finally{await writeFile(resolve(out,`evidence-${width}.json`),JSON.stringify(result,null,2));await context?.close();await browser?.close();await new Promise(r=>server.close(r));}
