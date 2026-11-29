# NFT Factory — unsigned plan and recovery journal

The new `apps/frontend/src/lib/factoryMintPlan.ts` builds deterministic Mainnet ESDTNFTCreate drafts from an archive manifest, an explicitly chosen artist address, a collection identifier and royalties. It reuses the Studio transaction builder. The image and metadata CIDs plus archive root and edition number are bound to each payload. The plan is unsigned and marks publication and signing as false.

The journal is a pure, sequential state machine. Reserve an edition before a potential wallet request, persist that reservation first, attach the resulting transaction hash and reconcile using the existing Mainnet read-only verifier. An unknown outcome or a missing hash blocks progression. A verified failed transaction permits a retry of the same edition, retaining the old hash. A confirmed matching transaction is not yet a proof of the emitted token identifier or ownership. Neither a local journal nor an imported JSON is an authenticity or authorization proof.

## Integration gates (not implemented by this PR)
- Independently verify published IPFS contents, durability and exact manifest root using the public IPFS verification workflow; verify collection ownership/role and wallet network.
- Durable authenticated journal storage with atomic compare-and-swap and exclusive lock across tabs/devices; never use a stale journal as authority. Before signing or resuming, recheck all claimed confirmations on chain and recover missing hashes from verified transaction history. No automatic retry of an uncertain wallet request.
- Present exact fees and edition, and obtain an explicit artist xPortal approval for each transaction or an explicitly approved bounded batch. Do not send from this module. Record actual NFT identifier from verified events and check ownership.
- Preserve the existing single NFT Studio and Marketplace. No financial or deployment flags are changed.

The manifest export allows names longer than the current on-chain builder (50 characters). The plan rejects those names rather than truncating them or silently changing the metadata. The tests include a 10,000-draft scenario, not a 10,000-transaction execution.
