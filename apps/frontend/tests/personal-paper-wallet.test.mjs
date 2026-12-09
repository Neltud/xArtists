import test from 'node:test'
import assert from 'node:assert/strict'
import { MEX_ID, SCALE, parseMex, readAtomic, validateSnapshot, capitalCheck, feeScenario, formatAtomic } from '../src/lib/personalPaperWallet.mjs'

test('exact 18 decimal parsing and bounded capital', () => {
  assert.equal(parseMex('8000000'), 8000000n*SCALE)
  assert.equal(parseMex('0.000000000000000001'),1n)
  for(const bad of ['-1','1e8','1.0000000000000000001','','NaN']) assert.throws(()=>parseMex(bad))
  assert.equal(capitalCheck(8n,8n),true)
  assert.equal(capitalCheck(9n,8n),false)
  assert.equal(capitalCheck(0n,8n),false)
})
test('snapshot rejects wrong identity, token, decimals and invalid balances', () => {
  const account={address:'test-address',balance:'42',isGuarded:true}
  const token={identifier:MEX_ID,decimals:18,balance:'8000000000000000000000000',price:0.00000024}
  const s=validateSnapshot('test-address',account,token)
  assert.equal(s.mex,8000000n*SCALE)
  assert.equal(s.egld,42n)
  assert.equal(s.guarded,true)
  assert.throws(()=>validateSnapshot('another',account,token))
  assert.throws(()=>validateSnapshot('test-address',account,{...token,identifier:'OTHER'}))
  assert.throws(()=>validateSnapshot('test-address',account,{...token,decimals:6}))
  assert.throws(()=>validateSnapshot('test-address',account,{...token,balance:123}))
  assert.throws(()=>readAtomic('-1'))
  assert.equal(validateSnapshot('test-address',account,{...token,price:null}).price,null)
})
test('two hypothetical 30bps swaps leave 7,952,072 MEX', () => {
  const initial=parseMex('8000000')
  const result=feeScenario(initial,30)
  assert.equal(result.remaining,parseMex('7952072'))
  assert.equal(result.loss,parseMex('47928'))
  assert.equal(feeScenario(initial,0).remaining,initial)
  assert.throws(()=>feeScenario(initial,10000))
  assert.throws(()=>feeScenario(initial,-1))
  assert.equal(formatAtomic(parseMex('1.23456789'),6),'1,234567')
})
