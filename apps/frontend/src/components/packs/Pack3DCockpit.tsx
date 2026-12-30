import {genesisCopy} from '../../experience/genesisCopy'
/**
 * Truthful public cockpit. No fabricated consensus, model votes, TRO price,
 * confidence score, target price, impact sentiment or simulated real-time feed.
 */
import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import IntentXPortalPanel from '../../command-center/IntentXPortalPanel'

type Props = {
  packId?: string
  compact?: boolean
  className?: string
  showIntents?: boolean
}

export default function Pack3DCockpit({
  packId,
  compact = false,
  className = '',
  showIntents = true,
}: Props) {
  const { lang } = useI18n()
  return (
    <div className={className}>
      <section className="xa-truth-card" aria-label={genesisCopy(lang,'console')}>
        <div className="xa-truth-card-heading">
          <span className="xa-truth-label">{genesisCopy(lang,'paperFirst')}</span>
          <h3>{packId ? `Pack ${packId}` : 'LIA'} · {genesisCopy(lang,'statusVerified')}</h3>
          <p>{genesisCopy(lang,'noConsensus')}</p>
        </div>
        <div className="xa-truth-status-grid">
          <div><span>{genesisCopy(lang,'agentSignal')}</span><strong>—</strong><small>{genesisCopy(lang,'noSource')}</small></div>
          <div><span>{genesisCopy(lang,'consensus')}</span><strong>—</strong><small>{genesisCopy(lang,'unavailable')}</small></div>
          <div><span>$TRO</span><strong>—</strong><small>{genesisCopy(lang,'noEgldPrice')}</small></div>
        </div>
        {!compact && <p className="xa-truth-footnote">{genesisCopy(lang,'governanceNote')}</p>}
        <div className="xa-truth-links">
          <Link to="/dao">{genesisCopy(lang,'dao')}</Link>
          <Link to="/staking">{genesisCopy(lang,'staking')}</Link>
        </div>
      </section>
      {showIntents && <div className="xa-truth-intents">
        <p className="xa-truth-footnote">{genesisCopy(lang,'intentNote')}</p>
        <IntentXPortalPanel />
      </div>}
    </div>
  )
}
