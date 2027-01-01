import {test} from 'node:test'
import assert from 'node:assert/strict'
import {narrativeMissions} from '../public/game/city-narrative.mjs'
import {unlockedEpisodes,episodeSource,mountEpisodes} from '../public/game/cinema/episodes.mjs'
const ids=narrativeMissions.map(m=>m.id)

test('48 progressive episodes, no progression through visits or replay',()=>{
  const progress={visited:ids,solved:[]}
  for(let n=0;n<=48;n++){
    const before=JSON.stringify(progress)
    assert.deepEqual(unlockedEpisodes(progress).map(m=>m.id),ids.slice(0,n))
    for(const [index,id] of ids.entries()){
      const src=episodeSource(progress,id)
      if(index<n)assert(src.endsWith('/episodes/'+String(index+1).padStart(2,'0')+'.mp4'))
      else assert.equal(src,null)
    }
    assert.equal(JSON.stringify(progress),before)
    if(n<48)progress.solved.push(ids[n])
  }
})

test('old saves, duplicates, unknown IDs and skipped missions never bypass a gap',()=>{
  for(let i=0;i<48;i++){
    const solved=ids.filter((_,k)=>k!==i).reverse()
    assert.equal(unlockedEpisodes({solved:[...solved,...solved,'extra']}).length,i)
    assert.equal(unlockedEpisodes({solved:[...solved,ids[i]]}).length,48)
  }
  assert.equal(episodeSource({solved:ids},'../other'),null)
})

test('viewer stops at the last unlocked scene, restores focus and remembers watched clips',()=>{
  const nodes=new Map(),storage=new Map()
  const origin={isConnected:true,focus(){this.focused=true}}
  const doc={activeElement:origin,defaultView:{localStorage:{
    getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)
  }},body:{append(){}},getElementById:()=>({after(){}}),
  createElement:()=>({style:{},dataset:{},children:[],set id(v){nodes.set(v,this)},setAttribute(){},
    append(...items){this.children.push(...items)},replaceChildren(){this.children=[]},
    showModal(){this.open=true},close(){this.open=false},remove(){},pause(){},load(){},
    removeAttribute(){},play(){return Promise.resolve()}})}
  const get=id=>nodes.get(id)
  const progress={solved:[ids[1]]},player=mountEpisodes(doc,progress)
  player.refresh(true)
  player.showReward(ids[1],true)
  assert(get('episodeReward').hidden)
  assert(player.allowsArrival(ids[0])&&!player.allowsArrival(ids[1]))
  assert(player.allowsArrival('other-place'))
  assert(!get('episodeVideo'))
  progress.solved.push(ids[0])
  player.refresh(true)
  assert.equal(get('episodeChoice').children.length,2)
  get('episodePlay').onclick()
  assert(player.playing)
  get('episodeClose').onclick()
  assert(!player.playing&&origin.focused)
  assert.equal(storage.size,0)
  get('episodePlay').onclick()
  get('episodeVideo').onended()
  assert(!get('episodeNext').hidden)
  get('episodeNext').onclick()
  assert(get('episodeVideo').src.endsWith('/02.mp4'))
  get('episodeVideo').onended()
  assert(get('episodeNext').hidden)
  get('episodeCinema').oncancel({preventDefault(){}})
  assert(!player.playing)
  const fresh=mountEpisodes(doc,{solved:[]})
  fresh.refresh(true)
  assert.equal(get('episodeChoice').children.length,0)
  assert.equal(progress.solved.length,2)
})
