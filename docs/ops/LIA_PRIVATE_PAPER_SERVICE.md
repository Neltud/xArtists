# LIA private paper service

Status: review only. No deployment, no wallet authorization and no real execution.

## Components

- Python operator runner: `lia.brain.personal_paper_runner`, local SQLite state and events.
- Explicit operator publication: `services/access-api/scripts/publish-lia-paper-projection.mjs`.
- PostgreSQL additive migration: `20261209_lia_paper_projection.sql`.
- Account-only GET: `/v1/lia/paper/me`. It reuses verified Neon identity, never an address supplied by the browser.
- Personal account page: refresh the last private projection with a fresh provider session. No token persistence.

## Controlled sandbox rollout

1. Confirm the disposable database/branch identity and credentials with the operator; review and apply the migration there only.
2. Run the existing Neon account tests, paper runner tests, publisher tests and private read tests; verify two distinct authenticated account UUIDs cannot read each other's data.
3. Initialize the private Python state per account. The operator explicitly maps the runner database to the existing verified account UUID; wallet linkage is not ownership evidence.
4. Save the runner status JSON to a restricted file outside the repository. Publish with the dedicated writer connection, target database name, explicit confirmation flag and monotonic revision.
5. The reader needs both LIA_PAPER_PROFILE_ENABLED=1 and LIA_PAPER_DATABASE_TARGET_CONFIRMED=1, as well as the existing verified Neon account service. Do not enable on an unverified environment.
6. Verify denial for anonymous, expired, disabled and wrong-account sessions and stale/malformed snapshots. Confirm the account UI shows only the allowlisted paper state.

The writer requires LIA_PAPER_PROJECTION_WRITE_CONFIRMED=1, LIA_PAPER_PROJECTION_DATABASE_URL and LIA_PAPER_EXPECTED_DATABASE. Keep secrets in the operator environment. A database name is only an additional safety check, not proof of branch identity.

Example publication command from the repo root, after explicit sandbox confirmation:

    node services/access-api/scripts/publish-lia-paper-projection.mjs --file /private/status.json --account ACCOUNT_UUID --revision 1

Use a distinct database/file per runner; never publish wallet keys, private account data, provider secrets or raw observations. The journal is limited to 20 projected events. This is not a tamper-proof ledger.

## Daily scheduling

The runner supports the existing tick command; a reviewed external scheduler can invoke it once per day UTC, then export and publish the status with the next monotonic revision. The scheduler, secure account mapping, durable host storage, monitoring, retry policy and operator controls must be configured and verified separately. No timer is installed by this PR. No public start/stop route exists. No real execution path or live flag changes.

## Exit criteria

Exact-head green CI, applied sandbox schema, authenticated isolation, publication and readback proof, restart persistence, and validated browser UX. Keep the route disabled until all are confirmed.
