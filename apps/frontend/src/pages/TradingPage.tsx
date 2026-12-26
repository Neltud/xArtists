import {localizeChild as xaLocalize, renderChild as xaRender} from '../i18n/phraseRuntime'
/** Bourse: independent read-only exchange education, existing LIA paper desk. */
import { Link } from 'react-router-dom'
import { useWallet } from '../context/WalletContext'
import { useAgentAccess } from '../store/empireStore'
import { requestOpenConnect } from '../lib/walletEvents'
import { useI18n } from '../i18n/I18nContext'

export default function TradingPage() {
  const { connected } = useWallet()
  const access = useAgentAccess()
  const { lang } = useI18n()
  const fr = lang === 'fr'
  const copy = (f: string, e: string) => fr ? f : e

  return (
    <div className="xa-page animate-fade-in space-y-6 max-w-3xl mx-auto pb-16">
      <header className="space-y-2">
        <p className="section-label">{copy('Bourse de Culture City · Finance', 'Culture City Exchange · Finance')}</p>
        <h1 className="section-title display text-2xl">xArtists Exchange</h1>
        <p className="text-sm text-zinc-400">
          {copy('Découvrir l’échange décentralisé et multichaîne. La consultation est libre, sans wallet.', 'Explore decentralised and multichain exchange. Free to view, no wallet required.')}
        </p>
      </header>

      <section id="xa-exchange-overview" aria-labelledby="xa-exchange-title" className="card space-y-5 text-sm text-zinc-300">
        <div className="space-y-2">
          <h2 id="xa-exchange-title" className="display text-xl">{copy('Comparer les routes', 'Compare routes')}</h2>
          <p role="status" className="font-bold text-cyan-200">{copy('RECHERCHE · lecture seule · aucune transaction disponible', 'RESEARCH · read-only · no transaction available')}</p>
          <p>{copy('Aucune route, cotation d’échange ni opération n’est certifiée. Les routes ci-dessous expliquent les mécanismes envisagés ; elles ne sont pas un devis ni un service d’exécution.', 'No route, exchange quote or operation is certified. The routes below explain candidate mechanisms; they are neither a quote nor an execution service.')}</p>
        </div>

        <div className="space-y-2" aria-labelledby="xa-exchange-networks">
          <h3 id="xa-exchange-networks" className="font-bold text-zinc-100">{copy('Réseaux et état du projet', 'Networks and project status')}</h3>
          <dl className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-zinc-700 p-3">
              <dt className="font-bold text-zinc-100">MultiversX</dt>
              <dd>{copy('Réseau principal de xArtists. Aucun routeur d’échange xArtists confirmé.', 'Primary xArtists network. No confirmed xArtists exchange router.')}</dd>
            </div>
            <div className="rounded-lg border border-zinc-700 p-3">
              <dt className="font-bold text-zinc-100">Ethereum / BNB Chain</dt>
              <dd>{copy('Interopérabilité en étude ; aucune route admise.', 'Interoperability under research; no admitted route.')}</dd>
            </div>
            <div className="rounded-lg border border-zinc-700 p-3">
              <dt className="font-bold text-zinc-100">Stellar / Soroban</dt>
              <dd>{copy('Échange et prêt à étudier séparément ; aucune route admise.', 'Exchange and lending to be researched separately; no admitted route.')}</dd>
            </div>
            <div className="rounded-lg border border-zinc-700 p-3">
              <dt className="font-bold text-zinc-100">Solana / Bitcoin</dt>
              <dd>{copy('Aucun accès d’échange actif. Bitcoin / Lightning : paiement, distinct du swap.', 'No active exchange access. Bitcoin / Lightning: payment, separate from a swap.')}</dd>
            </div>
          </dl>
          <p className="text-xs text-zinc-400">{copy('Liste d’étude, sans intégration, partenaire ni disponibilité attestés.', 'Research list; no attested integration, partner or availability.')}</p>
        </div>

        <div className="space-y-2" aria-labelledby="xa-exchange-operations">
          <h3 id="xa-exchange-operations" className="font-bold text-zinc-100">{copy('Trois mécanismes distincts', 'Three distinct mechanisms')}</h3>
          <details data-exchange-operation="swap" className="rounded-lg border border-zinc-700 p-3">
            <summary className="font-semibold cursor-pointer">{copy('Swap · même réseau', 'Swap · same network')}</summary>
            <p className="mt-2">{copy('Échanger deux actifs dans une même transaction. Une route atomique, si confirmée, doit réussir entièrement ou ne produire aucun échange. Identifier le pool, les réserves, les frais et le minimum reçu.', 'Exchange two assets in one transaction. An atomic route, if confirmed, must complete in full or produce no swap. Identify the pool, reserves, fees and minimum output.')}</p>
            <p className="mt-2 text-xs text-zinc-400">{copy('Route : non vérifiée · cotation indisponible.', 'Route: unverified · quote unavailable.')}</p>
          </details>
          <details data-exchange-operation="bridge" className="rounded-lg border border-zinc-700 p-3">
            <summary className="font-semibold cursor-pointer">{copy('Pont · transfert interchaînes', 'Bridge · cross-chain transfer')}</summary>
            <p className="mt-2">{copy('Déplacer la représentation d’un actif entre deux réseaux. Le règlement est généralement asynchrone : la confirmation sur le réseau de départ ne garantit pas la réception finale. Examiner les deux contrats, les relayeurs et la procédure de récupération.', 'Move a representation of an asset between networks. Settlement is generally asynchronous: source-chain confirmation does not guarantee final receipt. Examine both contracts, relayers and recovery procedure.')}</p>
            <p className="mt-2 text-xs text-zinc-400">{copy('Réseaux et règlement : non vérifiés.', 'Networks and settlement: unverified.')}</p>
          </details>
          <details data-exchange-operation="lending" className="rounded-lg border border-zinc-700 p-3">
            <summary className="font-semibold cursor-pointer">{copy('Prêt / emprunt · crédit décentralisé', 'Lending / borrowing · decentralised credit')}</summary>
            <p className="mt-2">{copy('Un prêt ou un emprunt ajoute un risque de crédit, de garantie et de liquidation. Il ne constitue pas un swap ni un pont. Examiner conditions, taux et garanties avant toute décision éventuelle.', 'Lending or borrowing adds credit, collateral and liquidation risk. It is not a swap or a bridge. Review terms, rates and collateral before any eventual decision.')}</p>
            <p className="mt-2 text-xs text-zinc-400">{copy('Aucun dépôt, prêt, taux ni garantie disponible ici.', 'No deposit, loan, rate or collateral is available here.')}</p>
          </details>
        </div>

        <div className="rounded-lg border border-zinc-700 p-3 space-y-2" aria-labelledby="xa-exchange-proof">
          <h3 id="xa-exchange-proof" className="font-bold text-zinc-100">{copy('Preuves nécessaires avant une route réelle', 'Evidence required before a real route')}</h3>
          <dl className="grid gap-2 sm:grid-cols-2">
            <div><dt className="font-semibold">{copy('Actifs', 'Assets')}</dt><dd>{copy('Réseau, identifiant complet, émetteur / contrat et décimales.', 'Network, complete identifier, issuer / contract and decimals.')}</dd></div>
            <div><dt className="font-semibold">{copy('Observation', 'Observation')}</dt><dd>{copy('Source, horodatage et expiration vérifiables.', 'Verifiable source, timestamp and expiry.')}</dd></div>
            <div><dt className="font-semibold">{copy('Montants et frais', 'Amounts and fees')}</dt><dd>{copy('Montant d’entrée, minimum de sortie, frais par actif ; aucune conversion implicite.', 'Input amount, minimum output, fees per asset; no implicit conversion.')}</dd></div>
            <div><dt className="font-semibold">{copy('Règlement', 'Settlement')}</dt><dd>{copy('Mode atomique ou asynchrone, preuve de réception finale.', 'Atomic or asynchronous mode, final receipt evidence.')}</dd></div>
          </dl>
          <p className="text-xs text-zinc-400">{copy('Tant que ces preuves manquent, aucune signature ou opération n’est proposée.', 'While this evidence is missing, no signing or operation is offered.')}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/finance/liquidity/?view=page" className="btn-secondary text-sm">{copy('Place des liquidités · documentation', 'Liquidity Square · documentation')}</Link>
          <Link to="/explore/market/?view=page&network=multiversx" className="btn-secondary text-sm">{copy('Marketplace NFT · service distinct', 'NFT Marketplace · separate service')}</Link>
        </div>
      </section>

      <section aria-labelledby="xa-paper-desk-title" className="card space-y-3 text-sm text-zinc-300">
        <h2 id="xa-paper-desk-title" className="display text-lg">{copy('Desk xOrus / LIA · paper uniquement', 'xOrus / LIA desk · paper only')}</h2>
        <p>{xaRender("Signaux LIA en simulation. Pas de mandat, pas de promesse de performance. ")}</p>
        <p>{copy('L’accès aux packs reste distinct du projet Exchange.', 'Pack access is separate from the Exchange project.')}</p>
        <p>
          {xaRender("Accès packs :")}{xaRender(' ')}
          {xaRender(access.packs.length ? access.packs.join(' · ') : 'aucun — ouvre un pack')}
        </p>
        {xaRender(!connected && (
          <button type="button" className="btn-primary text-sm" onClick={requestOpenConnect}>
            {xaRender("Connecter wallet ")}</button>
        ))}
        <div className="flex flex-wrap gap-2">
          <Link to="/my-packs" className="btn-primary text-sm">
            {xaRender("Mes salles ")}</Link>
          <Link to="/command-center" className="btn-secondary text-sm">
            {xaRender("Command Center ")}</Link>
          <Link to="/lia" className="btn-secondary text-sm">
            {xaRender("LIA ")}</Link>
        </div>
      </section>
    </div>
  )
}
