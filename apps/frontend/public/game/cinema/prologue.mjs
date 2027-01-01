// FR pilot. Never constructs a destination or decides whether a mission is open.
export function filmFor(url) {
  switch (url.pathname) {
    case '/game/heritage/trails/': {
      const site = url.searchParams.get('site')
      return ['teotihuacan','sacsayhuaman'].includes(site) ? site : null
    }
    case '/game/heritage/survey-experience/': {
      const site = url.searchParams.get('site')
      return ['gavrinis','locmariaquer'].includes(site) ? site : null
    }
    case '/game/heritage/giza/': return 'giza'
    case '/game/heritage/bucegi/': return 'bucegi'
    case '/game/heritage/sacsayhuaman/': return 'sacsayhuaman'
    default: return null
  }
}

let active = false
export function playPrologue(id, enter) {
  if (active) return
  if (!['city','teotihuacan','gavrinis','locmariaquer','giza','bucegi','sacsayhuaman'].includes(id)
      || matchMedia('(prefers-reduced-motion: reduce)').matches
      || globalThis.navigator?.connection?.saveData || !window.HTMLDialogElement) return enter()
  active = true
  const screen = document.createElement('dialog')
  screen.setAttribute('aria-label','Prologue de fiction')
  screen.style.cssText = 'position:fixed;inset:0;margin:0;padding:0;border:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:#050309'
  const video = document.createElement('video')
  video.playsInline = true
  video.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block'
  const skip = document.createElement('button')
  skip.textContent = 'Passer ›'
  skip.style.cssText = 'position:absolute;top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));background:#130e21dd;color:white;border:1px solid #fff6;border-radius:24px;padding:12px 20px;font:16px system-ui;cursor:pointer'
  screen.append(video,skip)
  document.body.append(screen)
  let done = false
  let timer
  function finish() {
    if (done) return
    done = true
    clearTimeout(timer)
    video.onerror = video.onended = null
    video.pause()
    video.removeAttribute('src')
    video.load()
    screen.remove()
    active = false
    enter()
  }
  async function show(name) {
    try {
      video.src = new URL('./'+name+'.mp4',import.meta.url).href
      await video.play()
    } catch { finish() }
  }
  skip.onclick = screen.oncancel = finish
  video.onerror = finish
  video.onended = () => {
    video.onended = finish
    show('passage')
  }
  timer = setTimeout(finish,14500)
  try {
    screen.showModal()
    skip.focus()
    show(id)
  } catch { finish() }
}

export function installAtlas(lang) {
  if (lang !== 'fr') return
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const a = event.target.closest?.('a[href]')
    if (!a || a.target || a.hasAttribute('download')) return
    const url = new URL(a.href, location.href)
    if (url.origin !== location.origin) return
    const id = filmFor(url)
    if (!id) return
    event.preventDefault()
    playPrologue(id, () => {
      if (a.isConnected && a.href === url.href) location.assign(url.href)
    })
  })
}
