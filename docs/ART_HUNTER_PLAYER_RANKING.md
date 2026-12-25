# ART HUNTER — public ranking release gate

Status: local profile only; no verified multiplayer leaderboard.
Checked 2026-12-24: GET /v1/commercial/catalog reports walletless_account_session_enabled:false. The game stores culture-city-progress-v1 in browser storage. Neither editable local XP nor a public wallet address establishes a player's identity or score.

## Public pilot
- Guest play is free and local. The optional nickname is never uploaded; erase it locally by saving an empty value.
- Account route reports its own readiness; wallet route explicitly requests MultiversX mainnet. No other chain or signing is needed for play.
- District standings compare personal mission completion fractions, not other players. No rank without mission completion. No monetary value or token claim.

## Gates for a future public player leaderboard
1. Production account or MultiversX ownership proof: validated server session, domain/audience-specific challenges, expiration, server-generated single-use nonce, replay protection; verify signatures and address on server for wallet binding. No on-chain transaction required. Never use pasted addresses as authentication.
2. Persist opaque internal player identifiers and opt-in nickname; no email, full wallet address, or identity document in public response. Explicit publish/unpublish and moderation/reporting. Document retention, privacy and age eligibility.
3. Server-authoritative mission validation, issued mission challenges, versioned rules, deduplicated achievement keys, rate limits, replay protection and anomaly review. Existing client progress is never imported as verified competitive points. Local XP is not a trusted score.
4. Database migrations, uniqueness constraints, audit trail of validated achievements, deterministic tie rules and pagination. Separate test fixtures from live data.
5. Authenticated account and wallet tests (including wrong session, expired/replayed nonce), persistence, concurrent duplicate completion, score tampering, privacy opt-out, moderation and browser verification. Release only after production checks. No token, payment or betting linkage in this pilot.
