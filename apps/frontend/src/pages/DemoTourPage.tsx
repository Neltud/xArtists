/** Wallet-optional four-choice beginner guide; detailed customer journeys are progressive. */
import { Link, useLocation } from 'react-router-dom'
import { useI18n } from '../i18n/I18nContext'
import { useCopy } from '../experience/state'
import { clientGuide, classicGuidePath } from '../experience/clientGuide'
import Icon from '../experience/Icon'
import './client-guide.css'

export default function DemoTourPage() {
  const { lang } = useI18n()
  const t = useCopy()
  const {search}=useLocation()
  const {language, copy:c, intents}=clientGuide(lang)
  const hasIntents=lang==='fr'||lang==='en'
  const requestedIntents=new URLSearchParams(search).get('show')==='intents'
  const steps = [
    { to: '/museum', label: t('welcomeExplore'), lead: t('welcomeExploreDesc'), icon: 'museum' },
    { to: '/create/gallery', label: t('welcomeExhibit'), lead: t('welcomeExhibitDesc'), icon: 'museum' },
    { to: '/studio', label: t('welcomeCreate'), lead: t('welcomeCreateDesc'), icon: 'create' },
    { to: '/marketplace', label: t('welcomeMarket'), lead: t('welcomeMarketDesc'), icon: 'market' },
  ]
  const extra = [
    { to: '/dao', label: t('welcomeDao'), lead: t('welcomeDaoDesc') },
    { to: '/auction', label: t('auction'), lead: t('auctionLead') },
    { to: '/lia', label: t('lia'), lead: t('liaLead') },
    { to: '/offres', label: t('guideOffers'), lead: t('guideOffersLead') },
    { to: '/legal', label: t('legal'), lead: t('guideLegalLead') },
  ]
  return <div className="xa-container xa-guide-page" lang={lang} dir={lang==='ar'?'rtl':'ltr'}>
    <header className="xa-guide-header">
      <p className="xa-eyebrow">{t('guideSteps')}</p>
      <h1>{t('guideTitle')}</h1>
      <p className="xa-guide-lead">{t('guideIntro')}</p>
      <p className="xa-guide-notice" role="status"><Icon name="shield" size={18}/>{t('guideSaleNotice')}</p>
    </header>
    <section className="xa-guide-section" aria-labelledby="xa-guide-start">
      <h2 id="xa-guide-start">{t('welcomeAsk')}</h2>
      <ol className="xa-guide-steps">
        {steps.map((step,index)=><li key={step.to}>
          <Link className="xa-guide-step" to={step.to}>
            <span className="xa-guide-step-icon"><Icon name={step.icon} size={23}/></span>
            <span className="xa-guide-step-number">{String(index+1).padStart(2,'0')}</span>
            <strong>{step.label}</strong><span className="xa-guide-step-lead">{step.lead}</span>
            <span className="xa-guide-step-link">{t('open')}<Icon name="arrow" size={17}/></span>
          </Link>
        </li>)}
      </ol>
    </section>
    {hasIntents ? <details id="xa-guide-intents" className="xa-guide-progressive" lang={language} dir="ltr" open={requestedIntents||undefined}>
      <summary>{t('guideIntentPrompt')}<Icon name="chevron" size={17}/></summary>
      <div className="xa-guide-progressive-content">
        <p className="xa-guide-intent-notice">{c.notice}</p>
        <div className="xa-client-intents">
          {intents.map(intent=><details key={intent.id} className="xa-client-intent" data-intent={intent.id}>
            <summary><span><strong>{intent.title}</strong><small>{intent.status}</small></span><Icon name="chevron" size={19}/></summary>
            <div className="xa-client-intent-content">
              <ol>{intent.steps.map(step=><li key={step}>{step}</li>)}</ol>
              {intent.externalPage?<a className="xa-button primary" href={intent.path}>{intent.action}<Icon name="arrow" size={16}/></a>:<Link className="xa-button primary" to={intent.path}>{intent.action}<Icon name="arrow" size={16}/></Link>}
            </div>
          </details>)}
        </div>
      </div>
    </details> : <section id="xa-guide-intents" className="xa-guide-languages" aria-labelledby="xa-guide-languages-title">
      <h2 id="xa-guide-languages-title">{t('guideIntentPrompt')}</h2>
      <p>{t('guideIntentLocaleExplain')}</p>
      <nav className="xa-guide-language-actions" aria-label={t('guideIntentPrompt')}>
        <a href="/guide?world=page&amp;lang=fr&amp;show=intents#xa-guide-intents" hrefLang="fr" className="xa-button secondary">{t('guideIntentFrench')}<Icon name="arrow" size={16}/></a>
        <a href="/guide?world=page&amp;lang=en&amp;show=intents#xa-guide-intents" hrefLang="en" className="xa-button secondary">{t('guideIntentEnglish')}<Icon name="arrow" size={16}/></a>
      </nav>
    </section>}
    <section className="xa-guide-owner" aria-labelledby="xa-guide-owner-title">
      <div><h2 id="xa-guide-owner-title">{hasIntents?c.sellerTitle:t('guideOwnNftTitle')}</h2><p>{hasIntents?c.sellerDesc:t('guideOwnNftDesc')}</p></div>
      <Link to={hasIntents?classicGuidePath("/explore/market#xa-market-sell",language):'/marketplace#xa-market-sell'} className="xa-button secondary">{hasIntents?c.sellerAction:t('guideOwnNftAction')}<Icon name="arrow" size={16}/></Link>
    </section>
    <details className="xa-guide-advanced">
      <summary>{t('welcomeAdvanced')}<Icon name="chevron" size={17}/></summary>
      <div className="xa-guide-extra">{extra.map(step=><Link key={step.to} to={step.to} className="xa-guide-extra-link"><strong>{step.label}</strong><span>{step.lead}</span><Icon name="arrow" size={17}/></Link>)}</div>
    </details>
    <nav className="xa-guide-actions" aria-label={t('guideSteps')}>
      <Link to="/directory" className="xa-button secondary">{t('directory')}<Icon name="arrow" size={16}/></Link>
      <Link to="/roadmap" className="xa-button secondary">{t('roadmapLabel')}<Icon name="arrow" size={16}/></Link>
      <Link to="/museum" className="xa-button primary">{t('welcomeExplore')}<Icon name="arrow" size={16}/></Link>
    </nav>
  </div>
}
