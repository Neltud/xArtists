export const limit = 5
const fields = ['active','pending','activation','guarded']

export function createMonitor({inspect, notify, now=Date.now, schedule=setInterval, cancel=clearInterval}) {
  const entries = new Map()
  const history = []
  let timer

  function record(address, message) {
    history.unshift({address, message, at:now()})
    history.length = Math.min(history.length, 20)
  }

  function update(address, state) {
    const entry = entries.get(address)
    if (!entry) return
    if (fields.some(key => state[key] !== entry.state[key])) {
      const changes = []
      if (state.guarded !== entry.state.guarded) changes.push(state.guarded?'Protection activée':'Protection désactivée')
      if (state.active !== entry.state.active) changes.push('Guardian actif modifié')
      if (state.pending !== entry.state.pending || state.activation !== entry.state.activation)
        changes.push(state.pending?'Activation prévue à l’époque '+state.activation:'Fin de l’attente')
      record(address,changes.join(' · '))
    }
    entry.state = state
    entry.at = now()
    entry.failed = false
    notify(address,state)
  }

  async function refresh(entry) {
    if (entry.controller) return
    const controller = entry.controller = new AbortController()
    try {
      const signal = AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])
      const state = await inspect(entry.address,signal)
      signal.throwIfAborted()
      if (entries.get(entry.address) === entry) update(entry.address,state)
    } catch {
      if (entries.get(entry.address) !== entry || controller.signal.aborted) return
      entry.failed = true
      notify(entry.address,null)
    } finally { entry.controller = null }
  }

  function remove(address) {
    const entry = entries.get(address)
    entries.delete(address)
    entry?.controller?.abort()
    if (!entries.size) { cancel(timer); timer = undefined }
  }

  return {
    entries, history, remove,
    add(address,state) {
      if (entries.has(address) || entries.size >= limit) return false
      entries.set(address,{address,state,at:now(),failed:false})
      if (entries.size === 1) timer = schedule(()=>Promise.all([...entries.values()].map(refresh)),120000)
      return true
    },
    manual(address,state) {
      entries.get(address)?.controller?.abort()
      update(address,state)
    },
    clear() {
      for (const address of entries.keys()) remove(address)
      history.length = 0
    }
  }
}

export function relativeAmounts(rows) {
  const amounts = rows.map(row=>BigInt(row.units))
  const max = amounts.reduce((a,b)=>a>b?a:b,0n)
  return amounts.map(n=>max ? Number(n*10000n/max)/100 : 0)
}
