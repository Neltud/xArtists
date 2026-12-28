const key = 'culture-city-favorites-v1'
const graphicsKey = 'culture-city-graphics-v1'

export function readFavorites(buildings) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    const known = new Set(buildings.map(b => b.id))
    if (Array.isArray(saved)) return new Set(saved.filter(id => known.has(id)))
  } catch {}
  return new Set()
}

export function toggleFavorite(favorites, id) {
  if (favorites.has(id)) favorites.delete(id)
  else favorites.add(id)
  try {
    localStorage.setItem(key, JSON.stringify([...favorites]))
    return true
  } catch {
    return false
  }
}

export function graphicsPreference(value) {
  try {
    if (value === undefined) value = localStorage.getItem(graphicsKey)
    else localStorage.setItem(graphicsKey,value)
  } catch {}
  return ['quality','performance'].includes(value) ? value : 'auto'
}

// Keep the doorway clear at eye level. Use the same height as the route guide.
export function destinationBeacon(mesh, door, ground, time, reduced, lean, color) {
  const {x,z} = door
  const y = ground(door)
  if (![x,y,z].every(Number.isFinite)) return
  const lift = reduced || lean ? 0 : .12 * Math.sin(time*2.6)
  mesh.prism(x,y+2.55+lift,z,.035,.78,color,6,.48)
  if (lean) return
  mesh.prism(x,y+3.33+lift,z,.48,.22,color,6,.04)
  for (let i=0; i<10; i++) {
    const angle = i*Math.PI/5
    mesh.prism(x+Math.sin(angle)*.93,y+.18,z+Math.cos(angle)*.93,.085,.045,color,5)
  }
}
