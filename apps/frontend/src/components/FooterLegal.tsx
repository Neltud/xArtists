import {localizeChild as xaLocalize, renderChild as xaRender} from '../i18n/phraseRuntime'
/**
 * Footer juridique global — disclaimer non-custodial / paper / fiat tiers.
 */
import { Link } from 'react-router-dom'
import { LINKS } from '../config/links'
import { LEGAL_ENTITY } from '../config/legalEntity'
import { useI18n } from '../i18n/I18nContext'

export const LEGAL_FOOTER_DISCLAIMER =
  'xArtists propose des services culturels et des interfaces Web3. xOrus/Chorus : analyse éducative PAPER, non exécutable. Les paiements et services tiers ont des conditions distinctes. Les mises réelles sont fermées. Vos droits légaux sont préservés.'

export function legalFooterDisclaimer(fr: boolean): string {
  return fr ? LEGAL_FOOTER_DISCLAIMER : 'xArtists offers cultural services and Web3 interfaces. xOrus/Chorus: educational, non-executable PAPER analysis. Payments and third-party services have separate terms. Real-money betting is closed. Statutory rights remain.'
}

export default function FooterLegal() {
  const { lang } = useI18n()
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-white/5 bg-black/40 px-3 py-5 pb-24 md:pb-6">
      <div className="mx-auto max-w-6xl space-y-3">
        <p className="text-[10px] leading-relaxed text-zinc-500 text-center sm:text-left">
          {legalFooterDisclaimer(lang === 'fr')}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-zinc-600 sm:justify-start">
          <Link to="/legal" className="hover:text-zinc-400 underline-offset-2 hover:underline">
            {xaRender("Mentions légales ")}</Link>
          <Link to="/legal?tab=cgu" className="hover:text-zinc-400 underline-offset-2 hover:underline">
            {xaRender("Conditions ")}</Link>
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
