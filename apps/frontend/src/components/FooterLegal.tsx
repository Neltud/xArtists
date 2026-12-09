import {localizeChild as xaLocalize, renderChild as xaRender} from '../i18n/phraseRuntime'
/**
 * Footer juridique global — disclaimer non-custodial / paper / fiat tiers.
 */
import { Link } from 'react-router-dom'
import { LINKS } from '../config/links'
import { LEGAL_ENTITY } from '../config/legalEntity'

export const LEGAL_FOOTER_DISCLAIMER =
  'xArtists · Exploration et outils non-custodiaux. LIA en simulation, sans conseil financier ni rendement garanti. Services de paiement soumis à disponibilité et validation.'

export default function FooterLegal() {
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-white/5 bg-black/40 px-3 py-5 pb-24 md:pb-6">
      <div className="mx-auto max-w-6xl space-y-3">
        <p className="text-[10px] leading-relaxed text-zinc-500 text-center sm:text-left">
          {xaRender(LEGAL_FOOTER_DISCLAIMER)}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-zinc-600 sm:justify-start">
          <Link to="/legal" className="hover:text-zinc-400 underline-offset-2 hover:underline">
            {xaRender("Mentions légales ")}</Link>
          <Link to="/legal?tab=cgu" className="hover:text-zinc-400 underline-offset-2 hover:underline">
            {xaRender("Conditions ")}</Link>
          <Link to="/legal?tab=privacy" className="hover:text-zinc-400 underline-offset-2 hover:underline">{xaRender("Confidentialité ")}</Link>
          <Link to="/legal?tab=terms" className="hover:text-zinc-400 underline-offset-2 hover:underline">{xaRender("Conditions de vente ")}</Link>
          <Link to="/legal?tab=risk" className="hover:text-zinc-400 underline-offset-2 hover:underline">
            {xaRender("Risques ")}</Link>
          <a href={LINKS.github} className="hover:text-zinc-400" target="_blank" rel="noreferrer">
            {xaRender("GitHub ")}</a>
          <span>{xaRender("MultiversX mainnet")}</span>
          <span>
            © {xaRender(year)} {xaRender(LEGAL_ENTITY.publisherName || 'xArtists')}
          </span>
        </div>
      </div>
    </footer>
  )
}
