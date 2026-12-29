/** Intent-based, wallet-optional customer guide. Navigation only. */
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n/I18nContext'
import { clientGuide, classicGuidePath } from '../experience/clientGuide'
import Icon from '../experience/Icon'
import './client-guide.css'

export default function DemoTourPage() {
  const { lang } = useI18n()
  const {language, fallback, copy:c, intents}=clientGuide(lang)
  return <div className="xa-container xa-guide-page" lang={language} dir="ltr">
    <header className="xa-guide-header">
      <p className="xa-eyebrow">{c.kicker}</p>
      <h1>{c.title}</h1>
      <p className="xa-guide-lead">{c.intro}</p>
      {fallback&&<p role="status" className="xa-guide-notice">{c.fallback}</p>}
      <p className="xa-guide-notice" role="note"><Icon name="shield" size={18}/>{c.notice}</p>
    </header>
    <section className="xa-guide-section" aria-labelledby="xa-guide-start">
      <h2 id="xa-guide-start">{c.question}</h2>
      <div className="xa-client-intents">
        {intents.map(intent=><details key={intent.id} className="xa-client-intent" data-intent={intent.id}>
          <summary><span><strong>{intent.title}</strong><small>{intent.status}</small></span><Icon name="chevron" size={19}/></summary>
          <div className="xa-client-intent-content">
            <ol>{intent.steps.map(step=><li key={step}>{step}</li>)}</ol>
            {intent.externalPage?<a className="xa-button primary" href={intent.path}>{intent.action}<Icon name="arrow" size={16}/></a>:<Link className="xa-button primary" to={intent.path}>{intent.action}<Icon name="arrow" size={16}/></Link>}
          </div>
        </details>)}
      </div>
    </section>
    <section className="xa-guide-owner" aria-labelledby="xa-guide-owner-title">
      <div><h2 id="xa-guide-owner-title">{c.sellerTitle}</h2><p>{c.sellerDesc}</p></div>
      <Link to={classicGuidePath("/explore/market#xa-market-sell",language)} className="xa-button secondary">{c.sellerAction}<Icon name="arrow" size={16}/></Link>
    </section>
    <details className="xa-guide-advanced">
      <summary>{c.advanced}<Icon name="chevron" size={17}/></summary>
      <div className="xa-guide-extra">{c.extras.map(step=><Link key={step.to} to={classicGuidePath(step.to,language)} className="xa-guide-extra-link"><strong>{step.title}</strong><span>{step.lead}</span><Icon name="arrow" size={17}/></Link>)}</div>
    </details>
    <nav className="xa-guide-actions" aria-label={c.advanced}>
      <Link to="/directory" className="xa-button secondary">{c.directory}<Icon name="arrow" size={16}/></Link>
      <Link to="/roadmap" className="xa-button secondary">{c.roadmap}<Icon name="arrow" size={16}/></Link>
      <Link to="/legal" className="xa-button secondary">{c.legal}<Icon name="arrow" size={16}/></Link>
    </nav>
  </div>
}
