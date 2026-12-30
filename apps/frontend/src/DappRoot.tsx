import {useEffect} from 'react'
import App from './App'
import { WalletProvider } from './context/WalletContext'
import {NetworkProvider} from './context/NetworkContext'
import {SolanaWalletProvider} from './context/SolanaWalletContext'
import { I18nProvider } from './i18n/I18nContext'
import './index.css'
// Keep the factory styles with the dApp, not the public mode chooser.
import './experience/nft-factory-wizard.css'
import { registerSW } from './pwa/registerSW'
import { watchInstallPrompt } from './pwa/installPrompt'
let started=false
export default function DappRoot(){
 useEffect(()=>{if(started)return;started=true;watchInstallPrompt();registerSW()},[])
 return <I18nProvider><NetworkProvider><SolanaWalletProvider><WalletProvider><App/></WalletProvider></SolanaWalletProvider></NetworkProvider></I18nProvider>
}
