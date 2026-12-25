/**
 * Certificat de jumeau numérique métrique (sculpture 1/1).
 * grade metric-certified uniquement si pipeline labo + scale bar + hash mesh.
 */

export type TwinGrade = 'browser-approx' | 'relative' | 'metric-certified'

export type DigitalTwinCertificate = {
  version: '1.0'
  grade: TwinGrade
  title: string
  artist: string
  physical?: {
    objectId?: string
    inventoryNote?: string
    material?: string
  }
  capture: {
    imageCount: number
    overlapHint?: string
    scaleBarCm?: number
    scaleBarCount?: number
    capturedAt?: string
  }
  pipeline: {
    engine: 'colmap' | 'meshroom' | 'browser-approx'
    engineVersion?: string
    pipelineId: string
    workerHost?: string
  }
  metric: {
    heightCm: number
    widthCm: number
    depthCm: number
    circumferenceCm?: number
    unit: 'cm'
    scaleApplied: boolean
  }
  mesh: {
    format: 'glb' | 'gltf'
    sha256: string
    cid?: string
    vertexCount?: number
    faceCount?: number
  }
  qc: {
    holeRatio: number
    watertight: boolean
    notes?: string[]
  }
  issuer: string
  issuedAt: string
  disclaimer: string
}

export const TWIN_DISCLAIMER_METRIC =
  'Certificat xArtists paper — jumeau produit par pipeline photogrammétrie labo. ' +
  'Mint 1/1 on-chain uniquement après GO_LIVE et URI IPFS figée. ' +
  'Ce n’est pas un produit financier.'

export const TWIN_DISCLAIMER_BROWSER =
  'Approximation navigateur uniquement — non métrique, non certifiée labo. Paper only.'

export function createBrowserApproxCertificate(opts: {
  title: string
  artist: string
  heightCm: number
  widthCm: number
  depthCm: number
  circumferenceCm?: number
  imageCount: number
  sha256Placeholder?: string
}): DigitalTwinCertificate {
  return {
    version: '1.0',
    grade: 'browser-approx',
    title: opts.title,
    artist: opts.artist,
    capture: { imageCount: opts.imageCount },
    pipeline: {
      engine: 'browser-approx',
      pipelineId: `browser-${Date.now()}`,
    },
    metric: {
      heightCm: opts.heightCm,
      widthCm: opts.widthCm,
      depthCm: opts.depthCm,
      circumferenceCm: opts.circumferenceCm,
      unit: 'cm',
      scaleApplied: false,
    },
    mesh: {
      format: 'glb',
      sha256: opts.sha256Placeholder || 'pending',
    },
    qc: {
      holeRatio: 1,
      watertight: false,
      notes: ['browser-approx — not lab grade'],
    },
    issuer: 'xArtists browser pipeline',
    issuedAt: new Date().toISOString(),
    disclaimer: TWIN_DISCLAIMER_BROWSER,
  }
}

/** Construit un certificat metric-certified à partir du résultat worker COLMAP */
export function createMetricCertificate(opts: {
  title: string
  artist: string
  scaleBarCm: number
  imageCount: number
  heightCm: number
  widthCm: number
  depthCm: number
  circumferenceCm?: number
  sha256: string
  cid?: string
  vertexCount?: number
  faceCount?: number
  holeRatio: number
  watertight: boolean
  engine?: 'colmap' | 'meshroom'
  engineVersion?: string
  workerHost?: string
  physical?: DigitalTwinCertificate['physical']
}): DigitalTwinCertificate {
  const cert: DigitalTwinCertificate = {
    version: '1.0',
    grade: 'metric-certified',
    title: opts.title,
    artist: opts.artist,
    physical: opts.physical,
    capture: {
      imageCount: opts.imageCount,
      scaleBarCm: opts.scaleBarCm,
      scaleBarCount: 1,
      overlapHint: '>=60%',
      capturedAt: new Date().toISOString(),
    },
    pipeline: {
      engine: opts.engine || 'colmap',
      engineVersion: opts.engineVersion,
      pipelineId: `lab-${opts.engine || 'colmap'}-${Date.now()}`,
      workerHost: opts.workerHost,
    },
    metric: {
      heightCm: opts.heightCm,
      widthCm: opts.widthCm,
      depthCm: opts.depthCm,
      circumferenceCm: opts.circumferenceCm,
      unit: 'cm',
      scaleApplied: true,
    },
    mesh: {
      format: 'glb',
      sha256: opts.sha256,
      cid: opts.cid,
      vertexCount: opts.vertexCount,
      faceCount: opts.faceCount,
    },
    qc: {
      holeRatio: opts.holeRatio,
      watertight: opts.watertight,
      notes:
        opts.holeRatio > 0.05
          ? ['holeRatio above soft threshold — review before mint']
          : ['qc pass soft thresholds'],
    },
    issuer: 'xArtists digital twin lab (paper until GO_LIVE)',
    issuedAt: new Date().toISOString(),
    disclaimer: TWIN_DISCLAIMER_METRIC,
  }
  // Never label incomplete or malformed laboratory metadata as metric-certified.
  // This is a local paper gate, not evidence that the underlying GLB was measured.
  const gate = canMintOneOfOne(cert)
  if (!gate.ok) {
    cert.grade = 'relative'
    cert.metric.scaleApplied = false
    cert.qc.notes = [gate.reason]
    cert.disclaimer = 'Données labo incomplètes ou invalides — non metric-certified. Paper only; aucune certification physique ni mint.'
  }
  return cert
}

const finitePositive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0
const positiveInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0
const optionalPositiveInteger = (value: unknown): boolean =>
  value === undefined || positiveInteger(value)

/** Paper metadata eligibility only. SHA format is NOT verification of GLB bytes,
 * and declared watertightness/measurements are NOT independently certified. */
export function canMintOneOfOne(cert: DigitalTwinCertificate | null | undefined): {
  ok: boolean
  reason: string
} {
  if (!cert || typeof cert !== 'object' || cert.version !== '1.0' || cert.grade !== 'metric-certified') {
    return { ok: false, reason: 'Grade must be metric-certified (lab COLMAP + scale bar)' }
  }
  if (!cert.pipeline || !['colmap', 'meshroom'].includes(cert.pipeline.engine)) {
    return { ok: false, reason: 'Laboratory pipeline required' }
  }
  const metric = cert.metric
  if (!metric || metric.scaleApplied !== true || metric.unit !== 'cm' ||
      !finitePositive(metric.heightCm) || !finitePositive(metric.widthCm) || !finitePositive(metric.depthCm) ||
      (metric.circumferenceCm !== undefined && !finitePositive(metric.circumferenceCm))) {
    return { ok: false, reason: 'Finite positive measured dimensions and applied centimetre scale required' }
  }
  const capture = cert.capture
  if (!capture || !finitePositive(capture.scaleBarCm) || !optionalPositiveInteger(capture.scaleBarCount)) {
    return { ok: false, reason: 'Finite positive scale bar required' }
  }
  if (!positiveInteger(capture.imageCount) || capture.imageCount < 40) {
    return { ok: false, reason: 'Need ≥ 40 images for lab grade' }
  }
  const mesh = cert.mesh
  if (!mesh || !['glb', 'gltf'].includes(mesh.format) || typeof mesh.sha256 !== 'string' ||
      mesh.sha256.length !== 64 || !/^[0-9a-f]{64}$/i.test(mesh.sha256) ||
      !optionalPositiveInteger(mesh.vertexCount) || !optionalPositiveInteger(mesh.faceCount)) {
    return { ok: false, reason: 'Valid mesh SHA-256 format and positive topology counts required when provided' }
  }
  const qc = cert.qc
  if (!qc || typeof qc.holeRatio !== 'number' || !Number.isFinite(qc.holeRatio) || qc.holeRatio < 0 || qc.holeRatio > 0.08 || qc.watertight !== true) {
    return { ok: false, reason: 'QC requires finite holeRatio between 0 and 0.08 and declared watertight topology' }
  }
  return { ok: true, reason: 'Eligible for paper mint 1/1 (SC after GO_LIVE); metadata gate only, no physical proof' }
}

export function dispatchMintSculpture1of1(cert: DigitalTwinCertificate, extra?: Record<string, unknown>) {
  const gate = canMintOneOfOne(cert)
  window.dispatchEvent(
    new CustomEvent('lia-intent', {
      detail: {
        lip: {
          type: 'MINT_SCULPTURE_1OF1',
          paper: true,
          raw: `mint sculpture 1of1 ${cert.title}`,
          eligible: gate.ok,
          gateReason: gate.reason,
          certificate: cert,
          ...extra,
          ts: new Date().toISOString(),
        },
      },
    }),
  )
  return gate
}
