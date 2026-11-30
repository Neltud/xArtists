# NFT Factory — Filebase CAR pilot (alternative to Pinata or a VPS)

Provider documentation checked 2026-11-29:
- https://filebase.com/free/
- https://filebase.com/docs/account/pricing
- https://filebase.com/docs/ipfs/rpc-api
- https://filebase.com/docs/ipfs/pinning/pinning-files

Filebase advertises 5 GB of pooled free storage, no credit card, and CAR import through its IPFS RPC. Marketing lists 10 GB monthly IPFS bandwidth; pricing docs list 5 GB. Use the more conservative 5 GB until the account dashboard confirms the limit. The free tier is for small workloads, not a production retention SLA. Do not upgrade or enable billing without a separate approved quote. A 10,000-image commercial lot is NOT supported by this pilot.

## One-time operator setup

Create an account on https://console.filebase.com/ and one IPFS bucket (not a general object-storage bucket), then obtain the bucket-scoped IPFS API token according to the RPC documentation. Keep it in an operator secret store/environment; never put it in Git, the frontend, chat, shell history, screenshots, logs or command-line arguments. Confirm the plan is free, the bucket is yours, the quota available, and the intended public gateway. Do not make a public pin of unauthorized artwork. IPFS publication may be irreversible even if the provider pin is later removed.

## Offline verification, then an explicitly approved publication

In a checkout of this reviewed branch, with Node 22+ and locked dependencies installed:

```sh
cd apps/frontend
npm ci
node scripts/publish-filebase-car.mjs --archive collection.car --manifest collection.json
```

This first command performs no networking. It checks every block hash, the single root, the image and metadata CIDs, the exact SHA-256 values and the absence of unrelated blocks. Pilot max: 100 editions / 64 MiB image bytes / 72 MiB CAR.

After reviewing the root and receiving approval for this exact lot and the public disclosure, provide FILEBASE_IPFS_TOKEN through your secure environment, then run ONCE:

```sh
node scripts/publish-filebase-car.mjs --archive collection.car --manifest collection.json \
  --publish --confirm-root YOUR_EXACT_VERIFIED_ROOT --receipt new-attempt.json
```

The operator tool records an exclusive, synced attempt receipt before submitting the unchanged CAR to the fixed Filebase RPC, with recursive pinning enabled. It queries the exact root pin afterward. No automatic retry, no secret output, no mint, no payment. A timeout or non-matching response leaves an uncertain attempt; do not generate another receipt to circumvent it. Reconcile in the provider console. The pin-list response format is tested with a fixture and must be confirmed against the real provider before commercial use.

## Independent read and retention

From a separate network, with no token:
```sh
node scripts/verify-public-collection.mjs --manifest collection.json \
  --gateway https://YOUR-APPROVED-PUBLIC-GATEWAY --concurrency 2
```

Use a credential-free HTTPS origin supporting the raw DAG-CBOR and UnixFS file paths. A reported provider pin is not yet a public proof. Even a complete byte-for-byte read is not a durability guarantee. Keep a second CAR copy, check backup/restore and retention/replication terms, quota and gateway compatibility. No change to Neon upload readiness, marketplace, DNS, fees, or wallet signing. This pilot is operator CLI only, not a public upload API.
