/** Offline operator bridge from the Python runner's status JSON.
 * Never invoked by an HTTP client. Requires explicit target and account mapping.
 */
import {readFile,stat} from 'node:fs/promises'
import {parseArgs} from 'node:util'
import {pathToFileURL} from 'node:url'
import pg from 'pg'
import {projectRunnerStatus} from '../src/liaPaperProfile.mjs'
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i
export async function publish({client,accountId,revision,raw,expectedDatabase,confirmed=false}){
 if(confirmed!==true||!UUID.test(accountId||'')||!Number.isSafeInteger(revision)||revision<1||typeof expectedDatabase!=='string'||!/^[a-zA-Z0-9_-]{1,63}$/.test(expectedDatabase))throw Error('publication_not_confirmed')
 const snapshot=projectRunnerStatus(raw)
 await client.query('BEGIN')
 try{
  const identity=await client.query('SELECT current_database() AS name')
  if(identity.rows[0]?.name!==expectedDatabase)throw Error('wrong_database')
  const result=await client.query(`INSERT INTO public.xa_lia_paper_projections(account_id,revision,snapshot)
    VALUES($1,$2,$3::jsonb) ON CONFLICT(account_id) DO UPDATE SET revision=EXCLUDED.revision,
    snapshot=EXCLUDED.snapshot,updated_at=now()
    WHERE xa_lia_paper_projections.revision<EXCLUDED.revision RETURNING revision`,
    [accountId,revision,JSON.stringify(snapshot)])
  if(result.rowCount!==1)throw Error('revision_not_new')
  await client.query('COMMIT')
  return {ok:true,revision,paperOnly:true}
 }catch(e){await client.query('ROLLBACK');throw e}
}
async function main(){
 const {values}=parseArgs({options:{file:{type:'string'},account:{type:'string'},revision:{type:'string'}},strict:true})
 if(process.env.LIA_PAPER_PROJECTION_WRITE_CONFIRMED!=='1'||!process.env.LIA_PAPER_PROJECTION_DATABASE_URL||!process.env.LIA_PAPER_EXPECTED_DATABASE||!values.file||!UUID.test(values.account||'')||!/^\d+$/.test(values.revision||''))throw Error('publication_not_confirmed')
 const info=await stat(values.file)
 if(!info.isFile()||info.size>500000)throw Error('invalid_snapshot_file')
 const raw=JSON.parse(await readFile(values.file,'utf8'))
 const pool=new pg.Pool({connectionString:process.env.LIA_PAPER_PROJECTION_DATABASE_URL,max:1,connectionTimeoutMillis:5000})
 try{
  const client=await pool.connect()
  try{console.log(JSON.stringify(await publish({client,raw,accountId:values.account,revision:Number(values.revision),expectedDatabase:process.env.LIA_PAPER_EXPECTED_DATABASE,confirmed:true})))}finally{client.release()}
 }finally{await pool.end()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(()=>{console.error('Paper projection publication refused or failed');process.exitCode=1})
