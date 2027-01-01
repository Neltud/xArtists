import {playPrologue} from './prologue.mjs'
let replay = false
document.addEventListener('click', event => {
  if (replay || event.defaultPrevented || event.button) return
  const button = event.target.closest?.('[data-start-journey="chroniques-xartists"]')
  const lang = new URLSearchParams(location.search).get('lang') || document.documentElement.lang
  if (!button || lang !== 'fr') return
  event.preventDefault()
  event.stopImmediatePropagation()
  playPrologue('city', () => {
    replay = true
    try { if (button.isConnected && !button.disabled) button.click() }
    finally { replay = false }
  })
}, true)
