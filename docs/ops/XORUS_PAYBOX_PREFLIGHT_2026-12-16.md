# xOrus / PayBox operator preflight — 16 December 2026

Status: NO_GO, research only. This branch is based on current main, independently of draft PR #725. It does not merge or replace that PR.

Run from repository root:

```bash
node --test scripts/ops/xorus-paybox-preflight.test.mjs
node scripts/ops/xorus-paybox-preflight.mjs
# Optional: one locally obtained xorus_analysis/v2 JSON report file
```

The diagnostic distinguishes the static historical board from the optional current analysis contract. It never authenticates the report, proves wallet ownership, enables a trade or calls a financial API. Unknown data rights and independent signal coverage remain blocking. No personal addresses, secrets, or market payloads are persisted.

Operator checks before any separately authorized transaction:
- Reconcile draft PR #725 against current main and fix responsive UX failures; verify actual deployment identity and API health.
- Prove fresh independent signal coverage, validated data rights, independent out-of-sample net performance, and documented risk limits. The latest separate simulation was negative; do not infer profitability.
- Confirm the official PayBox.sh client and owner-controlled wallet in the provider UI, network, scopes and revocation. Never paste secrets. PayBox.sh differs from Verifone Paybox System. See docs/XORUS_PAYBOX_WALLET_LINK.md and https://docs.paybox.sh/.
- MoonPay checkout and Solana/MultiversX settlement are separate integrations, not proof of trading permissions. No cross-chain funding by inference.
- Require explicit operator review for any future real operation. Keep existing execution and commerce gates unchanged.

Observed on 16 Dec: PR #725 had 18 successful workflows and one failed UX workflow on its old head; Render dual role and TypeScript gates passed. The UX log showed 211 passed and 10 failed tests in public navigation and homepage assertions. Live endpoint access was not verified during this check. The committed board is dated 11 November and shows 9 of 120 defined signals, below the 12-signal threshold.
