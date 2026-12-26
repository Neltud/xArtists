import {useWalletNetwork,type WalletNetwork} from '../context/NetworkContext'
import {useNetworkCopy} from '../experience/networkCopy'
import {useSearchParams} from 'react-router-dom'
import {useI18n} from '../i18n/I18nContext'
export function NetworkLogo({network}:{network:WalletNetwork}){
 return <img className="xa-network-logo" src={`${import.meta.env?.BASE_URL||'/'}brands/${network}.svg`} width="24" height="24" alt="" aria-hidden="true"/>
}
export default function NetworkSelector(){
 const {network}=useWalletNetwork(),n=useNetworkCopy(),[params,setParams]=useSearchParams(),{lang}=useI18n(),fr=lang==='fr'
 const choose=(value:WalletNetwork)=>{if(value!=='multiversx')return;const next=new URLSearchParams(params);next.set('network',value);if(next.get('tab')==='opensea')next.delete('tab');setParams(next,{replace:true})}
 return <div className="xa-network-switch" role="group" aria-label={n('network')}>
  {(['multiversx','solana'] as const).map(value=><button key={value} type="button" aria-pressed={network===value} disabled={value==='solana'} onClick={()=>choose(value)}>
   <NetworkLogo network={value}/><span>{value==='multiversx'?'MultiversX mainnet':fr?'Autres réseaux · fermés':'Other networks · closed'}</span>
  </button>)}
 </div>
}
