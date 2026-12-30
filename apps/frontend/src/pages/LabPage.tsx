import {xorusPublicCopy} from '../experience/xorusPublicCopy'
import { lazy, Suspense } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useI18n } from '../i18n/I18nContext'

const Analysis = lazy(() => import('../components/intelligence/XorusDecisionDesk'))
const Simulation = lazy(() => import('./SimulationLab'))
const Network = lazy(() => import('./EntityMap'))
const SculptureTurntable = lazy(() => import('../components/ArtworkTurntableLab'))

type LabView = 'analysis' | 'simulation' | 'network' | '3d'

export default function LabPage() {
  const { lang } = useI18n()
  const x = xorusPublicCopy(lang)
  const [params, setParams] = useSearchParams()
  const view: LabView = params.get('view') === 'network' ? 'network' : params.get('view') === '3d' ? '3d' : params.get('view') === 'simulation' ? 'simulation' : 'analysis'
  const select = (next: LabView) => {
    const updated = new URLSearchParams(params)
    updated.set('view', next)
    setParams(updated)
  }
  return <div className="xa-intelligence-layout">
    <section className="xa-lab !p-0">
      <header className="xa-intelligence-hero">
        <p className="xa-intelligence-eyebrow">{x('labKicker')}</p>
        <h1>{x('labTitle')}</h1>
        <p>{x('labIntro')}</p>
        <p role="status" className="xa-intelligence-status">{x('labStatus')}</p>
      </header>

      <section className="mt-5" aria-label={x('labChoose')}>
        <h2 className="mb-3 text-lg font-semibold">{x('labQuestion')}</h2>
        <nav aria-label={x('labNav')} className="xa-lab-switch">
          <button type="button" className="xa-button secondary" aria-pressed={view === 'analysis'} onClick={() => select('analysis')}>
            {x('labAnalysis')}
          </button>
          <button type="button" className="xa-button secondary" aria-pressed={view === 'simulation'} onClick={() => select('simulation')}>
            {x('labSimulation')}
          </button>
          <button type="button" className="xa-button secondary" aria-pressed={view === 'network'} onClick={() => select('network')}>
            {x('labConnections')}
          </button>
          <button type="button" className="xa-button secondary" aria-pressed={view === '3d'} onClick={() => select('3d')}>
            {x('labSculpture')}
          </button>
        </nav>
      </section>

      <section className="mt-5 min-w-0" aria-label={x('labSelected')}>
        <div className="xa-intelligence-card mb-4">
          <h2>{view === 'analysis'
            ? (x('labAnalysisTitle'))
            : view === 'simulation'
              ? (x('labSimTitle'))
            : view === 'network' ? (x('labMapTitle'))
            : (x('labPreview'))}</h2>
          <p>{view === 'analysis'
            ? (x('labAnalysisDesc'))
            : view === 'simulation'
              ? (x('labSimDesc'))
            : view === 'network' ? (x('labMapDesc'))
            : (x('labPreviewDesc'))}</p>
        </div>
        {view === '3d' && <p role="note" className="xa-intelligence-note mb-4">{x('lab3dNote')}</p>}
        <Suspense fallback={<p role="status" className="xa-intelligence-card">{x('labLoading')}</p>}>
          {view === 'analysis' ? <Analysis/> : view === '3d' ? <SculptureTurntable/> : view === 'network' ? <Network/> : <Simulation/>}
        </Suspense>
      </section>

      <details className="xa-intelligence-advanced mt-6">
        <summary>{x('labOther')}</summary>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link className="xa-button secondary" to="/agents">{x('labMeet')}</Link>
          <Link className="xa-button secondary" to="/create/digital-twin">{x('labPhoto')}</Link>
          <Link className="xa-button primary" to="/studio?mode=sculpture">{x('labPrepare')}</Link>
          <Link className="xa-button secondary" to="/create/nft-factory">{x('labDistributor')}</Link>
        </div>
      </details>
    </section>
  </div>
}
