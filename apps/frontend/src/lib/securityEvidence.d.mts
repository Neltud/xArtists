export type BoundaryRunState = 'passed' | 'failed' | 'pending' | 'inconclusive'
export type PublicPullRequest = { sha: string; state: 'merged' | 'closed' | 'draft' | 'open'; updatedAt: string }
export type BoundaryRun = { id: number; state: BoundaryRunState; updatedAt: string; url: string }
export type SecurityEvidence = { pr: PublicPullRequest; run: BoundaryRun | null; observedAt: string }
export function parsePullRequest(raw: unknown): PublicPullRequest
export function selectBoundaryRun(raw: unknown, sha: string): BoundaryRun | null
export function fetchSecurityEvidence(options?: { signal?: AbortSignal; fetcher?: typeof fetch }): Promise<SecurityEvidence>
