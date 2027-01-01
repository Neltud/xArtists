import {narrativeMissions} from '../city-narrative.mjs'

// A visit or a later quiz cannot reveal a missing chapter. The game save
// is the only authority. Viewing history only helps choose the next replay.
export function unlockedEpisodes(progress){
  const solved=new Set(progress?.solved||[])
  const gap=narrativeMissions.findIndex(m=>!solved.has(m.id))
  return narrativeMissions.slice(0,gap<0?narrativeMissions.length:gap)
}

export function episodeSource(progress,id){
  const m=unlockedEpisodes(progress).find(m=>m.id===id)
  return m?new URL('./episodes/'+String(m.index).padStart(2,'0')+'.mp4',import.meta.url).href:null
}

export function mountEpisodes(doc,progress){
  const storageKey='culture-city-seen-episodes-v1'
  const watched=new Set()
  try{
    const saved=JSON.parse(doc.defaultView.localStorage.getItem(storageKey))
    if(Array.isArray(saved))for(const m of narrativeMissions)if(saved.includes(m.id))watched.add(m.id)
  }catch{}
  function element(tag,id,text){
    const node=doc.createElement(tag)
    node.id=id
    if(text)node.textContent=text
    if(tag==='button'){node.type='button';node.style.minHeight='44px'}
    return node
  }
  const shelf=element('div','episodeShelf'),count=element('p','episodeCount')
  const select=element('select','episodeChoice'),play=element('button','episodePlay','Voir dans le jeu')
  select.setAttribute('aria-label','Épisodes débloqués')
  select.style.cssText='max-width:100%;min-height:44px'
  shelf.append(count,select,play)
  doc.getElementById('journeyProgress').after(shelf)
  const reward=element('button','episodeReward')
  doc.getElementById('questFeedback').after(reward)
  shelf.hidden=reward.hidden=true
  let active=null,visible=false,available=[]
  function refresh(show){
    visible=show
    shelf.hidden=!show
    available=unlockedEpisodes(progress)
    if(!show)return
    count.textContent='Film des Chroniques · '+available.length+' / '+narrativeMissions.length+
      (available.length?' · '+available.filter(m=>watched.has(m.id)).length+' vus':' · Réussis la première mission pour ouvrir le film.')
    play.hidden=select.hidden=!available.length
    select.replaceChildren()
    for(const m of available){
      const o=doc.createElement('option')
      o.value=m.id
      o.textContent=(watched.has(m.id)?'✓ ':'')+m.index+' · '+m.title
      select.append(o)
    }
    if(available.length)select.value=(available.find(m=>!watched.has(m.id))||available.at(-1)).id
  }
  function showReward(id,show){
    const m=show&&unlockedEpisodes(progress).find(m=>m.id===id)
    reward.dataset.episode=id
    reward.hidden=!m
    reward.onclick=null
    if(!m)return
    reward.textContent=(watched.has(id)?'Revoir':'Voir')+' l’épisode '+m.index+' · '+m.title
    reward.onclick=()=>open(id)
  }
  function open(id){
    if(active)return
    const src=episodeSource(progress,id)
    if(!src)return
    const m=narrativeMissions.find(m=>m.id===id)
    const panel=element('dialog','episodeCinema'),video=element('video','episodeVideo')
    const title=element('div','episodeTitle',m.index+' · '+m.title)
    const close=element('button','episodeClose','Revenir au jeu')
    const next=element('button','episodeNext','Épisode suivant')
    next.hidden=true
    panel.setAttribute('aria-labelledby',title.id)
    panel.style.cssText='position:fixed;inset:0;margin:auto;padding:0;border:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:#09080b;color:#fff;text-align:center;overflow:auto'
    title.style.cssText='padding:10px;font:16px system-ui'
    video.style.cssText='display:block;width:100%;height:calc(100% - 112px);object-fit:contain'
    video.playsInline=true
    video.controls=true
    panel.append(title,video,next,close)
    doc.body.append(panel)
    const origin=doc.activeElement
    function finish(){
      if(active!==panel)return
      active=null
      video.onended=video.onerror=null
      video.pause()
      video.removeAttribute('src')
      video.load()
      if(panel.open)panel.close()
      panel.remove()
      if(origin?.isConnected)origin.focus({preventScroll:true})
    }
    active=panel
    close.onclick=panel.onclose=finish
    panel.oncancel=e=>{e.preventDefault();finish()}
    panel.onkeydown=e=>e.stopPropagation()
    video.onerror=()=>{title.textContent='Lecture indisponible. Tu peux réessayer depuis les Chroniques.'}
    video.onended=()=>{
      watched.add(id)
      try{doc.defaultView.localStorage.setItem(storageKey,JSON.stringify([...watched]))}catch{}
      refresh(visible)
      if(!reward.hidden&&reward.dataset.episode===id)showReward(id,true)
      const following=available[m.index]
      if(following){
        next.hidden=false
        next.onclick=()=>{finish();open(following.id)}
      }
    }
    try{
      panel.showModal()
      video.src=src
      video.play().catch(()=>{if(active===panel&&!video.error)title.textContent=m.title+' · Appuie sur Lecture'})
    }catch{finish()}
  }
  play.onclick=()=>open(select.value)
  // During a guided journey, introductions may preview the current objective
  // but must not give away a later episode. Side quests remain independent.
  function allowsArrival(id){
    const index=narrativeMissions.findIndex(m=>m.id===id)
    return index<0||index<=available.length
  }
  return {refresh,showReward,allowsArrival,get playing(){return !!active}}
}
