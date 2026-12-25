"""Read-only real browser capture. No state injection, payments, wallet or simulated frame interpolation."""
import argparse, asyncio, hashlib, json, pathlib, re, subprocess, time, urllib.request
from playwright.async_api import async_playwright

BASE='https://xartists.art/'
SHOTS=[('city','game/','city'),('museum','game/?place=museum','room'),('market','game/?place=market','room'),('stadium','game/arena.html','stadium'),('secret','game/?place=secret-path','city')]

def command(args):
 return subprocess.run(args,check=True,capture_output=True,text=True)

def sha(file):
 return hashlib.sha256(file.read_bytes()).hexdigest()

def video_measure(path):
 p=json.loads(command(['ffprobe','-v','error','-select_streams','v:0','-count_frames','-show_entries','stream=width,height,r_frame_rate,nb_read_frames:format=duration','-of','json',str(path)]).stdout)
 v=p['streams'][0]; duration=float(p['format']['duration']); total=int(v['nb_read_frames'])
 out=command(['ffmpeg','-hide_banner','-loglevel','info','-i',str(path),'-vf','mpdecimate','-an','-f','null','-']).stderr
 frames=[int(x) for x in re.findall(r'frame=\s*(\d+)',out)]
 unique=frames[-1] if frames else 0
 return dict(width=v['width'],height=v['height'],encoded_fps=v['r_frame_rate'],duration=duration,frames=total,distinct_frames=unique,estimated_distinct_fps=round(unique/duration,2),sha256=sha(path))

async def shot(browser,root,profile,scene,seconds):
 name,path,kind=scene; width,height=(1280,720) if profile=='desktop' else (720,1280); folder=root/profile;folder.mkdir(parents=True,exist_ok=True)
 ctx=await browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1,locale='fr-FR',is_mobile=profile=='mobile',has_touch=profile=='mobile',record_video_dir=str(folder/'raw'),record_video_size={'width':width,'height':height},permissions=[],accept_downloads=False)
 async def read_only(route):
  req=route.request
  if req.method in ('GET','HEAD','OPTIONS') and req.url.startswith(BASE):await route.continue_()
  else:await route.abort('blockedbyclient')
 await ctx.route('**/*',read_only)
 page=await ctx.new_page(); created=time.monotonic(); errors=[]; page.on('pageerror',lambda e: errors.append(str(e)[:250])); result={'shot':name,'profile':profile,'url':BASE+path,'errors':errors,'input':'none','ready':False}
 start=None;end=None
 try:
  r=await page.goto(BASE+path,wait_until='domcontentloaded',timeout=60000);result['http']=r.status if r else None
  if kind=='stadium':
   stadium=page.locator('#arena[data-render="webgl"]');await stadium.wait_for(timeout=90000);await page.locator('#sport').select_option('football');await page.locator('#start').click();await page.locator('#arena[data-tick]:not([data-tick="0"])').wait_for(timeout=60000);result['athletes']=await stadium.get_attribute('data-athletes');result['tick_before']=int(await stadium.get_attribute('data-tick'))
  else:
   await page.locator('#renderStatus').filter(has_text='Ville 3D locale').wait_for(timeout=90000)
   result['mode_before']=await page.locator('#mode').inner_text();result['near_before']=await page.locator('#near').inner_text()
  await page.screenshot(path=str(folder/(name+'-before.png')),timeout=30000);result['ready']=True
  await page.evaluate('''() => {window.__xaTourRaf=[]; let stop=performance.now()+12000, prev=null; function watch(t){if(prev!==null)window.__xaTourRaf.push(t-prev);prev=t;if(t<stop)requestAnimationFrame(watch)}requestAnimationFrame(watch)}''')
  start=time.monotonic()-created
  if kind=='stadium':
   result['input']='start actual AI football';await page.wait_for_timeout(seconds*1000);result['tick_after']=int(await stadium.get_attribute('data-tick'));assert result['tick_after']>result['tick_before'],'game clock did not advance';result['score']=await stadium.get_attribute('data-score')
  else:
   if profile=='desktop':
    result['input']='actual ArrowUp';await page.keyboard.down('ArrowUp')
    try:await page.wait_for_timeout(seconds*1000)
    finally:await page.keyboard.up('ArrowUp')
   else:
    # Portrait alternative: the publicly supplied touch control, no position injection.
    stick=page.locator('#moveJoystick');await stick.wait_for(state='visible',timeout=15000);rect=await stick.bounding_box();assert rect
    client=await ctx.new_cdp_session(page);x=rect['x']+rect['width']/2;y=rect['y']+rect['height']/2
    result['input']='actual touch joystick';await client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    try:
     await client.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y-rect['height']*.48}]});await page.wait_for_timeout(seconds*1000)
    finally:await client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   result['mode_after']=await page.locator('#mode').inner_text();result['near_after']=await page.locator('#near').inner_text()
  end=time.monotonic()-created
  result['raf_ms']=await page.evaluate('window.__xaTourRaf.slice()');await page.screenshot(path=str(folder/(name+'-after.png')),timeout=30000)
 except Exception as e:result['error']=str(e)[:350]
 finally:
  v=page.video;await page.close();await ctx.close()
 raw=pathlib.Path(await v.path());result['raw_sha256']=sha(raw)
 if start is not None and end is not None and end-start>=2:
  out=folder/(name+'.mp4');command(['ffmpeg','-y','-loglevel','error','-ss',str(start),'-i',str(raw),'-t',str(min(end-start,seconds)),'-an','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',str(out)])
  result['measure']=video_measure(out);result['clip']=str(out)
  # This is encoded browser capture, not a 50-fps performance benchmark. Quality gate uses real unique frames.
  result['usable']=result['measure']['estimated_distinct_fps']>=15 and result['measure']['duration']>=seconds-.75 and not errors and not result.get('error')
 print(json.dumps({k:v for k,v in result.items() if k!='raf_ms'},ensure_ascii=False),flush=True);return result

async def main():
 p=argparse.ArgumentParser();p.add_argument('--expected-sha',required=True);p.add_argument('--pilot',action='store_true');p.add_argument('--output',default='xartists-game-tour');args=p.parse_args();root=pathlib.Path(args.output);root.mkdir(exist_ok=True)
 def stamp():return json.load(urllib.request.urlopen(BASE+'build-info.json?capture='+args.expected_sha,timeout=30))
 before=stamp();assert before['source_sha']==args.expected_sha and before.get('lia_live_trading') is False, 'unexpected public build'
 records=[]; async_scenes=[x for x in SHOTS if x[0] in ('market','stadium')] if args.pilot else SHOTS
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(headless=True,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
  try:
   for profile in (['desktop'] if args.pilot else ['desktop','mobile']):
    for scene in async_scenes:records.append(await shot(browser,root,profile,scene,4 if args.pilot else 6))
  finally:await browser.close()
 after=stamp();assert after['source_sha']==args.expected_sha,'public build changed during capture'
 for profile in ('desktop','mobile'):
  items=[r for r in records if r['profile']==profile]
  if items and all(r.get('usable') for r in items):
   listing=root/(profile+'-concat.txt');listing.write_text(''.join(f"file '{pathlib.Path(r['clip']).resolve()}'\n" for r in items));out=root/(profile+'-tour.mp4');command(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',str(listing),'-c','copy','-movflags','+faststart',str(out)])
 report={'source_sha':args.expected_sha,'pilot':args.pilot,'stamp':before,'records':records,'note':'Real public WebGL capture. Read-only. No music, title, narration, or artificial intermediate frames. No claim of 50 FPS.'};(root/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False));print('QUALITY',[(r['shot'],r.get('usable'),r.get('measure',{}).get('estimated_distinct_fps')) for r in records]);assert records and all(r.get('usable') for r in records),'Quality gate failed: do not use for marketing'

if __name__=='__main__':asyncio.run(main())
