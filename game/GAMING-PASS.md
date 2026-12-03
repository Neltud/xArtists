# Gaming Pass and AI construction — design contract (not production)
Status: proposed, disabled for monetary operations. The room studio currently generates deterministic local geometry for free; no AI GPU or wallet is connected.

## Session flow
1. xPortal authenticates the wallet, and a separate explicit on-chain approval authorizes a funded escrow or dedicated game account. WalletConnect authentication alone grants no spending right. Never collect the main private key.
2. A short-lived session public key is registered with the game contract. The wallet owner approves the exact chain, contract, session expiry, allowed operations, currency, maximum per operation and cumulative cap. A relayer may submit a contract call using its own transaction signature; the contract verifies the separately signed game intent. Relayed v3 alone does not remove sender signature requirements.
3. Each intent binds protocol version, chain ID, verifying contract, owner, session ID, nonce, action, resource ID, recipient, currency, max atomic amount, quote ID and expiry. Reject unknown actions, unrestricted transfers, replays, stale or mismatched quotes. Use a canonical, domain-separated encoding; test Ed25519 verification on devnet. Never assume native xPortal session keys.
4. Reserve funds atomically before a job; the on-chain contract checks remaining budget, allowlisted recipients, nonce, expiry and revocation. No concurrent double spend. Allow the owner to revoke new reservations immediately and withdraw available funds; existing reservations must settle or expire under an explicit timeout.
5. The game acknowledges an accepted request instantly, but marks ownership/payment as pending until confirmed. Refund/cancel unused or failed reservations according to disclosed rules. No blind unlimited approvals, no fake blockchain state.

## Metered AI build
Quote ID, currency, provider, GPU model/count, timestamped bid, minimum lease duration, estimated GPU seconds, idle/lease overhead, CPU, storage, margin, chain fees and applicable tax. Separate generation, creator price, ongoing hosting and optional NFT mint. Price cap must be presented before a job starts. Actual metering is server-side; compute receipts link job ID, model and image digest, GPU wall time, provider lease and output content hash. Stop at cap; do not silently charge beyond it. Use idempotent reservation / settlement; do not bill unverified usage. Free local procedural preview is not AI. Prices in atomic units; currency conversion needs an expiring verified quote. Persist actual provider receipts and expose the invoice.

## 3D delivery
Scene spec -> bounded deterministic preview -> approved compute quote -> isolated job -> validate assets and licenses -> durable content-addressed storage -> preview/review -> publish or optional NFT. Use glTF for browser; OpenUSD optional offline. Keep user prompt and generated files as data; never execute arbitrary generated code. Limit geometry, textures, room sizes, network egress and allowed content. Verify rights, moderation, ownership and accessibility.

## Compute procurement
- NVIDIA CUDA first: verify Akash offers, provider, drivers, pinned image, price and benchmark. Akash GPU docs https://akash.network/docs/learn/core-concepts/gpu-deployments/ and https://akash.network/gpus/
- AMD ROCm separate adapter: verify exact GPU/OS/framework support and real provider offers; AMD SEV CPU support does not establish AMD GPU availability. https://rocm.docs.amd.com/en/latest/compatibility/compatibility-matrix.html
- NVIDIA OpenUSD tools: https://developer.nvidia.com/omniverse ; review/pin upstream skills before installing.
- Evaluate cost per accepted artifact, p95 completion time, VRAM and quality; no paid lease without authorization.

## Release gates
Devnet contract implementation, independent audit, signed payload vectors, replay/expiry/revocation/cross-chain/cap/concurrency/refund/timeout tests, reliable GPU receipt verification, wallet UX tests, browser/device tests, data durability and rollback. Mainnet spending remains disabled until verified.
Official wallet references: https://docs.multiversx.com/integrators/walletconnect-json-rpc-methods/ ; https://docs.multiversx.com/developers/signing-transactions/ ; https://docs.multiversx.com/developers/relayed-transactions/
