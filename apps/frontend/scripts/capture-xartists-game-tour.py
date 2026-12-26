"""Read-only, offline frame-by-frame public game capture. No interpolation or game-state injection."""
import argparse
import asyncio
import hashlib
import json
import pathlib
import re
import subprocess
import time
import urllib.request

BASE = 'https://xartists.art/'
PILOT_SHOTS = [('market', 'game/?place=market', 'room'), ('stadium', 'game/arena.html', 'stadium')]
TOUR_SHOTS = [
    ('street', 'game/', 'street'),
    ('water', 'game/?place=water-memory', 'water'),
    ('museum', 'game/?place=museum', 'museum'),
    ('library', 'game/?place=editions', 'library'),
    *PILOT_SHOTS,
]
INTERIORS = {'room', 'museum', 'library'}
EXPECTED_DISTRICT = {'room': 'Marketplace NFT', 'museum': 'Musée xArtists',
                     'library': 'Bibliothèque des civilisations · Éditions',
                     'water': 'La mémoire des eaux'}
WIDTH, HEIGHT, FPS, SECONDS = 1280, 720, 25, 2
COUNT = FPS * SECONDS
MIN_DISTINCT = 45
OPENING_SHOTS = [('opening', 'game/', 'street')]
def opening_parameters():
    # 1080p output and native 1:1 WebGL backing, 4s continuous movement.
    # This is film cadence, not a 50 i/s real-time performance claim.
    global WIDTH, HEIGHT, FPS, SECONDS, COUNT, MIN_DISTINCT
    WIDTH, HEIGHT, FPS, SECONDS = 1920, 1080, 25, 4
    COUNT, MIN_DISTINCT = FPS * SECONDS, 90


# Preserve native startup rAF. Once the actual page is ready, pause only this
# document's rAF callbacks and dispatch the original callbacks once per frame
# on the normal rAF timestamp axis. New callbacks wait for the following tick;
# cancellations, including cancellation during dispatch, are respected.
# Never alter performance.now, Date, timers, WebGL, player state or physics.
RAF = r"""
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
      if (!paused || dispatching || ms !== 40 || !pending.size)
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


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def command(args):
    return subprocess.run(args, check=True, capture_output=True, text=True)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


# Inspect the actual canvas and overlapping DOM paint, without changing
# styles, hiding HUD, or altering any game state. The label canvas is
# transparent; conservatively exclude every 32-pixel tile with nonzero alpha.
GEOMETRY = r"""
canvas => {
  const box = el => {
    const r = el.getBoundingClientRect();
    return {x:r.x,y:r.y,width:r.width,height:r.height};
  };
  const visible = el => {
    const style = getComputedStyle(el), r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && el.getClientRects().length > 0 &&
      style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0;
  };
  if (!visible(canvas)) throw Error('Canvas no longer visible');
  const exclusions = [];
  for (const el of canvas.parentElement.children) {
    if (el === canvas || !visible(el)) continue;
    if (el.id === 'labels') {
      const r=box(el), w=el.width, h=el.height;
      if (!w || !h) continue;
      const data=el.getContext('2d').getImageData(0,0,w,h).data, tile=32;
      for(let y=0;y<h;y+=tile) for(let x=0;x<w;x+=tile) {
        const right=Math.min(w,x+tile), bottom=Math.min(h,y+tile);
        let occupied=false;
        for(let v=y;v<bottom&&!occupied;v++) for(let u=x;u<right;u++) {
          if(data[4*(v*w+u)+3]!==0){occupied=true;break;}
        }
        if(occupied) exclusions.push({id:'labels:alpha', x:r.x+x/w*r.width, y:r.y+y/h*r.height,
          width:(right-x)/w*r.width, height:(bottom-y)/h*r.height});
      }
    } else {
      exclusions.push({id:el.id||el.tagName, ...box(el)});
    }
  }
  return {canvas:box(canvas),exclusions,backing:{width:canvas.width,height:canvas.height},sky:canvas.dataset.skyWeather||null};
}
"""


def rect(box, pad=0):
    # All measured boxes use viewport coordinates. Clip to the actual frame.
    import math
    require(box and all(isinstance(box.get(k), (int, float)) and math.isfinite(box[k])
                        for k in ('x', 'y', 'width', 'height')), 'Invalid measured box')
    require(box['width'] >= 0 and box['height'] >= 0, 'Invalid measured size')
    return (max(0, box['x'] - pad), max(0, box['y'] - pad),
            min(WIDTH, box['x'] + box['width'] + pad), min(HEIGHT, box['y'] + box['height'] + pad))


def stable_canvas_crop(samples):
    """Largest stable even rectangle, excluding all observed overlay pixels."""
    import math
    require(len(samples) == COUNT and all(len(pair) == 2 for pair in samples), 'Missing per-frame geometry')
    snapshots = [item for pair in samples for item in pair]
    canvas = [rect(item['canvas']) for item in snapshots]
    require(all(r[2]-r[0] >= 400 and r[3]-r[1] >= 200 for r in canvas), 'Visible canvas too small')
    # A stable crop may absorb ordinary toast/layout shifts, not a moving or
    # dramatically resized recording viewport. Check both edges and overlap.
    require(all(max(r[j] for r in canvas)-min(r[j] for r in canvas) <= 48 for j in range(4)),
            'Excessive canvas layout movement')
    require(all(max(abs(a-b) for a,b in zip(canvas[i],canvas[i+1])) <= 2
                for i in range(0,len(canvas),2)), 'Canvas moved during screenshot')
    common = (max(r[0] for r in canvas), max(r[1] for r in canvas),
              min(r[2] for r in canvas), min(r[3] for r in canvas))
    cw,ch=common[2]-common[0],common[3]-common[1]
    require(cw*ch >= .88*max((r[2]-r[0])*(r[3]-r[1]) for r in canvas),
            'Insufficient stable canvas overlap')
    # 8px grid and a 2px margin conservatively avoid edge antialiasing and
    # every visible HUD/DOM overlay union. Static intersection is measured
    # only, not a crop/reposition of delivered screenshots.
    grid=8
    x0=math.ceil((common[0]+2)/grid); x1=math.floor((common[2]-2)/grid)
    y0=math.ceil((common[1]+2)/grid); y1=math.floor((common[3]-2)/grid)
    cols,rows=x1-x0,y1-y0
    require(cols>0 and rows>0,'No stable canvas interior')
    blocked=[[False]*cols for _ in range(rows)]
    exclusion_rects={rect(e,2) for item in snapshots for e in item['exclusions']}
    for l,t,r,b in exclusion_rects:
        if r<=l or b<=t:continue
        L=max(0,math.floor(l/grid)-x0); R=min(cols,math.ceil(r/grid)-x0)
        T=max(0,math.floor(t/grid)-y0); B=min(rows,math.ceil(b/grid)-y0)
        for y in range(T,B):
            for x in range(L,R):blocked[y][x]=True
    # Largest all-clear rectangle in row histogram; prefer center of canvas
    # when equal areas. No known HUD area can contribute to distinction.
    heights=[0]*cols; best=None; best_key=None
    for y,row in enumerate(blocked):
        heights=[0 if occupied else heights[x]+1 for x,occupied in enumerate(row)]
        stack=[]
        for x,h in enumerate(heights+[0]):
            left=x
            while stack and stack[-1][1]>h:
                l,H=stack.pop()
                W=x-l; L=(x0+l)*grid; T=(y0+y-H+1)*grid; w=W*grid; height=H*grid
                # Skip narrow/tiny strips even if area is relatively large.
                if w>=400 and height>=160 and w>=.50*cw and height>=.40*ch:
                    distance=abs(L+w/2-(common[0]+common[2])/2)+abs(T+height/2-(common[1]+common[3])/2)
                    key=(w*height,-distance)
                    if best_key is None or key>best_key:best=(L,T,w,height);best_key=key
                left=l
            if not stack or stack[-1][1]<h:stack.append((left,h))
    if not best or best[2]*best[3]<.40*cw*ch:
        # Keep the original quality threshold. Explain which actual overlays
        # and common-canvas extent prevented a valid composition.
        from collections import Counter
        kinds=Counter(e['id'] for item in snapshots for e in item['exclusions'])
        best_fraction=round(best[2]*best[3]/(cw*ch),4) if best else 0
        raise RuntimeError(f'No meaningful HUD-free stable canvas region: common={common}, '
                           f'best_fraction={best_fraction}, overlays={dict(kinds)}')
    l,t,w,h=best
    require(all(r<=l or b<=t or a>=l+w or c>=t+h for a,c,r,b in exclusion_rects),
            'Selected quality crop intersects an overlay')
    return f'crop={w}:{h}:{l}:{t}', {'common_canvas':common,'region':[l,t,w,h],
        'region_fraction':round(w*h/(cw*ch),4),'sample_count':len(snapshots),
        'max_edge_shift_px':max(max(r[j] for r in canvas)-min(r[j] for r in canvas) for j in range(4)),
        'exclusion_rectangles':len(exclusion_rects)}


def validate_opening_quality(geometry, ticks):
    # Every rendered sample, not the configured viewport alone, must be
    # native-sized WebGL with the chosen simulated sky. No interpolation.
    require(len(geometry) == COUNT and len(ticks) == COUNT, 'Incomplete opening render evidence')
    for pair in geometry:
        require(len(pair) == 2, 'Missing screenshot bracketing')
        for sample in pair:
            back, canvas = sample['backing'], sample['canvas']
            require(back['width'] >= 1800 and back['height'] >= 640 and
                    back['width'] >= canvas['width']*.99 and back['height'] >= canvas['height']*.99,
                    'Actual 1:1 WebGL quality is below opening gate')
            require(sample['sky'] == 'Nuageux', 'Real dynamic simulated cloud state lost')
    poses = [t['scene_before'] for t in ticks]
    require(all(t['scene_before'] == t['scene_after'] for t in ticks), 'Real camera moved during held frame')
    require(len(set(poses)) >= MIN_DISTINCT and
            1 + sum(a != b for a,b in zip(poses, poses[1:])) >= MIN_DISTINCT,
            'Camera does not show enough actual consecutive walk motion')
    return {'native_backing_minimum':[min(s['backing']['width'] for pair in geometry for s in pair),
              min(s['backing']['height'] for pair in geometry for s in pair)],
            'simulated_sky':'Nuageux','distinct_camera_samples':len(set(poses)),
            'consecutive_camera_changes':1 + sum(a != b for a,b in zip(poses,poses[1:]))}


def raw_crop_measure(folder, crop):
    # Hash actual uncompressed RGB crop pixels, before video compression.
    # This is a separate timing/identity proof; mpdecimate still enforces
    # perceptible motion in the encoded result.
    log = command(['ffmpeg', '-v', 'error', '-framerate', str(FPS),
                   '-start_number', '0', '-i', str(folder / '%04d.png'),
                   '-frames:v', str(COUNT), '-vf', crop, '-pix_fmt', 'rgb24',
                   '-f', 'framehash', '-hash', 'sha256', '-']).stdout
    hashes = [l.rsplit(',', 1)[-1].strip() for l in log.splitlines() if l and not l.startswith('#')]
    require(len(hashes) == COUNT and all(re.fullmatch(r'[0-9a-f]{64}', h) for h in hashes),
            'Missing uncompressed crop frame hashes')
    transitions = 1 + sum(a != b for a,b in zip(hashes, hashes[1:]))
    return dict(raw_crop_hashes=hashes, raw_crop_unique=len(set(hashes)),
                raw_crop_consecutive_changes=transitions)


def video_measure(path, crop):
    info = json.loads(command([
        'ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_frames',
        '-show_entries', 'stream=width,height,r_frame_rate,nb_read_frames:format=duration', '-of', 'json', str(path)
    ]).stdout)
    v = info['streams'][0]
    duration = float(info['format']['duration'])
    total = int(v['nb_read_frames'])
    log = command(['ffmpeg', '-hide_banner', '-loglevel', 'info', '-i', str(path),
                   '-vf', crop + ',mpdecimate', '-fps_mode', 'vfr', '-an', '-f', 'null', '-']).stderr
    frames = [int(x) for x in re.findall(r'frame=\s*(\d+)', log)]
    distinct = frames[-1] if frames else 0
    return dict(width=v['width'], height=v['height'], encoded_fps=v['r_frame_rate'], duration=duration,
                frames=total, canvas_distinct_frames=distinct, estimated_canvas_distinct_fps=round(distinct / duration, 2),
                canvas_crop=crop, sha256=sha(path))


def validate_measure(measure, frame_hashes):
    return (len(frame_hashes) == COUNT and len(set(frame_hashes)) >= MIN_DISTINCT
            and measure['width'] == WIDTH and measure['height'] == HEIGHT
            and measure['encoded_fps'] == f'{FPS}/1' and measure['frames'] == COUNT
            and abs(measure['duration'] - SECONDS) <= 0.001
            and measure['canvas_distinct_frames'] >= MIN_DISTINCT
            and measure['raw_crop_unique'] >= MIN_DISTINCT
            and measure['raw_crop_consecutive_changes'] >= MIN_DISTINCT)


def encode_frames(folder, crop, hashes):
    candidate = folder / '.candidate.mp4'
    final = folder / '.accepted.mp4'
    try:
        # Exactly one PNG per actual engine tick, no interpolation, fps
        # conversion, synthetic frames, speed adjustment, narration or music.
        command(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS),
                 '-start_number', '0', '-i', str(folder / '%04d.png'),
                 '-frames:v', str(COUNT), '-fps_mode', 'passthrough',
                 '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19',
                 '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(candidate)])
        measure = video_measure(candidate, crop)
        measure.update(raw_crop_measure(folder, crop))
        usable = validate_measure(measure, hashes)
        if usable:
            candidate.replace(final)
        return measure, usable
    finally:
        candidate.unlink(missing_ok=True)


async def shot(browser, root, scene):
    name, path, kind = scene
    folder = root / name
    # Never accidentally reuse frames or a prior accepted clip.
    folder.mkdir(parents=True, exist_ok=False)
    ctx = await browser.new_context(viewport={'width': WIDTH, 'height': HEIGHT}, device_scale_factor=1,
                                    locale='fr-FR', permissions=[], accept_downloads=False,
                                    service_workers='block', reduced_motion='no-preference')
    async def read_only(route):
        req = route.request
        if req.method in ('GET', 'HEAD', 'OPTIONS') and req.url.startswith(BASE):
            await route.continue_()
        else:
            await route.abort('blockedbyclient')
    await ctx.route('**/*', read_only)
    await ctx.add_init_script(RAF)
    page = await ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)[:250]))
    result = {'shot': name, 'url': BASE + path, 'errors': errors, 'ready': False, 'usable': False,
              'clock': 'offline app rAF steps, 40 ms per frame; not real-time FPS'}
    frame_hashes = []
    ticks = []
    geometry = []
    held = None
    joystick_held = False
    started_wall = time.monotonic()
    try:
        response = await page.goto(BASE + path, wait_until='domcontentloaded', timeout=60000)
        result['http'] = response.status if response else None
        require(result['http'] == 200 and page.url == BASE + path, 'Unexpected navigation')
        if kind == 'stadium':
            canvas = page.locator('#arena[data-render="webgl"]')
            await canvas.wait_for(timeout=90000)
            await page.locator('#sport').select_option('football')
            # Real player camera is closer to the pitch and increases the
            # projected motion of actual athletes, without changing simulation.
            await page.locator('#mode').click()
            await page.locator('#start').click()
            await canvas.scroll_into_view_if_needed()
            # Focus away from the toolbar (the game's keyboard handler ignores
            # events on buttons). This is a normal canvas click.
            await canvas.click(position={'x': 500, 'y': 230})
            # CSS attribute locator polling does not compile a JS string
            # (the live site's script CSP correctly forbids unsafe-eval).
            await page.locator('#arena[data-stadium-view="player"]').wait_for(
                state='visible', timeout=15000)
            await page.locator('#arena[data-tick]:not([data-tick="0"])').wait_for(timeout=60000)
            result['athletes'] = await canvas.get_attribute('data-athletes')
            result['input'] = 'Actual player camera, start button, ArrowRight hold; AI teams, no stakes'
        else:
            canvas = page.locator('#world')
            await page.locator('#renderStatus').filter(has_text='Ville 3D locale').wait_for(timeout=90000)
            result['district_before'] = await page.locator('#district').inner_text()
            result['mode_before'] = await page.locator('#mode').inner_text()
            result['near_before'] = await page.locator('#near').inner_text()
            if kind in EXPECTED_DISTRICT:
                require(result['district_before'] == EXPECTED_DISTRICT[kind], 'Unexpected actual game district')
            require(result['mode_before'].startswith('Intérieur') if kind in INTERIORS
                    else result['mode_before'] == 'À pied', 'Unexpected actual movement mode')
            result['input'] = {
                'room': 'Actual eye-height camera, 110px mouse orbit, 46% analog lateral joystick walk',
                'museum': 'Actual eye-height camera, 45px orbit, forward analog walk in museum corridor',
                'library': 'Actual eye-height camera, 105px side orbit, PageUp vault view, forward analog walk toward library stacks',
                'street': 'Actual third-person camera and ArrowUp walk from normal new-game spawn',
                'water': 'Actual authored quay arrival camera and 65% forward analog stroll along canal',
            }[kind]
        await canvas.wait_for(state='visible', timeout=15000)
        # Let the normal discovery UI's transient toast expire before
        # freezing the application clock. No CSS override or hidden HUD.
        if name == 'opening':
            # Real settings menu, which is part of the production game. No
            # CSS hiding, fake weather feed, wallet, debug or camera injection.
            tools = page.locator('.play-more>summary')
            await tools.click()
            await page.locator('#qualityMode').select_option('quality')
            await page.locator('#skyMode').select_option('cloud')
            ambient = page.locator('#ambientToggle')
            if await ambient.get_attribute('aria-pressed') == 'true':
                await ambient.click()
            require(await ambient.get_attribute('aria-pressed') == 'false', 'Ambient sound must be muted')
            require(await page.locator('#qualityMode').input_value() == 'quality' and
                    await page.locator('#skyMode').input_value() == 'cloud', 'Native quality/sky selection not applied')
            await tools.click()
            await page.locator('#world[data-sky-weather="Nuageux"]').wait_for(timeout=15000)
            result['input'] = 'Native Qualité, simulated Nuageux, muted, third-person continuous 35% forward analog walk'
            result['quality_selection'] = 'quality'
            result['weather_selection'] = 'cloud (simulated)'
        if kind != 'stadium':
            await page.locator('#discoveryToast').wait_for(state='hidden', timeout=15000)
        await page.evaluate('document.fonts.ready.then(() => true)')
        if kind in INTERIORS:
            # Real eye-height control on all indoor scenes; choose a different
            # architectural composition in each. No HUD visibility/style changes.
            await page.keyboard.press('c')
            await page.locator('#world[data-camera-mode="eyes"]').wait_for(
                state='visible', timeout=15000)
            if kind in {'room', 'museum', 'library'}:
                box = await canvas.bounding_box()
                require(box is not None, 'Missing city canvas')
                x, y = box['x'] + box['width']*.50, box['y'] + box['height']*.78
                await page.mouse.move(x, y)
                await page.mouse.down()
                try:
                    orbit = {'room':110, 'museum':45, 'library':105}[kind]
                    await page.mouse.move(x+orbit, y, steps=8)
                finally:
                    await page.mouse.up()
            if kind == 'library':
                await page.keyboard.press('PageUp')
            # Capture only after native rendering of the actual camera input.
            await page.wait_for_timeout(260)
        elif kind != 'stadium':
            await page.locator('#world[data-camera-mode="follow"]').wait_for(
                state='visible', timeout=15000)
        # Actual visible startup screenshot, without changing application state.
        await page.screenshot(path=str(folder / 'before.png'), timeout=60000)
        result['ready'] = True
        paused = await page.evaluate('window.__xaOfflineRecorder.pause()')
        result['pause'] = paused
        if kind == 'stadium':
            result['tick_before'] = int(await canvas.get_attribute('data-tick'))
        else:
            result['camera_before'] = await canvas.get_attribute('data-camera-eye')
        if kind == 'stadium':
            held = 'ArrowRight'
            await page.keyboard.down(held)
        elif kind == 'street' and name != 'opening':
            held = 'ArrowUp'
            await page.keyboard.down(held)
        else:
            # Actual public analog joystick, with its native pointer capture.
            # V3's first 37 frames cleared 45.87% stable canvas; the 38th
            # approached a new label/terminal region after travelling 2.35m.
            # A continuous 46% lateral stroll keeps the intended side-aisle
            # composition for the whole 2s, rather than reducing cadence,
            # stopping the camera or removing interface elements.
            stick = page.locator('#moveJoystick')
            box = await stick.bounding_box()
            thumb = await stick.locator('.joystick-thumb').bounding_box()
            require(box is not None and thumb is not None, 'Actual joystick unavailable')
            radius = max(1, (box['width']-thumb['width'])/2-4)
            magnitude = .35 if name == 'opening' else (.65 if kind == 'water' else .46)
            travel = .14 + .86*magnitude  # actual published joystick deadzone
            x, y = box['x']+box['width']/2, box['y']+box['height']/2
            result['joystick'] = {'radius_px':radius,'travel_fraction':travel,'target_magnitude':magnitude,
                                  'direction':'left' if kind == 'room' else 'forward'}
            await page.mouse.move(x, y)
            await page.mouse.down()
            joystick_held = True
            if kind == 'room':
                await page.mouse.move(x-radius*travel, y)
            else:
                await page.mouse.move(x, y-radius*travel)
            await page.locator('#moveJoystick.joystick-active').wait_for(
                state='visible', timeout=5000)
        capture_started = time.monotonic()
        for i in range(COUNT):
            tick = await page.evaluate('window.__xaOfflineRecorder.step(40)')
            require(tick['callbacks'] >= 1 and tick['pending'] >= 1, 'Real animation loop stopped')
            require(abs(tick['stamp'] - paused['stamp'] - (i + 1) * 40) <= 0.0001, 'Invalid animation timestamp')
            ticks.append(tick)
            frame = folder / f'{i:04d}.png'
            geometry_before = await canvas.evaluate(GEOMETRY)
            field = 'data-tick' if kind == 'stadium' else 'data-camera-eye'
            current = await canvas.get_attribute(field)
            tick['scene_before'] = current
            await page.screenshot(path=str(frame), timeout=60000)
            geometry_after = await canvas.evaluate(GEOMETRY)
            tick['scene_after'] = await canvas.get_attribute(field)
            geometry.append((geometry_before, geometry_after))
            frame_hashes.append(sha(frame))
            require(current is not None and current == tick['scene_after'],
                    'Scene changed during frozen screenshot')
        result['capture_wall_seconds'] = round(time.monotonic() - capture_started, 3)
        if held:
            await page.keyboard.up(held)
            held = None
        if joystick_held:
            await page.mouse.up()
            joystick_held = False
        require(await canvas.is_visible(), 'Actual WebGL canvas disappeared')
        if kind == 'stadium':
            result['tick_after'] = int(await canvas.get_attribute('data-tick'))
            actual_ticks = [int(t['scene_before']) for t in ticks]
            require(len(actual_ticks) == COUNT and all(b > a for a,b in zip(
                [result['tick_before']] + actual_ticks[:-1], actual_ticks)),
                'Stadium did not present a new tick in every actual screenshot')
            require(result['tick_after'] == actual_ticks[-1] and
                    59 <= result['tick_after'] - result['tick_before'] <= 61,
                    'Unexpected 30 Hz match clock advance')
            result['score'] = await canvas.get_attribute('data-score')
        else:
            require('Ville 3D locale' in await page.locator('#renderStatus').inner_text(), 'City WebGL lost')
            result['district_after'] = await page.locator('#district').inner_text()
            result['mode_after'] = await page.locator('#mode').inner_text()
            result['near_after'] = await page.locator('#near').inner_text()
            result['camera_after'] = await canvas.get_attribute('data-camera-eye')
            require(result['mode_after'] == result['mode_before'] and
                    await canvas.get_attribute('data-camera-mode') == ('eyes' if kind in INTERIORS else 'follow'),
                    'City camera left the intended actual movement mode')
            if kind in EXPECTED_DISTRICT:
                require(result['district_after'] == EXPECTED_DISTRICT[kind],
                        'City camera left the intended district')
            import math
            def eye(value):
                values = [float(v) for v in value.split(',')]
                require(len(values) == 3 and all(math.isfinite(v) for v in values),
                        'Invalid real camera position')
                return values
            require(math.dist(eye(result['camera_before']), eye(result['camera_after'])) >= 1.0,
                    'Actual city camera did not move at least one metre')
        require(not errors, 'Page errors during capture')
        crop, result['geometry_gate'] = stable_canvas_crop(geometry)
        if name == 'opening':
            result['opening_quality'] = validate_opening_quality(geometry, ticks)
        result['measure'], result['usable'] = encode_frames(folder, crop, frame_hashes)
    except Exception as e:
        result['error'] = str(e)[:500]
        result['usable'] = False
    finally:
        if joystick_held:
            try:
                await page.mouse.up()
            except Exception:
                pass
        if held:
            try:
                await page.keyboard.up(held)
            except Exception:
                pass
        try:
            await ctx.close()
        except Exception as e:
            result['error'] = str(e)[:500]
            result['usable'] = False
        if errors or not result['usable']:
            result['usable'] = False
            (folder / '.accepted.mp4').unlink(missing_ok=True)
        result['wall_seconds'] = round(time.monotonic() - started_wall, 3)
        result['frames'] = [{'file': f'{i:04d}.png', 'sha256': digest, 'animation': ticks[i],
                              'geometry': geometry[i]}
                            for i, digest in enumerate(frame_hashes)]
        (folder / 'proof.json').write_text(json.dumps(result, indent=2, ensure_ascii=False))
    print(json.dumps({k: v for k, v in result.items() if k != 'frames'}, ensure_ascii=False), flush=True)
    return result


def decoded_frame_hashes(path):
    stream = command(['ffmpeg','-v','error','-i',str(path),'-map','0:v:0',
                      '-pix_fmt','yuv420p','-fps_mode','passthrough',
                      '-f','framehash','-hash','sha256','-']).stdout
    hashes = [l.rsplit(',',1)[-1].strip() for l in stream.splitlines() if l and not l.startswith('#')]
    require(hashes and all(re.fullmatch(r'[0-9a-f]{64}', h) for h in hashes),
            'Missing decoded video frame hashes')
    return hashes


def assemble_tour(root, records):
    # All records have individually passed geometry, original RGB hashes,
    # perceptual difference, dimensions, cadence and duration. Join in the
    # declared narrative order with exact encoded frame packets: no resampling,
    # synthetic frames, speed changes, crossfades, titles or sound.
    require([r['shot'] for r in records] == [s[0] for s in TOUR_SHOTS] and
            all(r['usable'] for r in records), 'Tour requires every accepted shot')
    playlist = root / 'tour-concat.txt'
    playlist.write_text(''.join(f"file '{r['shot']}/.accepted.mp4'\n" for r in records))
    candidate = root / '.tour-candidate.mp4'
    try:
        # concat's safe mode forbids hidden path components; names above are
        # exact fixed TOUR_SHOTS IDs, never user or URL strings. Allow only the
        # local file protocol and keep .accepted inputs hidden until all pass.
        command(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0',
                 '-protocol_whitelist','file','-i',str(playlist),
                 '-map','0:v:0','-c','copy','-an','-movflags','+faststart',str(candidate)])
        info = json.loads(command(['ffprobe','-v','error','-count_frames','-show_entries',
            'stream=codec_name,codec_type,width,height,r_frame_rate,nb_read_frames:format=duration',
            '-of','json',str(candidate)]).stdout)
        streams = info['streams']
        require(len(streams) == 1 and streams[0]['codec_type'] == 'video', 'Tour must be silent video only')
        v = streams[0]
        require(v['codec_name'] == 'h264' and v['width'] == WIDTH and v['height'] == HEIGHT and
                v['r_frame_rate'] == f'{FPS}/1' and int(v['nb_read_frames']) == len(records)*COUNT and
                abs(float(info['format']['duration'])-len(records)*SECONDS) <= .001,
                'Concatenated real frame count or duration changed')
        expected = [digest for r in records
                    for digest in decoded_frame_hashes(root / r['shot'] / '.accepted.mp4')]
        actual = decoded_frame_hashes(candidate)
        require(len(expected) == len(records)*COUNT and actual == expected,
                'Concatenation changed the decoded frame sequence')
        final = root / 'xArtists-game-tour.mp4'
        candidate.replace(final)
        return {'file':str(final),'sha256':sha(final),'frames':len(records)*COUNT,
                'duration':len(records)*SECONDS,'encoded_fps':FPS,'audio':False,
                'shots':[r['shot'] for r in records], 'decoded_frame_hashes':actual}
    finally:
        candidate.unlink(missing_ok=True)


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--expected-sha', required=True)
    parser.add_argument('--output', default='xartists-game-tour')
    scope = parser.add_mutually_exclusive_group(required=True)
    scope.add_argument('--pilot', action='store_true')
    scope.add_argument('--tour', action='store_true')
    scope.add_argument('--library', action='store_true')
    scope.add_argument('--opening', action='store_true')
    args = parser.parse_args()
    if args.opening:
        opening_parameters()
    require(re.fullmatch(r'[0-9a-f]{40}', args.expected_sha), 'Expected a full public source SHA')
    root = pathlib.Path(args.output)
    root.mkdir(exist_ok=False)
    def stamp():
        request = urllib.request.Request(BASE + 'build-info.json?capture=' + args.expected_sha + '&t=' + str(time.time_ns()),
                                        headers={'Cache-Control': 'no-cache'})
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.load(response)
    before = stamp()
    require(before['source_sha'] == args.expected_sha and before.get('lia_live_trading') is False, 'Unexpected public build')
    records = []
    shots = OPENING_SHOTS if args.opening else (PILOT_SHOTS if args.pilot else ([s for s in TOUR_SHOTS if s[0]=='library'] if args.library else TOUR_SHOTS))
    from playwright.async_api import async_playwright
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True, args=['--use-gl=angle', '--use-angle=swiftshader',
                                                              '--enable-unsafe-swiftshader', '--no-sandbox'])
        try:
            for scene in shots:
                records.append(await shot(browser, root, scene))
        finally:
            await browser.close()
    stamp_error = None
    try:
        after = stamp()
    except Exception as e:
        after = {}
        stamp_error = str(e)[:500]
    pinned = after.get('source_sha') == args.expected_sha and after.get('lia_live_trading') is False
    usable = pinned and len(records) == len(shots) and all(r['usable'] for r in records)
    tour = None
    assembly_error = None
    if usable and args.tour:
        try:
            tour = assemble_tour(root, records)
        except Exception as e:
            assembly_error = str(e)[:500]
            usable = False
            (root / 'xArtists-game-tour.mp4').unlink(missing_ok=True)
    # A one-shot pass is not approval for the entire pilot: keep encoded
    # candidates hidden until both scenes and the final public stamp pass.
    for record in records:
        folder = root / record['shot']
        candidate = folder / '.accepted.mp4'
        if usable:
            clip = folder / 'clip.mp4'
            candidate.replace(clip)
            record['clip'] = str(clip)
        else:
            candidate.unlink(missing_ok=True)
            record['usable'] = False
        (folder / 'proof.json').write_text(json.dumps(record, indent=2, ensure_ascii=False))
    report = {'source_sha': args.expected_sha, 'pilot': args.pilot, 'targeted_library':args.library, 'tour':tour,
              'stamp_before': before, 'stamp_after': after,
              'pinned': pinned, 'stamp_error': stamp_error, 'assembly_error':assembly_error,
              'targeted_opening':args.opening, 'review_required_before_marketing':True,
              'records': records, 'usable': usable,
              'note': 'Actual public WebGL frames sampled offline at 40 game-ms each. Not real-time performance or a 50 FPS claim. No synthetic frames, music, narration or title.'}
    (root / 'report.json').write_text(json.dumps(report, indent=2, ensure_ascii=False))
    print('QUALITY', [(r['shot'], r.get('usable'), r.get('measure', {}).get('estimated_canvas_distinct_fps')) for r in records])
    require(usable, 'Quality gate failed: do not use for marketing')


if __name__ == '__main__':
    asyncio.run(main())
