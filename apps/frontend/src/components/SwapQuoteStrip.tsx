/** A no-wallet, source-honest status for the legacy swap intent prompt. */
import { useI18n } from '../i18n/I18nContext'

export default function SwapQuoteStrip({ query }: { query: string }) {
  const { lang } = useI18n()
  if (!/swap|échanger|exchange|trade/i.test(query)) return null

  return (
    <div className="px-4 pb-2 text-[11px] font-mono border-t border-white/5 pt-2">
      <p className="text-[10px] uppercase tracking-wider text-amber-500/80 mb-1">
        {lang === 'fr' ? 'Comparaison de routes · recherche' : 'Route comparison · research'}
      </p>
      <p className="text-amber-200/70" role="status">
        {lang === 'fr'
          ? 'Aucune cotation vérifiée. Aucune transaction.'
          : 'No verified quote. No transaction.'}
      </p>
    </div>
  )
}
