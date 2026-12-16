# Solana Gems Radar — private research

Run from the repo root: `python -m lia.venues.solana_gems_radar`.

Reads three hourly trending pages and one new-pool page from GeckoTerminal. Each page contains up to 20 entries, not the entire Solana market. Exact mint and pool identifiers, separate circulating cap and FDV, liquidity, changes, volume and trader counts. Deduplicates by mint, keeps deepest supported SOL/USDC pool. Records source URL and collection timestamp. No data replacement on network errors.

Thresholds for review: USD 50k–2M valuation, USD 50k liquidity, one hour history. FDV-only records require review. Flags extended moves (300%+), falling hourly price, sparse sellers, repeated activity and missing data. Compare 5-minute volume rate to the previous 55 minutes rather than overlapping averages. Flags are heuristics, not fraud findings. No candidate is security-verified or actionable.

Before integrating into a public xArtists display or commercial xOrus report: verify source terms/licence, attribution, retention, freshness and independent evidence. Missing licence blocks publication. Verify mint/freeze authorities, Token-2022 extensions, holder distribution, liquidity ownership and executable exit quote using verified data. Public radar, alerts, scheduler and connection to LIA decisions are not implemented. Do not connect this module to a live executor.

## Provider risk enrichment

Run `python -m lia.venues.solana_gems_risk` for bounded private research, up to five reports per scan. Uses public RugCheck reports, not a direct RPC proof. Checks exact mint and target pool pair identity, mint/freeze authority consistency, selected Token-2022 extensions, reported LP lock percentage for that pool (not another pool), LP provider count and concentration among sampled token accounts grouped by owner. Reported pool owners are excluded from the concentration subtotal only as a heuristic. This is not the true distribution of beneficial owners; multiple wallets may share control, and pool vault ownership may not match the pool address. Provider transfer-cluster flags are not evidence of wrongdoing. No holder addresses are emitted in the derived risk summary.

Temporary research thresholds: 90% pool LP lock and 10% sampled nonmarket owner concentration. Neither is a sufficient security criterion. Some AMM types have different liquidity withdrawal semantics. Report receipt time is not proof of report freshness; detectedAt refers to token detection. Every candidate remains manual-review-only, regardless of provider score. Direct finalized RPC checks, liquidity ownership and executable exit verification remain necessary. No scheduler, public display, trade intents or paid API usage. Both providers' licences remain unverified; commercial redistribution blocked.
