# NFT Factory — unsigned plan and recovery journal

The new `apps/frontend/src/lib/factoryMintPlan.ts` builds deterministic Mainnet ESDTNFTCreate drafts from an archive manifest, an explicitly chosen artist address, a collection identifier and royalties. It reuses the Studio transaction builder. The image and metadata CIDs plus archive root and edition number are bound to each payload. The plan is unsigned and marks publication and signing as false.

The journal is a pure, sequential state machine. Reserve an edition before a potential wallet request, persist that reservation first, attach the resulting transaction hash and reconcile using the existing Mainnet read-only verifier. An unknown outcome or a missing hash blocks progression. A verified failed transaction permits a retry of the same edition, retaining the old hash. A confirmed matching transaction is not yet a proof of the emitted token identifier or ownership. Neither a local journal nor an imported JSON is an authenticity or authorization proof.

## Integration gates (not implemented by this PR)
- Independently verify published IPFS contents, durability and exact manifest root using the public IPFS verification workflow; verify collection ownership/role and wallet network.
- Durable authenticated journal storage with atomic compare-and-swap and exclusive lock across tabs/devices; never use a stale journal as authority. Before signing or resuming, recheck all claimed confirmations on chain and recover missing hashes from verified transaction history. No automatic retry of an uncertain wallet request.
- Present exact fees and edition, and obtain an explicit artist xPortal approval for each transaction or an explicitly approved bounded batch. Do not send from this module. Record actual NFT identifier from verified events and check ownership.
- Preserve the existing single NFT Studio and Marketplace. No financial or deployment flags are changed.

The manifest export allows names longer than the current on-chain builder (50 characters). The plan rejects those names rather than truncating them or silently changing the metadata. The tests include a 10,000-draft scenario, not a 10,000-transaction execution.


## Device-local preparation UI

NFT Factory → Publier → Préparer et retrouver mon lot NFT accepts an exported archive manifest (up to 16 MiB), a public artist address, an existing collection identifier and royalties. It creates or reopens the same unsigned plan's journal in IndexedDB and provides JSON downloads. No private key, wallet connection, signing or IPFS request is needed for preparation. Reopen with the original manifest and identical inputs; changing royalties for the same wallet/collection/root does not replace the record.

The IndexedDB implementation uses one read-write transaction with strict durability requested, reads the current revision, validates the journal against the plan, and commits only after completion. Reserve, attach and reconciliation methods compare revisions; reconciliation reads the chain outside the database transaction and cannot overwrite a concurrent change. These transitions are not exposed by the UI and are not linked to any signer. Browser eviction, deletion, another origin, another device and malicious local modification remain possible; the downloaded journal is for review, not a trusted import. No backend, account authorization or cross-device locking is delivered here. Never treat a local receipt as an on-chain proof.

The browser test exports a real two-edition manifest, prepares a journal, downloads it, reloads the page, reopens it and verifies a changed royalty cannot overwrite it. It observes no Studio media or transaction POST. CI validation remains required.

## Explicit per-edition xPortal path

The new Factory wallet step checks a matching live artist xPortal session, explicit rights/consent, public IPFS bytes and the exact deterministic transaction payload, then confirms collection ownership and NFTCreate role. It commits the journal reservation before opening the existing wallet signer. No automatic retry, batch signing, payment or storage upload. A refusal, disconnect, unknown result or absent transaction hash keeps the reservation pending. Do not clear the journal to bypass this; recover the actual matching hash from xPortal or Explorer. If no transaction exists, operator reconciliation is required; there is deliberately no reset path yet. A matching final transaction is not yet a proof of emitted token ownership. The local journal serializes the same plan within this browser, not across devices or unrelated mint paths. Real wallet acceptance and published media remain release prerequisites; the plan export itself still has signingEnabled:false.
