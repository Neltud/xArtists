import {waitForCityRenderer} from './check-game-market-entry.mjs';
import {waitForRead} from './check-game-poll.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {buildings} from '../public/game/city-map.mjs';
import {moduleWorld} from '../public/game/city-museum-world.mjs';
import {continuousModules} from '../public/game/city-rooms.mjs';

export async function checkInnerDoors(browser,origin){
 for(const mobile of [false,true]){
 const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:680,height:500},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'reduce'});
 try{
 await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(120000);
 const wait=(sel,t)=>page.locator(sel).filter({hasText:t}).waitFor({timeout:120000});
 const read=()=>page.locator('#map').evaluate(m=>({x:+m.dataset.localX,z:+m.dataset.localZ,zone:m.dataset.localZone}));
 const touch=mobile?await ctx.newCDPSession(page):null,stick=page.locator('#moveJoystick');
 async function move(dx,dz,work){
  if(mobile){const r=await stick.boundingBox(),c={x:r.x+r.width/2,y:r.y+r.height/2};await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[c]});
   try{await page.locator('#moveJoystick.joystick-active').waitFor({timeout:15000});await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:c.x+dx*r.width*.55,y:c.y+dz*r.height*.55}]});await work();}finally{await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  }else{const k=dx?(dx<0?'ArrowLeft':'ArrowRight'):(dz<0?'ArrowUp':'ArrowDown');await page.keyboard.down(k);try{await work()}finally{await page.keyboard.up(k)}}
 }
 await page.goto(origin+'/game/?place=studio',{waitUntil:'domcontentloaded'});await waitForCityRenderer(page,page.viewportSize(),120000);
 await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
 // The local Studio hall and wing have distinct model frames, but actual thresholds.
 await move(-1,0,()=>wait('#near','Atelier des matières'));await wait('#near','Franchir');console.log('automatic Studio door',mobile,await read());
 await page.screenshot({path:'/tmp/xa-inner-studio-'+(mobile?'mobile':'desktop')+'-open.png'});
 await move(0,1,()=>wait('#mode','Atelier des matières'));assert.equal(new URL(page.url()).searchParams.get('room'),'wing');
 console.log('actual Studio entered',mobile,await read());
 await page.screenshot({path:'/tmp/xa-inner-studio-'+(mobile?'mobile':'desktop')+'-entered.png'});
 // Camera rotates through 180° at receiving portal; reverse the held direction.
 await move(0,-1,()=>wait('#mode',/^Intérieur · RDC · Atelier des œuvres$/));
 await page.locator('#map[data-local-zone="hall"]').waitFor({state:'attached',timeout:120000});assert.equal(new URL(page.url()).searchParams.get('room'),null);
 console.log('actual Studio returned',mobile,await read());
 await wait('#near','Franchir');await page.locator('#enter').click();await wait('#mode','Atelier des matières');
 assert.equal(new URL(page.url()).searchParams.get('room'),'wing');assert.deepEqual(errors,[]);assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl').getError()),0);
 console.log('PASS Studio auto walk entry, physical return, E-assisted re-entry',mobile);
 }finally{await ctx.close()}
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),root=resolve(process.argv[2]||'dist');
 const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
 const server=createServer(async(req,res)=>{try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep)){res.writeHead(403).end();return}if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'}).end(await readFile(f))}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});await checkInnerDoors(browser,origin)}finally{await browser?.close();await new Promise(r=>server.close(r))}
}
