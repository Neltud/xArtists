import { Link } from 'react-router-dom'
import { ARTX_DRAFT } from '../config/artxTokenomics'

/** Project status, never an account asset or an estimated wallet balance. */
export default function ArtxWalletPreview() {
  return (
    <section aria-labelledby="artx-wallet-title" data-artx-status="draft" className="rounded-2xl border border-purple-500/30 bg-black/85 p-4 space-y-3">
      <div className="flex items-center gap-3">
        <img src={ARTX_DRAFT.logo} alt="" width={64} height={44} className="shrink-0 object-contain" />
        <div className="min-w-0">
          <h2 id="artx-wallet-title" className="text-lg font-semibold">ARTX</h2>
          <p className="text-xs text-zinc-400">xArtists Experience Token · Projet MultiversX</p>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div><dt>Solde</dt><dd data-artx-balance="unavailable">—</dd></div>
        <div><dt>État</dt><dd>Non émis</dd></div>
        <div><dt>Plafond retenu</dt><dd>{ARTX_DRAFT.maxSupply.toLocaleString('fr-FR')} ARTX</dd></div>
        <div><dt>Identifiant ESDT</dt><dd>Non attribué</dd></div>
      </dl>
      <p className="text-xs text-zinc-300">Aucun solde ARTX vérifiable à ce jour. Ce projet n’entre pas dans les totaux de ton portefeuille. Achat, transfert et récompenses indisponibles.</p>
      <Link to="/finance/governance" className="xa-button secondary">Consulter l’étude DAO</Link>
    </section>
  )
}
