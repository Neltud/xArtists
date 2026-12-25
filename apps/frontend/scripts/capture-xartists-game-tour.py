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
SHOTS = [('market', 'game/?place=market', 'room'), ('stadium', 'game/arena.html', 'stadium')]
WIDTH, HEIGHT, FPS, SECONDS = 1280, 720, 25, 2
COUNT = FPS * SECONDS
MIN_DISTINCT = 45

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


def crop_for(box):
    # The quality gate measures the actual canvas, not changing text around it.
    require(box and box['width'] >= 400 and box['height'] >= 200, 'Canvas too small or hidden')
    x = max(0, int(box['x']) + 1) // 2 * 2
    y = max(0, int(box['y']) + 1) // 2 * 2
    right = min(WIDTH, int(box['x'] + box['width'])) // 2 * 2
    bottom = min(HEIGHT, int(box['y'] + box['height'])) // 2 * 2
    w, h = right - x, bottom - y
    require(w >= 400 and h >= 200, 'Visible canvas too small')
    return f'crop={w}:{h}:{x}:{y}'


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
            and measure['canvas_distinct_frames'] >= MIN_DISTINCT)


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
    held = False
    started_wall = time.monotonic()
    try:
        response = await page.goto(BASE + path, wait_until='domcontentloaded', timeout=60000)
        result['http'] = response.status if response else None
        require(result['http'] == 200 and page.url == BASE + path, 'Unexpected navigation')
        if kind == 'stadium':
            canvas = page.locator('#arena[data-render="webgl"]')
            await canvas.wait_for(timeout=90000)
            await page.locator('#sport').select_option('football')
            await page.locator('#start').click()
            await page.locator('#arena[data-tick]:not([data-tick="0"])').wait_for(timeout=60000)
            result['athletes'] = await canvas.get_attribute('data-athletes')
            result['input'] = 'Actual start button, simulated AI football, no stakes'
        else:
            canvas = page.locator('#world')
            await page.locator('#renderStatus').filter(has_text='Ville 3D locale').wait_for(timeout=90000)
            result['mode_before'] = await page.locator('#mode').inner_text()
            result['near_before'] = await page.locator('#near').inner_text()
            result['input'] = 'Actual ArrowUp keyboard hold'
        await canvas.wait_for(state='visible', timeout=15000)
        initial_crop = crop_for(await canvas.bounding_box())
        # Actual visible startup screenshot, without changing application state.
        await page.screenshot(path=str(folder / 'before.png'), timeout=60000)
        result['ready'] = True
        paused = await page.evaluate('window.__xaOfflineRecorder.pause()')
        result['pause'] = paused
        if kind == 'stadium':
            result['tick_before'] = int(await canvas.get_attribute('data-tick'))
        else:
            await page.keyboard.down('ArrowUp')
            held = True
        capture_started = time.monotonic()
        for i in range(COUNT):
            tick = await page.evaluate('window.__xaOfflineRecorder.step(40)')
            require(tick['callbacks'] >= 1 and tick['pending'] >= 1, 'Real animation loop stopped')
            require(abs(tick['stamp'] - paused['stamp'] - (i + 1) * 40) <= 0.0001, 'Invalid animation timestamp')
            ticks.append(tick)
            frame = folder / f'{i:04d}.png'
            await page.screenshot(path=str(frame), timeout=60000)
            frame_hashes.append(sha(frame))
        result['capture_wall_seconds'] = round(time.monotonic() - capture_started, 3)
        if held:
            await page.keyboard.up('ArrowUp')
            held = False
        require(await canvas.is_visible(), 'Actual WebGL canvas disappeared')
        require(crop_for(await canvas.bounding_box()) == initial_crop, 'Canvas layout changed during shot')
        if kind == 'stadium':
            result['tick_after'] = int(await canvas.get_attribute('data-tick'))
            require(result['tick_after'] > result['tick_before'], 'Game clock did not advance')
            result['score'] = await canvas.get_attribute('data-score')
        else:
            require('Ville 3D locale' in await page.locator('#renderStatus').inner_text(), 'City WebGL lost')
            result['mode_after'] = await page.locator('#mode').inner_text()
            result['near_after'] = await page.locator('#near').inner_text()
        require(not errors, 'Page errors during capture')
        result['measure'], result['usable'] = encode_frames(folder, initial_crop, frame_hashes)
    except Exception as e:
        result['error'] = str(e)[:500]
        result['usable'] = False
    finally:
        if held:
            try:
                await page.keyboard.up('ArrowUp')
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
        result['frames'] = [{'file': f'{i:04d}.png', 'sha256': digest, 'animation': ticks[i]}
                            for i, digest in enumerate(frame_hashes)]
        (folder / 'proof.json').write_text(json.dumps(result, indent=2, ensure_ascii=False))
    print(json.dumps({k: v for k, v in result.items() if k != 'frames'}, ensure_ascii=False), flush=True)
    return result


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--expected-sha', required=True)
    parser.add_argument('--output', default='xartists-game-tour')
    parser.add_argument('--pilot', action='store_true', required=True)
    args = parser.parse_args()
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
    from playwright.async_api import async_playwright
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True, args=['--use-gl=angle', '--use-angle=swiftshader',
                                                              '--enable-unsafe-swiftshader', '--no-sandbox'])
        try:
            for scene in SHOTS:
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
    usable = pinned and len(records) == len(SHOTS) and all(r['usable'] for r in records)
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
    report = {'source_sha': args.expected_sha, 'pilot': True, 'stamp_before': before, 'stamp_after': after,
              'pinned': pinned, 'stamp_error': stamp_error, 'records': records, 'usable': usable,
              'note': 'Actual public WebGL frames sampled offline at 40 game-ms each. Not real-time performance or a 50 FPS claim. No synthetic frames, music, narration or title.'}
    (root / 'report.json').write_text(json.dumps(report, indent=2, ensure_ascii=False))
    print('QUALITY', [(r['shot'], r.get('usable'), r.get('measure', {}).get('estimated_canvas_distinct_fps')) for r in records])
    require(usable, 'Quality gate failed: do not use for marketing')


if __name__ == '__main__':
    asyncio.run(main())
