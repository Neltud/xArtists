# LIA native migration

Source: Gz-final-export.vbundle (private historical export; do not commit archive or credentials).

## Inventory verified against main

| Component | Current repository | Migration decision |
|---|---|---|
| packages/mx-agent-kit/characters/xartists-mint-agent.json | Present | Reuse agent configuration after review |
| apps/frontend/src/components/AgentMonitor.tsx | Present | Inspect runtime integration |
| apps/frontend/src/components/AI/WarpsMintAgent.tsx | Present | Inspect mint intent and wallet confirmation |
| apps/frontend/src/context/WalletContext.tsx | Present | Verify public wallet continuity |
| data/vellum_workflow_api.json | 404 | Do not restore legacy API configuration |
| workspace/routes/lia/trigger.js and stream.js | Historical archive | Replace Vellum calls with native job API and event stream |

## Native job contract (proposed)

Job types: editorial.daily, nft.prepare, market.observe, portfolio.read. States: queued, running, awaiting_review, succeeded, failed, cancelled. Require authenticated job creation, idempotency key, bounded retries, redacted audit events and per-agent permissions. Read-only and preparation by default. No automatic blockchain signing or payments. Editorial publication requires verified source dates, rights, primary IDs and independent groups; abstain on unresolved contradictions. Never import private keys from the historical archive.

## Acceptance gates

Identify actual production frontend and deployment workflow; verify existing wallet address publicly; test native orchestration without Vellum; verify cancellation, retry and access control; verify editorial archive publication; preserve marketplace and wallet flows. This inventory does not establish runtime functionality or deployment.
