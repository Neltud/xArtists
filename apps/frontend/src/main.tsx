import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { WalletProvider } from './context/WalletContext'
import {NetworkProvider} from './context/NetworkContext'
import {SolanaWalletProvider} from './context/SolanaWalletContext'
import { I18nProvider } from './i18n/I18nContext'
import './index.css'
import './components/market/MerchCollectionPanel.css'
// Critical Factory styles travel with the entry, not a lazy route CSS chunk.
import './experience/nft-factory-wizard.css'
import { restorePublicRoute } from './lib/publicRoutes'
import {gameHomeTarget} from './lib/gameHome'
import { registerSW } from './pwa/registerSW'
import { watchInstallPrompt } from './pwa/installPrompt'

restorePublicRoute()
const gameHome=gameHomeTarget(window.location.pathname,window.location.search,window.location.hash)
if(gameHome&&window.self===window.top){window.location.replace(gameHome)}else{
watchInstallPrompt()
registerSW()

const root = document.getElementById('root')
if (!root) throw new Error('root missing')

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <I18nProvider>
        <NetworkProvider><SolanaWalletProvider><WalletProvider>
          <App />
        </WalletProvider></SolanaWalletProvider></NetworkProvider>
      </I18nProvider>
    </BrowserRouter>
  </React.StrictMode>,
)

}
