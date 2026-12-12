import { useEffect, useState } from 'react'
import { useWallet } from '../context/WalletContext'
import { useWalletNetwork } from '../context/NetworkContext'
import { MEX_ID, parseMex, validateSnapshot, capitalCheck, feeScenario, formatAtomic, type PaperSnapshot } from '../lib/personalPaperWallet.mjs'

type Observation = { address: string; snapshot: PaperSnapshot; collectedAt: string }
const API = 'https://api.multiversx.com'
const dollars = (amount: number) => amount.toLocaleString('fr-FR', {style:'currency',currency:'USD',maximumFractionDigits:6})

export default function PersonalPaperWallet() {
  const { address, connected } = useWallet()
  const { network } = useWalletNetwork()
  const enabled = connected && network === 'multiversx' && /^erd1[ac-hj-np-z02-9]{58}$/.test(address)
  const [amount, setAmount] = useState('8000000')
  const [revision, setRevision] = useState(0)
  const [observation, setObservation] = useState<Observation|null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [feeBps, setFeeBps] = useState('30')
  useEffect(() => {
    setObservation(null)
    setError('')
    if (!enabled) { setBusy(false); return }
    const controller = new AbortController()
    let active = true
    const timeout = window.setTimeout(() => controller.abort(), 12000)
    setBusy(true)
    async function read(path: string) {
      const response = await fetch(API + path, {signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'error'})
      if (!response.ok) throw new Error('API HTTP ' + response.status)
      return response.json()
    }
    void Promise.all([read('/accounts/' + address),read('/accounts/' + address + '/tokens/' + MEX_ID)])
      .then(([account,token]) => {
        if (active) setObservation({address,snapshot:validateSnapshot(address,account,token),collectedAt:new Date().toISOString()})
      })
      .catch(() => { if(active) setError('Solde non vérifié : API indisponible ou réponse incohérente. Actualise pour réessayer.') })
      .finally(() => {window.clearTimeout(timeout); if(active) setBusy(false)})
    return () => {active=false;controller.abort();window.clearTimeout(timeout)}
  }, [address,enabled,revision])
  const current = enabled && observation?.address === address ? observation : null
  let capital: bigint|null = null
  try { capital = parseMex(amount) } catch { /* invalid amount */ }
  const bps = /^\d{1,4}$/.test(feeBps) ? Number(feeBps) : -1
  const valid = capital !== null && current !== null && capitalCheck(capital,current.snapshot.mex)
  const fee = capital !== null && capital > 0n && bps >= 0 && bps < 10000 ? feeScenario(capital,bps) : null
  const price = current?.snapshot.price ?? null

  return <section className="card space-y-4" aria-labelledby="paper-wallet-title">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="section-label">LIA · Personal trading</p>
        <h2 id="paper-wallet-title" className="text-xl font-semibold">Portefeuille pilote</h2>
      </div>
      <span className="text-xs text-amber-300">PAPER · LECTURE SEULE</span>
    </div>
    <p className="text-sm text-zinc-400">Préparation du capital personnel. Aucun dépôt, ordre, mandat, moteur autonome ou signature dans cette version.</p>
    {!enabled && <p className="text-sm">Connecte ton wallet MultiversX pour consulter ses soldes publics.</p>}
    {enabled && <div className="space-y-2">
      <p className="break-all text-xs text-zinc-400">{address}</p>
      <button type="button" className="btn-secondary text-sm" disabled={busy} onClick={() => {setObservation(null);setRevision(n=>n+1)}}>{busy?'Lecture en cours…':'Actualiser les soldes'}</button>
      {error && <p role="alert" className="text-sm text-amber-300">{error}</p>}
      {current && <div className="grid grid-cols-2 gap-3 text-sm">
        <div><p className="text-zinc-400">MEX disponible</p><p className="font-semibold break-all">{formatAtomic(current.snapshot.mex)}</p></div>
        <div><p className="text-zinc-400">EGLD disponible</p><p className="font-semibold">{formatAtomic(current.snapshot.egld,8)}</p></div>
        <div><p className="text-zinc-400">Guardian du compte</p><p>{current.snapshot.guarded?'Actif':'Non confirmé'}</p></div>
        <div><p className="text-zinc-400">Prix indicatif MEX</p><p>{price===null?'Indisponible':price.toPrecision(5)+' USD'}</p></div>
        <p className="col-span-2 text-xs text-zinc-400">Collecte locale : {current.collectedAt}. Instantané, pas une cotation exécutable. <a className="underline" href={API+'/accounts/'+address+'/tokens/'+MEX_ID} target="_blank" rel="noreferrer">Source brute</a></p>
      </div>}
    </div>}
    <label className="block text-sm" htmlFor="paper-capital">Capital hypothétique (MEX)</label>
    <input id="paper-capital" className="w-full rounded-lg border border-zinc-700 bg-transparent p-3" inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} />
    {current && <p className="text-sm" role="status">{valid?'Montant couvert par le dernier solde observé.':'Montant invalide ou supérieur au dernier solde observé.'}</p>}
    {capital!==null && price!==null && <p className="text-sm">Valorisation indicative : {dollars(Number(capital)/1e18*price)}</p>}
    <label htmlFor="paper-fee" className="block text-sm">Hypothèse de frais par swap (points de base, 30 = 0,30 %)</label>
    <input id="paper-fee" className="w-full rounded-lg border border-zinc-700 bg-transparent p-3" inputMode="numeric" value={feeBps} onChange={e=>setFeeBps(e.target.value)} />
    {fee ? <div className="space-y-2 text-sm">
      <p>Coût théorique de deux swaps à cours constant : <strong>{formatAtomic(fee.loss)} MEX</strong></p>
      <p>Capital restant : <strong>{formatAtomic(fee.remaining)} MEX</strong></p>
      <p>Hausse brute minimale pour compenser ces seuls frais : {((1/(1-bps/10000)**2-1)*100).toFixed(4)} %</p>
      <p className="text-xs text-zinc-400">Simulation arithmétique, hors gaz EGLD, impact de prix et slippage. Aucun résultat de backtest ni gain réalisé.</p>
    </div> : <p className="text-sm text-amber-300">Montant ou frais invalides.</p>}
    <div className="border-t border-zinc-700 pt-3 text-sm text-zinc-400">Trading réel indisponible : coffre, autorisation révocable, cotations exécutables, budget de gaz et validation Guardian LIA requis.</div>
  </section>
}
