# RWA Escrow Bridge — source P1 / release hold

**Mainnet deployment or upgrade: NO-GO.** This file records source and
verification requirements, not an operator command sequence. No verified RWA
escrow deployment address or existing customer positions are established by
this repository.

## Current source (historical review, not deployment proof)

1. `openEscrow` rejects identical payer and seller.
2. `resolveDispute` enforces a seven-day cooling interval.
3. `getDisputeCoolingSecs` exposes the configured interval.

**Release protection remains incomplete:** the present source releases payment
to the seller after either payer receipt confirmation or the attestor's proof.
Seller-favouring owner dispute resolution checks cooling but does not require
the same physical receipt, authenticity, condition and legal-title evidence.
These are source observations, not proof of an exploitable deployed contract.
Do not enable new deposits or payout routes using this source.

## Deployment and storage verification

The public `data/contracts.json` registry does not register an RWA escrow
bridge address. The listed agent-stake escrow is a separate product. Absence
from the repository does not prove that no legacy instance or locked funds
exist. Independently confirm the correct network, bytecode, owner/governance,
escrow inventory, liabilities and exact state before choosing an upgrade plan.

[Draft PR #430](https://github.com/Neltud/xArtists/pull/430) proposes four
logical release gates (receipt, authenticity verification, condition and legal
title), but changes the stored `Escrow` type by appending six fields and
changes an event payload. It is not byte-compatible with the historical
nine-field `escrows` mapper representation. In-place upgrade requires an
explicit, versioned storage/ABI plan validated using legacy binary snapshots,
an actual VM migration and independent audit; green fresh-instance tests do not
establish that a migration is safe. A separate audited v2 deployment may be
evaluated only after legacy liabilities are inventoried and existing rights
preserved. Never assert physical title from an NFT, a proof hash, or attestor
signature alone.

## Evidence required before a future release decision

- Exact, independently checked deployed address, bytecode hash, chain ID,
  storage/ABI and current balances or documented absence of deployment.
- Documented authority/role separation, physical custody and authenticity,
  evidence provenance, condition, delivery and legal-title verification.
- Actual VM tests for all entry paths, no release without all proofs,
  dispute cooling, refunds, no replay, no double payout, and legacy state
  recovery where applicable.
- Independent security, legal and operational review; separate owner
  authorization for any transaction. No credentials in source, logs or chat.

Read-only source review and disposable offline tests are permitted within
the development process; no live contract upgrade, deployment, fund movement,
payment or settlement is authorized by this document.
