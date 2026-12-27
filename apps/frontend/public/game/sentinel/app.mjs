import {resolve, inspect, radar} from './network.mjs'

const byId = id => document.getElementById(id)
const clock = () => new Date().toLocaleTimeString('fr-FR')
const short = name => name.slice(0,8)+'…'+name.slice(-6)
const result = byId('result'), notice = byId('notice'), watch = byId('watch')
const sample = new Map()
let request, timer, address, previous

function line(parent, tag, text) {
  const node = document.createElement(tag)
  node.textContent = text
  parent.append(node)
  return node
}

function stop() {
  clearInterval(timer)
  timer = null
  watch.textContent = 'Surveiller toutes les 2 min'
}

function reset() {
  stop()
  request?.abort()
  address = previous = null
  watch.hidden = true
  notice.textContent = result.textContent = ''
}

async function check(input) {
  request?.abort()
  const controller = request = new AbortController()
  const signal = AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])
  result.textContent = 'Vérification en cours…'
  try {
    const target = address || await resolve(input,signal)
    const state = await inspect(target,signal)
    signal.throwIfAborted()
    address = target
    watch.hidden = false
    result.replaceChildren()
    line(result,'p',target)
    line(result,'strong',state.guarded ? 'Protection activée' : 'Protection non activée')
    if (state.active) line(result,'p','Guardian actif · '+state.active)
    if (state.pending) {
      const remaining = state.remaining === null ? 'décompte indisponible'
        : state.remaining === 0 ? 'échéance atteinte, état à confirmer'
        : state.remaining+' époque(s) restante(s)'
      line(result,'p','Guardian en attente · '+state.pending)
      line(result,'p','Activation à l’époque '+state.activation+' · '+remaining)
    }
    const changed = previous && ['active','pending','activation','guarded'].some(k => state[k] !== previous[k])
    if (changed || state.pending) {
      notice.textContent = (changed ? 'État modifié à '+clock()+'. ' : 'Changement en attente. ')+
        'Si cette opération est inattendue, vérifie ton compte dans le portefeuille officiel.'
    }
    previous = state
    line(result,'p','Consulté à '+clock()+' · Surveillance limitée à cette page ouverte.')
    sample.set(target,state.guarded)
    byId('sample').textContent = 'Derniers états connus de cette session · '+[...sample.values()].filter(Boolean).length+
      ' sur '+sample.size+' comptes vérifiés ont la protection activée. Échantillon local uniquement.'
  } catch (error) {
    if (controller.signal.aborted) return
    result.textContent = error.message === 'input' ? 'Adresse ou Herotag invalide.'
      : 'État inconnu. Vérifie le compte ou réessaie plus tard.'
  }
}

byId('account').oninput = reset
document.querySelector('form').onsubmit = event => {
  event.preventDefault()
  reset()
  check(byId('account').value)
}
watch.onclick = () => {
  if (timer) { stop(); request?.abort(); check(); return }
  timer = setInterval(() => check(),120000)
  watch.textContent = 'Arrêter la surveillance'
}
window.addEventListener('pagehide',reset)

let feed
async function show(mode) {
  feed?.abort()
  const controller = feed = new AbortController()
  const summary = byId('summary'), list = byId('rows')
  list.replaceChildren()
  for (const id of ['accounts','moves']) byId(id).setAttribute('aria-pressed',String(mode===id))
  summary.textContent = 'Lecture du réseau…'
  try {
    const rows = await radar(mode,AbortSignal.any([controller.signal,AbortSignal.timeout(12000)]))
    if (controller.signal.aborted) return
    summary.textContent = clock()+' · '+(mode === 'accounts'
      ? 'Soldes liquides hors contrats. Un compte peut représenter plusieurs personnes.'
      : 'Sur les 100 dernières transactions réussies au maximum. Valeur native uniquement.')
    if (!rows.length) summary.textContent += ' Aucun résultat dans cet échantillon.'
    for (const row of rows) {
      const item = line(list,'li','')
      const link = line(item,'a',short(row.label)+' ↗')
      link.href = 'https://explorer.multiversx.com/'+row.path
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      link.title = row.label
      line(item,'span',row.amount)
      if (row.time) line(item,'small',new Date(row.time*1000).toLocaleString('fr-FR'))
    }
  } catch {
    if (!controller.signal.aborted) summary.textContent = 'Données indisponibles. Réessaie plus tard.'
  }
}
for (const id of ['accounts','moves']) byId(id).onclick = () => show(id)
for (const id of ['yes','no']) byId(id).onclick = () => {
  byId('lesson').textContent = (id==='no' ? 'Exact ! ' : 'Essaie encore. ')+
    'Enregistrer un Guardian ne suffit pas. GuardAccount active la protection.'
}

// Decorative wire globe. No location or transaction data is inferred.
const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d')
if (ctx) {
  ctx.translate(270,270)
  ctx.rotate(-0.31)
  for (let lat=-84; lat<=84; lat+=4) {
    const a=lat*Math.PI/180
    for (let lon=-90; lon<=90; lon+=5) {
      const b=lon*Math.PI/180
      ctx.fillStyle = lon===25 || lat===0 ? '#85f5de' : '#ae88ff'
      ctx.globalAlpha = .25+.75*Math.cos(b)
      ctx.beginPath()
      ctx.arc(218*Math.cos(a)*Math.sin(b),218*Math.sin(a),2.6,0,Math.PI*2)
      ctx.fill()
    }
  }
}
