import test from 'node:test'
import assert from 'node:assert/strict'
import {createMonitor,relativeAmounts} from '../public/game/sentinel/monitor.mjs'

function setup(inspect) {
  let tick,stops=0
  const notifications=[]
  const monitor=createMonitor({
    inspect,notify:(...args)=>notifications.push(args),
    schedule:(fn,delay)=>{assert.equal(delay,120000);tick=fn;return 1},
    cancel:()=>{stops++}
  })
  return {monitor,notifications,tick:()=>tick(),stops:()=>stops}
}

test('one timer, no duplicates, five accounts, individual failures',async()=>{
  const {monitor,tick,stops}=setup(async id=>{
    if(id===1) throw Error()
    return {guarded:id===2}
  })
  for(let i=0;i<5;i++) assert.ok(monitor.add(i,{guarded:false}))
  assert.equal(monitor.add(5,{}),false)
  assert.equal(monitor.add(1,{}),false)
  await tick()
  assert.equal(monitor.entries.get(1).failed,true)
  assert.equal(monitor.entries.get(2).state.guarded,true)
  assert.equal(monitor.history.length,1)
  await tick()
  assert.equal(monitor.history.length,1)
  monitor.clear()
  assert.equal(stops(),1)
  assert.equal(monitor.history.length,0)
  assert.equal(monitor.entries.size,0)
})

test('removed accounts cannot be revived by stale requests',async()=>{
  let finish
  const {monitor,tick,notifications}=setup(()=>new Promise(resolve=>{finish=resolve}))
  monitor.add('a',{guarded:false})
  const done=tick()
  monitor.remove('a')
  monitor.add('a',{guarded:false})
  finish({guarded:true})
  await done
  assert.equal(notifications.length,0)
  assert.equal(monitor.entries.get('a').state.guarded,false)
})

test('countdown changes do not spam the history, only 20 events retained',()=>{
  const {monitor}=setup()
  monitor.add('a',{pending:'b',remaining:3,activation:25})
  monitor.manual('a',{pending:'b',remaining:2,activation:25})
  assert.equal(monitor.history.length,0)
  for(let i=0;i<30;i++) monitor.manual('a',{pending:'b',activation:26+i})
  assert.equal(monitor.history.length,20)
  assert.match(monitor.history[0].message,/55/)
})

test('radar percentages preserve integer precision and handle empty samples',()=>{
  assert.deepEqual(relativeAmounts([]),[])
  assert.deepEqual(relativeAmounts([{units:'0'}]),[0])
  assert.deepEqual(relativeAmounts([{units:'100000000000000000000'},{units:'300000000000000000000'}]),[33.33,100])
})
