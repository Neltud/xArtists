import {createContext,useContext,type ReactNode} from 'react'
import type {getWallets} from '@wallet-standard/app'
type StandardWallet=ReturnType<ReturnType<typeof getWallets>['get']>[number]
type WalletAccount=StandardWallet['accounts'][number]
type Session={wallet:StandardWallet;account:WalletAccount}
type Value={wallets:readonly StandardWallet[];session:Session|null;busy:boolean;failed:boolean;connect:(wallet:StandardWallet)=>Promise<void>;disconnect:()=>void}
// The archived wallet components may render public metadata only. Never
// discover extensions, request permissions, or attach a Solana session.
const CLOSED:Value={wallets:[],session:null,busy:false,failed:false,connect:async()=>{},disconnect:()=>{}}
const Context=createContext<Value>(CLOSED)
export function SolanaWalletProvider({children}:{children:ReactNode}){
 return <Context.Provider value={CLOSED}>{children}</Context.Provider>
}
export const useSolanaWallet=()=>useContext(Context)
