import {useEffect,useRef,useState} from 'react'
import {recoverCityPurchase} from '../../lib/marketplacePurchaseReceipt.mjs'

export default function CityPurchase({address,fr}:{address:string;fr:boolean}){
 const [hash,setHash]=useState('')
 const [busy,setBusy]=useState(false)
 const [notice,setNotice]=useState('')
 const [badge,setBadge]=useState('')
 const sequence=useRef(0)
 useEffect(()=>()=>{sequence.current++},[])
 async function verify(){
  const seq=++sequence.current
  setBusy(true);setBadge('');setNotice('')
  try{
   const result=await recoverCityPurchase({address,hash})
   if(seq!==sequence.current)return
   if(result.status==='verified'&&result.identifier){
    setBadge(result.identifier)
    setNotice((fr?'Transfert et possession vérifiés · annonce nº ':'Transfer and holding verified · listing #')+result.listingId)
   }else if(result.status==='pending')setNotice(fr?'Transaction en attente. Réessaie plus tard.':'Pending. Check again later.')
   else if(result.status==='unavailable')setNotice(fr?'Service indisponible. Réessaie plus tard.':'Service unavailable. Try again later.')
   else setNotice(fr?'Achat ou possession non confirmé pour ce wallet.':'Purchase or holding unconfirmed for this wallet.')
  }catch{if(seq===sequence.current)setNotice(fr?'Vérification indisponible.':'Verification unavailable.')}
  finally{if(seq===sequence.current)setBusy(false)}
 }
 function display(){
  try{sessionStorage.setItem('xa.city.badge.v1',badge)}
  catch{setNotice(fr?'Stockage de session indisponible.':'Session storage unavailable.');return}
  window.location.assign('/game/#cityRelics')
 }
 return <details open={typeof window!=='undefined'&&window.location.hash==='#city-purchase'}>
  <summary>{fr?'Retrouver un achat · Culture City':'Recover a purchase · Culture City'}</summary>
  <p>{fr?'Colle le hash de ton achat sur cette marketplace. Lecture seule, sans signature.':'Paste your purchase hash from this marketplace. Read only, no signature.'}</p>
  <label htmlFor="city-purchase-hash">{fr?'Hash MultiversX':'MultiversX hash'}</label>
  <input style={{display:"block",width:"100%",marginBlock:"0.6rem",padding:"0.65rem"}} id="city-purchase-hash" value={hash} autoComplete="off" spellCheck={false} onChange={e=>{
    sequence.current++;setBusy(false);setNotice('');setBadge('');setHash(e.target.value.trim())
  }}/>
  <button type="button" className="xa-button secondary" disabled={busy||!/^[a-f0-9]{64}$/i.test(hash)} onClick={()=>void verify()}>
   {busy?'…':fr?'Vérifier mon achat':'Verify purchase'}
  </button>
  <p role="status">{notice}</p>
  {badge&&<div><strong>{badge}</strong>
   <p>{fr?'Insigne décoratif dans l’Arsenal pour cet onglet. Aucun bonus ni transfert.':'Cosmetic Arsenal badge for this tab. No bonus or transfer.'}</p>
   <button type="button" className="xa-button primary" onClick={display}>{fr?'Afficher dans le jeu':'Show in game'}</button>
  </div>}
 </details>
}
