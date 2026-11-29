/** Device-local journal, not a server authority or permission to sign. */
import { newFactoryMintJournal, validateFactoryJournal, reserveFactoryEdition,
  attachFactoryHash, reconcileFactoryEdition, type FactoryMintPlan, type FactoryMintJournal } from './factoryMintPlan'

export type FactoryJournalSnapshot = { revision: number; journal: FactoryMintJournal }
const DB='xartists-factory-journal-v1', STORE='journals'
const keyOf=(plan:FactoryMintPlan)=>JSON.stringify([plan.wallet,plan.collection,plan.root])
const conflict=()=>new Error('Journal modifié dans un autre onglet. Rechargez avant de continuer.')
const openDb=()=>new Promise<IDBDatabase>((resolve,reject)=>{
  const request=indexedDB.open(DB,1)
  let abandoned=false
  request.onupgradeneeded=()=>{request.result.createObjectStore(STORE)}
  request.onblocked=()=>{abandoned=true;reject(new Error('Stockage local bloqué.'))}
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
    if(abandoned){request.result.close();return}
    request.result.onversionchange=()=>request.result.close()
    resolve(request.result)
  }
})
function validated(plan:FactoryMintPlan, value:unknown):FactoryJournalSnapshot {
  const snapshot=value as FactoryJournalSnapshot
  if(!snapshot || !Number.isSafeInteger(snapshot.revision) || snapshot.revision<0)
    throw new Error('Journal local invalide.')
  validateFactoryJournal(plan,snapshot.journal)
  return snapshot
}

/** IndexedDB serializes read-write transactions across same-origin tabs.
 * Never overwrite a record on read/restore, even if its plan differs.
 * Wait for transaction completion, not just request success.
 */
async function atomic(plan:FactoryMintPlan, change:(current:FactoryJournalSnapshot|null)=>FactoryJournalSnapshot) {
  const db=await openDb()
  try {
    return await new Promise<FactoryJournalSnapshot>((resolve,reject)=>{
      const tx=db.transaction(STORE,'readwrite',{durability:'strict'})
      const store=tx.objectStore(STORE)
      let result:FactoryJournalSnapshot, failure:unknown
      tx.oncomplete=()=>resolve(result)
      tx.onabort=()=>reject(failure || tx.error || new Error('Journal non enregistré.'))
      const read=store.get(keyOf(plan))
      read.onsuccess=()=>{
        try {
          const existing=read.result===undefined?null:validated(plan,read.result)
          result=change(existing)
          validated(plan,result)
          if(result!==existing)store.put(result,keyOf(plan))
        } catch(error){failure=error;tx.abort()}
      }
    })
  } finally {db.close()}
}

export function openFactoryJournal(plan:FactoryMintPlan) {
  return atomic(plan,current=>current || {revision:0,journal:newFactoryMintJournal(plan)})
}
function commit(plan:FactoryMintPlan,expectedRevision:number, change:(journal:FactoryMintJournal)=>FactoryMintJournal) {
  return atomic(plan,current=>{
    if(!current || current.revision!==expectedRevision || current.revision>=Number.MAX_SAFE_INTEGER)throw conflict()
    return {revision:current.revision+1,journal:change(current.journal)}
  })
}
export function reserveLocalFactoryEdition(plan:FactoryMintPlan,revision:number,edition:number) {
  return commit(plan,revision,journal=>reserveFactoryEdition(plan,journal,edition))
}
export function attachLocalFactoryHash(plan:FactoryMintPlan,revision:number,edition:number,hash:string) {
  return commit(plan,revision,journal=>attachFactoryHash(plan,journal,edition,hash))
}
export async function reconcileLocalFactoryEdition(plan:FactoryMintPlan,revision:number,edition:number) {
  const snapshot=await openFactoryJournal(plan)
  if(snapshot.revision!==revision)throw conflict()
  const reconciled=await reconcileFactoryEdition(plan,snapshot.journal,edition)
  // The network request runs outside IDB. Commit only against the exact
  // revision that was read; never hold a browser transaction across await.
  return commit(plan,revision,()=>reconciled)
}
