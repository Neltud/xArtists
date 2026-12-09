import test from 'node:test'
import assert from 'node:assert/strict'
import {publish} from '../scripts/publish-lia-paper-projection.mjs'
const accountId='11111111-1111-4111-8111-111111111111'
const raw={state:{schema:1,paper_only:true,status:'idle',initial_mex:'8000000000000000000000000',mex:'8000000000000000000000000',locked_mex:'0',realized_mex:'0',cost_mex:'0',position:null,last_day:null},journal:[]}
function fixture(database='paper_test',rowCount=1){
 const calls=[]
 return {calls,client:{query:async(sql,args)=>{
  calls.push({sql,args})
  if(sql.startsWith('SELECT current_database'))return {rows:[{name:database}]}
  return {rowCount}
 }}}
}
test('publication requires explicit confirmation, verified projection and target',async()=>{
 const {calls,client}=fixture()
 await assert.rejects(publish({client,accountId,revision:1,raw,expectedDatabase:'paper_test'}),/not_confirmed/)
 assert.equal(calls.length,0)
 const result=await publish({client,accountId,revision:2,raw,expectedDatabase:'paper_test',confirmed:true})
 assert.equal(result.paperOnly,true)
 assert.equal(calls[0].sql,'BEGIN')
 const insert=calls.find(c=>c.sql.startsWith('INSERT'))
 assert.equal(insert.args[0],accountId)
 assert.equal(insert.args[1],2)
 assert.match(insert.sql,/revision<EXCLUDED.revision/)
 assert.equal(JSON.parse(insert.args[2]).actionable,false)
 assert.equal(calls.at(-1).sql,'COMMIT')
})
test('wrong database or stale revision rolls back',async()=>{
 for(const [db,count,reason] of [['wrong_db',1,'wrong_database'],['paper_test',0,'revision_not_new']]){
  const {calls,client}=fixture(db,count)
  await assert.rejects(publish({client,accountId,revision:1,raw,expectedDatabase:'paper_test',confirmed:true}),new RegExp(reason))
  assert.equal(calls.at(-1).sql,'ROLLBACK')
  if(db==='wrong_db')assert.equal(calls.some(c=>c.sql.startsWith('INSERT')),false)
 }
})
