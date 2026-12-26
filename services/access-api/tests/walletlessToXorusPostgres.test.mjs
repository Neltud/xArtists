/**
 * Full synthetic chain on disposable PostgreSQL 16:
 * signed Neon-like Ed25519 JWT → verified account UUID → private report →
 * test-only entitlement/quota → refund revocation.
 * No provider, auth account, payment or wallet is contacted.
 */
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {generateKeyPairSync,sign,createHash,randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {createNeonAuthIdentityVerifier,findOrCreateAccountFromNeonToken,findExistingAccountFromNeonToken} from '../src/neonAuthIdentity.mjs'
import {createWalletlessSessionService} from '../src/walletlessSession.mjs'
import {createWalletlessAccountProfileService} from '../src/walletlessProfile.mjs'
import {createWalletlessSchemaProbe} from '../src/walletlessSchemaProbe.mjs'
import {readAccountProjection} from '../src/accountRepository.mjs'
import {createXorusPrivateRepository} from '../src/xorusPrivateStore.mjs'
import {createXorusPrivateDelivery} from '../src/xorusPrivateDelivery.mjs'

const url=process.env.TEST_XORUS_DATABASE_URL||''
const permitted=(()=>{
  try {
    const u=new URL(url)
    return process.env.ALLOW_EPHEMERAL_XORUS_PG_TEST==='1' &&
      u.protocol==='postgres:'&&['localhost','127.0.0.1'].includes(u.hostname) &&
      u.pathname==='/xartists_xorus_probe'&&!u.search&&!u.hash
  } catch{return false}
})()
const baseUrl='https://ep-synthetic.neonauth.c-8.eu-central-1.aws.neon.tech/xartists_access/auth'
const origin=new URL(baseUrl).origin
const {privateKey,publicKey}=generateKeyPairSync('ed25519')
const jwk={...publicKey.export({format:'jwk'}),alg:'EdDSA',use:'sig',kid:'synthetic-ci'}
const accountSubject=randomUUID()
const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
const makeToken=(now,patch={})=>{
  const claims={
    iss:origin,aud:origin,sub:accountSubject,
    id:accountSubject,
    email:accountSubject+'@example.test',emailVerified:true,banned:false,
    iat:Math.floor(now/1000)-3,exp:Math.floor(now/1000)+600,...patch,
  }
  const h=enc({alg:'EdDSA',typ:'JWT',kid:jwk.kid}),p=enc(claims)
  return h+'.'+p+'.'+sign(null,Buffer.from(h+'.'+p),privateKey).toString('base64url')
}

test('all three private offers isolate access and revoke synthetic grants on refund', {
  skip:!permitted && 'Requires an explicit disposable local PostgreSQL database',
},async()=>{
  const pg=(await import('pg')).default
  const pool=new pg.Pool({connectionString:url,ssl:false,max:5})
  try{
    const accounts=readFileSync(new URL('../migrations/20261109_xa_accounts_v1.sql',import.meta.url),'utf8')
    const xorus=readFileSync(new URL('../migrations/20261113_xorus_private_access.sql',import.meta.url),'utf8')
    const contents=readFileSync(new URL('../migrations/20261113_xorus_private_contents.sql',import.meta.url),'utf8')
    await pool.query(accounts);await pool.query(xorus);await pool.query(contents)
    const schema=createWalletlessSchemaProbe({enabled:true,pool})
    assert.equal(await schema.check(),true,'Disposable PostgreSQL schema must be ready')
    const now=Date.now()
    const verify=createNeonAuthIdentityVerifier({
      baseUrl,clock:()=>now,fetchImpl:async fetched=>{
        assert.equal(fetched,baseUrl+'/.well-known/jwks.json')
        return {ok:true,text:async()=>JSON.stringify({keys:[jwk]})}
      },
    })
    const bridge=createWalletlessSessionService({
      enabled:true,originAllowed:value=>value==='https://xartists.art',
      resolveVerifiedAccount:token=>findOrCreateAccountFromNeonToken(pool,token,verify),
    })
    const request=(token)=>bridge.exchange({authorization:'Bearer '+token,
      origin:'https://xartists.art',contentLength:'0'})
    const signed=makeToken(now)
    const logged=await request(signed)
    assert.equal(logged.status,200)
    const accountId=logged.body.account.id
    assert.match(accountId,/^[a-f0-9-]{36}$/)
    assert.equal(logged.body.checkoutAuthorized,false)
    assert.equal(logged.body.nftEntitlement,false)
    assert.equal((await request(signed)).body.account.id,accountId)
    // This disposable PG is shared with another test step; compare before vs after,
    // never assume a freshly empty DB.
    const beforeProfile=await pool.query('SELECT count(*)::int AS n FROM xa_user_accounts')
    // An authenticated profile read must never create or mutate an account.
    const profile=createWalletlessAccountProfileService({
      enabled:true,originAllowed:o=>o==='https://xartists.art',
      lookupVerifiedProfile:async token=>{
        const uid=await findExistingAccountFromNeonToken(pool,token,verify)
        return uid?readAccountProjection(pool,uid):null
      },
    })
    const view=await profile.read({origin:'https://xartists.art',authorization:'Bearer '+signed})
    assert.equal(view.status,200)
    assert.deepEqual(view.body.account,{id:accountId,type:'walletless',linkedWalletCount:0})
    assert.equal(view.body.checkoutAuthorized,false)
    assert.equal(view.body.subscriptionAccess,'not_checked')
    assert.equal(view.body.xorusPrivateAccess,'not_checked')
    const rows=await pool.query('SELECT count(*)::int AS n FROM xa_user_accounts')
    assert.equal(rows.rows[0].n,beforeProfile.rows[0].n,'Profile lookups must not create accounts')
    assert.equal((await profile.read({origin:'https://xartists.art',
      authorization:'Bearer '+makeToken(now,{emailVerified:false})})).status,401)
    assert.equal((await request(makeToken(now,{emailVerified:false}))).status,401)
    assert.equal((await request(makeToken(now,{banned:true}))).status,401)
    const identities=await pool.query('SELECT count(*)::int n FROM xa_account_identities WHERE user_id=$1',[accountId])
    assert.equal(identities.rows[0].n,1)

    // These are DB fixtures only, not payment events received from a provider.
    const otherSubject=randomUUID()
    const otherToken=makeToken(now,{sub:otherSubject,id:otherSubject,email:otherSubject+'@example.test'})
    const other=await request(otherToken)
    assert.equal(other.status,200)
    assert.notEqual(other.body.account.id,accountId)
    const repo=createXorusPrivateRepository(pool)
    const reader=createXorusPrivateDelivery({
      enabled:true,commercialUsageRightsVerified:true,repo,clock:()=>now,
      originAllowed:value=>value==='https://xartists.art',
      verifyAccount:async token=>{
        const id=await findExistingAccountFromNeonToken(pool,token,verify)
        return id?{kind:'email',subject:id,verified:true,proof:'verified_email_session'}:null
      },
    })
    const when=n=>new Date(n),expires=when(now+600000)
    const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?
      Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v
    const cases=[
      ['pulse','analysis:markets','Marchés'],
      ['yield','analysis:defi','DeFi'],
      ['sentinel','analysis:risk','Risques'],
    ]
    for(const [offer,scope,title] of cases){
      const suffix=randomUUID()
      const grantId='xag_pilot_'+suffix
      const content={
        schema:'xorus_private_analysis/v1',offer,scope,
        title:'Exemple synthétique : '+title,
        summary:'Exemple de validation hors production. Aucune donnée fournisseur.',
        stance:'ABSTAIN',source_ts:when(now-30000).toISOString(),
        generated_at:when(now-15000).toISOString(),
        findings:[{family:'risk',reading:'insufficient_evidence',
          interpretation:'Une deuxième source serait nécessaire avant toute conclusion.'}],
        risks:['Sources limitées'],
        scenarios:[{condition:'Nouvelle observation licenciée',interpretation:'Réexaminer la couverture.'}],
        limitations:['Aucun trading', 'Aucun rendement promis'],
        raw_data_included:false,executable:false,
      }
      const reportId=createHash('sha256').update(JSON.stringify(canonical(content))).digest('hex')
      await pool.query(
        "INSERT INTO xa_xorus_private_reports(report_id,offer,scope,status,commercial_usage_approved,source_ts,generated_at,expires_at) VALUES($1,$2,$3,'ready',true,$4,$5,$6)",
        [reportId,offer,scope,when(now-30000),when(now-15000),expires])
      await pool.query('INSERT INTO xa_xorus_private_contents(report_id,payload) VALUES($1,$2)',
        [reportId,JSON.stringify(content)])
      const read=(token=signed,requested=offer)=>reader.read({offer:requested,reportId,
        authorization:'Bearer '+token,origin:'https://xartists.art'})
      assert.equal((await read()).status,403,offer+' account alone must not grant access')
      await pool.query(
        "INSERT INTO xa_xorus_grants(grant_id,subject_kind,subject,account_id,offer,scope,status,issued_at,expires_at,ledger_checked_at,evidence_kind,evidence_verified,evidence_checked_at,issuer_reference,billing_status,settlement,quota_limit,quota_reset_at) VALUES($1,'email',$2::text,$2::uuid,$3,$4,'active',$5,$6,$7,'verified_psp_subscription',true,$7,$8,'active','verified',1,$6)",
        [grantId,accountId,offer,scope,when(now-60000),expires,when(now),'evt_fixture_'+suffix])
      assert.equal((await read(otherToken)).status,403,offer+' cannot cross accounts')
      const unknownSubject=randomUUID()
      const unknownToken=makeToken(now,{sub:unknownSubject,id:unknownSubject,email:unknownSubject+'@example.test'})
      assert.equal((await read(unknownToken)).status,401,offer+' unknown verified identity must not create an account')
      assert.equal(await findExistingAccountFromNeonToken(pool,unknownToken,verify),null)
      assert.equal((await read(signed,cases.find(([key])=>key!==offer)[0])).status,404,offer+' cannot cross report scopes')
      assert.equal((await read(makeToken(now,{emailVerified:false}))).status,401)
      const delivered=await read()
      assert.equal(delivered.status,200,offer)
      assert.equal(delivered.body.reportId,reportId)
      assert.deepEqual(delivered.body.report,content)
      assert.equal(delivered.body.remainingQuota,0)
      assert.equal((await read()).status,429,offer+' must enforce quota')
      await pool.query("UPDATE xa_xorus_grants SET quota_used=0,status='refunded',refunded_at=NOW() WHERE grant_id=$1",[grantId])
      assert.equal((await read()).status,403,offer+' refund must revoke access')
      const reservations=await pool.query('SELECT count(*)::int n FROM xa_xorus_read_reservations WHERE grant_id=$1',[grantId])
      assert.equal(reservations.rows[0].n,1)
    }
    // An account remains accessible after refund, but it never claims paid rights.
    const afterRefund=await profile.read({origin:'https://xartists.art',authorization:'Bearer '+signed})
    assert.equal(afterRefund.status,200)
    assert.equal(afterRefund.body.subscriptionAccess,'not_checked')
    assert.equal(afterRefund.body.xorusPrivateAccess,'not_checked')
  }finally{await pool.end()}
})
