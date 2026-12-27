"""Offline native 50-frame/s film capture using the exact xArtists game renderer.
The sole stage-only change is the read-only director clock input; no game state,
geometry, physics, user data or network mutation. No title, dialogue or music.
"""
import argparse,asyncio,hashlib,json,pathlib,subprocess,threading,os
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from playwright.async_api import async_playwright

RAF=r"""
(() => {
  const request = window.requestAnimationFrame.bind(window);
  const cancel = window.cancelAnimationFrame.bind(window);
  let next = 1, paused = false, stamp = null, dispatching = false;
  const pending = new Map();
  window.requestAnimationFrame = callback => {
    if (typeof callback !== 'function') throw new TypeError('Expected animation callback');
    const id = next++, entry = {callback, native: null};
    pending.set(id, entry);
    if (!paused) entry.native = request(t => {
      if (!pending.delete(id)) return;
      stamp = t;
      callback(t);
    });
    return id;
  };
  window.cancelAnimationFrame = id => {
    const entry = pending.get(id);
    if (!entry) return;
    if (entry.native !== null) cancel(entry.native);
    pending.delete(id);
  };
  Object.defineProperty(window, '__xaOfflineRecorder', {value: Object.freeze({
    pause() {
      if (paused || dispatching || stamp === null || !pending.size)
        throw new Error('Normal animation startup not ready');
      paused = true;
      for (const entry of pending.values()) {
        if (entry.native !== null) cancel(entry.native);
        entry.native = null;
      }
      return {stamp, pending: pending.size};
    },
    step(ms) {
      if (!paused || dispatching || ms !== 20 || !pending.size)
        throw new Error('Invalid offline animation step');
      dispatching = true;
      stamp += ms;
      let callbacks = 0;
      try {
        for (const id of [...pending.keys()]) {
          const entry = pending.get(id);
          if (!entry) continue;
          pending.delete(id);
          callbacks++;
          entry.callback(stamp);
        }
      } finally { dispatching = false; }
      return {stamp, callbacks, pending: pending.size};
    }
  })});
})();
"""

SHOTS={
 '01-descent':(0,6), '02-orb':(6,12), '03-incarnation':(12,18),
 '04-walk':(18,24), '05-sculpture':(28,34), '06-museum':(51,57),
 '07-art':(67.8,73.8),
}
FPS=50;W,H=1920,1080
OLD='const t=film.at??film.clock.elapsed,p=heistCinematicPose'
NEW='const t=film.at===null?film.clock.elapsed:Number(window.__xaDirectorFrame??film.at),p=heistCinematicPose'

def require(ok,msg):
 if not ok: raise RuntimeError(msg)

def digest(b):return hashlib.sha256(b).hexdigest()

class LocalOnly(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_POST(self):self.send_error(405)

async def record(args):
 start,end=SHOTS[args.shot]; count=round((end-start)*FPS)
 root=pathlib.Path(args.root).resolve();out=pathlib.Path(args.output).resolve();out.mkdir(parents=True,exist_ok=True)
 city=root/'game/city.mjs'; raw=city.read_bytes();s=raw.decode('utf-8');require(s.count(OLD)==1,'director timestamp integration changed')
 patched=s.replace(OLD,NEW,1).encode('utf-8');city.write_bytes(patched)
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(LocalOnly,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{server.server_port}'
 frames=[]; errors=[];blocked=[];fps=FPS
 try:
  async with async_playwright() as pw:
   browser=await pw.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
   context=await browser.new_context(viewport={'width':W,'height':H},device_scale_factor=1,locale='fr-FR',reduced_motion='no-preference',accept_downloads=False,permissions=[])
   async def guard(route):
    if route.request.url.startswith(origin+'/') and route.request.method in ('GET','HEAD'): await route.continue_()
    else:blocked.append((route.request.method,route.request.url.split('?')[0]));await route.abort()
   await context.route('**/*',guard);await context.add_init_script(RAF)
   page=await context.new_page();page.on('pageerror',lambda e: errors.append(str(e)))
   res=await page.goto(origin+f'/game/?film=heist&filmAt={start}',wait_until='domcontentloaded',timeout=120000);require(res and res.ok,'game route failed')
   # Native CSS locator avoids unsafe-eval; keep the application CSP intact.
   await page.locator('#world[data-film-state="playing"]').wait_for(state="attached",timeout=120000)
   await page.locator('#qualityMode').evaluate("e=>{e.value='quality';e.dispatchEvent(new Event('change'))}")
   await page.evaluate('window.__xaOfflineRecorder.pause()')
   async def tick(t):
    d=await page.evaluate("""t=>{window.__xaDirectorFrame=t;const q=window.__xaOfflineRecorder.step(20),c=document.querySelector('#world'),d=c.dataset,r=c.getBoundingClientRect();return {tick:q.stamp,callbacks:q.callbacks,time:Number(d.filmTime),phase:d.filmPhase,state:d.filmState,actor:Number(d.filmActorDrawn),traffic:Number(d.filmTrafficDrawn),hdr:d.hdrEnvironment,audio:d.filmAudio,width:c.width,height:c.height,rect:[r.x,r.y,r.width,r.height],active:document.documentElement.classList.contains('film-active')};}""",t)
    require(d['active'] and d['state']=='playing' and abs(d['time']-t)<=.001 and d['callbacks']>=1,'real director frame not drawn: '+str(d))
    require(d['width']==W and d['height']==H and d['rect']==[0,0,W,H],'native backing/viewport mismatch: '+str(d))
    require(d['audio']=='silent','unexpected in-engine soundtrack');require(not errors,'browser exception: '+str(errors))
    return d
   # Warm the actual texture/probe pipeline at a short deterministic pre-roll.
   for i in range(72):await tick(start+(i+1)*.0001)
   enc=out/(args.shot+'.mp4');log=out/'encode.log'
   with log.open('wb') as err:
    proc=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',str(FPS),'-vcodec','mjpeg','-i','-','-an','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(enc)],stdin=subprocess.PIPE,stderr=err)
    try:
     for i in range(count):
      t=round(start+i/FPS,3);d=await tick(t);b=await page.screenshot(type='jpeg',quality=95,timeout=120000);d['sha256']=digest(b);frames.append(d);proc.stdin.write(b)
      if i in (0,count//2,count-1):(out/f'{args.shot}-{i:03}.jpg').write_bytes(b)
      if i%50==0:print(args.shot,i,'/',count,'game time',t,flush=True)
    finally:
     proc.stdin.close();code=proc.wait(timeout=180)
    require(code==0,'ffmpeg failed')
   require(len(frames)==count and len({f['sha256'] for f in frames})>=int(count*.90),'insufficient distinct native frame samples')
   require(not any(m not in ('GET','HEAD') for m,_ in blocked),'unexpected non-read-only request')
   await context.close();await browser.close()
  probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=width,height,r_frame_rate,nb_read_frames','-of','json',str(enc)]));media=probe['streams'][0]
  require(media['width']==W and media['height']==H and media['r_frame_rate']=='50/1' and int(media['nb_read_frames'])==count,'encoded cadence mismatch')
  (out/'evidence.json').write_text(json.dumps({'source_sha':args.source,'original_city_sha256':digest(raw),'capture_city_sha256':digest(patched),'clock_only_patch':True,'shot':args.shot,'start':start,'end':end,'native_fps':FPS,'frames':frames,'media':media,'mp4_sha256':digest(enc.read_bytes()),'blocked_requests':blocked,'errors':errors},indent=2));print('PASS native 50fps offline',args.shot,count,flush=True)
 finally:
  city.write_bytes(raw);server.shutdown();server.server_close()

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--root',required=True);p.add_argument('--output',required=True);p.add_argument('--shot',choices=SHOTS,required=True);p.add_argument('--source',required=True);asyncio.run(record(p.parse_args()))
