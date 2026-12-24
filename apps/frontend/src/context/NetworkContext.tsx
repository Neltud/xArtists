import {createContext,useContext,useEffect,type ReactNode} from 'react'
import {useLocation,useNavigate} from 'react-router-dom'
import {walletNetworkForQuery} from '../lib/liveNetwork.mjs'
/** solana is the compatibility identifier for archived/non-executable views. */
export type WalletNetwork='multiversx'|'solana'
const NetworkContext=createContext<{network:WalletNetwork;setNetwork:(v:WalletNetwork)=>void}>({network:'multiversx',setNetwork:()=>{}})
export function NetworkProvider({children}:{children:ReactNode}){
 const location=useLocation(),navigate=useNavigate()
 // No effect-based window in which an explicit foreign-chain URL can sign.
 const network=walletNetworkForQuery(location.search)
 useEffect(()=>{try{localStorage.setItem('xa-network','multiversx')}catch{}},[])
 const setNetwork=(value:WalletNetwork)=>{
  if(value!=='multiversx')return
  const p=new URLSearchParams(location.search);p.set('network','multiversx')
  navigate({pathname:location.pathname,search:p.toString()?'?'+p.toString():'',hash:location.hash},{replace:true})
 }
 return <NetworkContext.Provider value={{network,setNetwork}}>{children}</NetworkContext.Provider>
}
export const useWalletNetwork=()=>useContext(NetworkContext)
