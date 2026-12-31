// Public, read-only evidence for the xArtists documentation boundary.
const API = 'https://api.github.com/repos/Neltud/xArtists'
const PR = 743
const CHECK = 'Security documentation boundary'
const SHA = /^[a-f0-9]{40}$/
const date = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : null

export function parsePullRequest(raw) {
  if (!raw || raw.number !== PR || !SHA.test(raw.head?.sha || '') ||
      !['open', 'closed'].includes(raw.state) || typeof raw.merged !== 'boolean' ||
      typeof raw.draft !== 'boolean' || !date(raw.updated_at)) {
    throw new Error('Unverified public pull request response')
  }
  return {
    sha: raw.head.sha,
    state: raw.merged ? 'merged' : raw.state === 'closed' ? 'closed' : raw.draft ? 'draft' : 'open',
    updatedAt: raw.updated_at,
  }
}

export function selectBoundaryRun(raw, sha) {
  if (!SHA.test(sha) || !Array.isArray(raw?.workflow_runs)) return null
  const runs = raw.workflow_runs.filter(run =>
    run && run.name === CHECK && run.head_sha === sha && run.event === 'pull_request' &&
    Number.isSafeInteger(run.id) && run.id > 0 && date(run.updated_at) && date(run.created_at))
  // Newest run wins; reruns use the latest status of that same run.
  runs.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.id - a.id)
  const run = runs[0]
  if (!run) return null
  const state = run.status === 'completed'
    ? run.conclusion === 'success' ? 'passed' : run.conclusion === 'failure' ? 'failed' : 'inconclusive'
    : ['queued', 'in_progress', 'requested', 'waiting', 'pending'].includes(run.status) ? 'pending' : 'inconclusive'
  return { id: run.id, state, updatedAt: run.updated_at,
    url: 'https://github.com/Neltud/xArtists/actions/runs/' + run.id }
}

export async function fetchSecurityEvidence({ signal, fetcher = globalThis.fetch } = {}) {
  const read = async url => {
    const response = await fetcher(url, { signal, credentials: 'omit', cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json' } })
    if (!response.ok) throw new Error('Public evidence unavailable')
    return response.json()
  }
  const pr = parsePullRequest(await read(API + '/pulls/' + PR))
  let run = null
  try {
    run = selectBoundaryRun(await read(API + '/actions/runs?event=pull_request&head_sha=' + pr.sha + '&per_page=100'), pr.sha)
  } catch (error) {
    if (signal?.aborted) throw error
  }
  return { pr, run, observedAt: new Date().toISOString() }
}
