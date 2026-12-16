# xOrus provider readiness v0.3 (paper only)

Run from repo root: `python -m xorus.provider_readiness`. Tests: `python -m unittest discover -s tests -p test_xorus_provider_readiness.py -v`.

- PayBox.sh: public OAuth metadata validation only; owner consent/PKCE, wallet control proof and server-side session storage remain required. Do not confuse with Verifone Paybox System. https://docs.paybox.sh/connect/oauth
- Grok: optional server-side XAI_API_KEY and XAI_MODEL, verifies model listing only; no inference or trading. https://docs.x.ai/developers/
- MoonPay: existing Access API checkout retained; environment format readiness only, no checkout or purchase. See docs/MOONPAY.md.
- Solana: public finalized slot and node health; no signing or funding. https://solana.com/docs/rpc/http
- Binance: latest closed 5-minute bars, continuity/freshness checks and experimental descriptive regime. Not a trade signal, no validated edge. Data license unverified: excluded from commercial reports.
- Fomo: no integration without explicit provider authorization; see https://production.fomo.family/terms.

All outputs remain ABSTAIN, executable=false, live_trading=false, funding_enabled=false. Do not expose keys in frontend or commit them. No wallet address is presumed to belong to the owner. This is a standalone CLI, not a deployed dashboard, and does not change canonical production entry or existing payment routes.

## Cross-venue and research council

- `python -m xorus.market_evidence`: Binance and Bybit public books, open interest, settled funding; timestamps validated, cross-venue comparison only within five seconds. License unknown means no commercial admission.
- `python -m xorus.research_council`: local veto plus optional Grok and OpenAI methodology reviews. Disabled by default. To opt in on a private server, set XORUS_EXTERNAL_REVIEW=1 and provider-specific API key/model variables. Calls may cost money; no wallet data or raw market data is sent. No trading tools. Models may fail and cannot remove vetoes. No external inference has been verified.
- Dedicated CI uses mock inputs, no network keys. No continuous scheduler or frontend has been deployed.

## Funding-aware reproducible backtest (V0.5)

```bash
python -m xorus.funding_backtest --end-ms 1796750999999
```

Six thousand closed 15m candles, strict 8-hour funding completeness, timestamp tolerance 1 second, no new positions on settlement bars, funding based on historical mark price. Stop-first on ambiguous OHLC bars; next-bar execution; 0.05% commission and 0.02% slippage per leg; exposure capped at account equity, assumed risk budget 0.5%. Independent 70/30 chronological runs, reset capital $121; stress doubles costs. Drawdown measured at bar closes only. No order placement or live wallet dependency. Funding sequence approximation near a bar boundary, not a tick-level replay. Research parameters not validated. Licenses unverified, no commercial admission.

Connector-side experiment, 2026-10-07 through 2026-12-08: 6000 bars, 188 funding settlements, maximum observed offset 7ms. Test results: breakout -0.5675%, fade -4.8453%, momentum -5.8825%; all training results negative. The experiment ran separately in JavaScript, the Python implementation has not yet been validated against the raw data. No claim of production profitability. Historical data not committed.

## Private research provenance (V0.6)

```bash
install -d -m 700 "$HOME/.local/state/xorus"
umask 077
python -m xorus.research_store --db "$HOME/.local/state/xorus/research.sqlite" --collect
python -m xorus.research_store --db "$HOME/.local/state/xorus/research.sqlite"
```

Single-shot collector; use a private persistent volume, not Git or the public web root. The SQLite database retains only whitelisted source metadata, first collection timestamp, provenance group and unverified rights status. Repeated publication timestamps deduplicate; writes are atomic and ordinary update/delete statements are blocked. This is not a tamper-proof archive against privileged DB access. No raw prices or unlicensed signal values stored. Does not replace deploy/neon/xorus-hub/shared/paper-ledger.mjs or its wallet-independent risk policy. No scheduler is installed and no persistent volume has been provisioned. Continuous operation needs a verified data-use policy, storage retention limits and owner-approved infrastructure.

CI note: on V0.5 SHA 7c7e22a46de1a183c2e4774a5341c1a71360ace3 eight workflows passed; Render shared-image role integration failed at the stamped frontend build-info endpoint (HTTP 404). API health and financial lock checks had passed. Root cause not yet proven; no production deployment authorized.

## Local quantitative terminal (V0.7)

Generate the research report privately (ensure appropriate data-use rights):

```bash
umask 077
python -m xorus.funding_backtest --end-ms 1796750999999 > "$HOME/.local/state/xorus/backtest.json"
```

Open the existing xOrus page, choose Simulation and import this JSON into the BTC quantitative report panel. It is parsed locally in memory, not sent to any API or localStorage. The 5 MB bound, paper-only flags, expected time window, result fields and journal P&L reconciliation are checked. The display is an unverified imported report, not a signed attestation or financial recommendation. No automatic transfer to the manual paper ledger. The public analysis view is unchanged.

Render fix candidate: the build script now chains Vite and the city GLB exporter, so passing --base via npm run build appends it to the last command. Docker calls Vite with its explicit /xArtists/ base before exporting GLBs, then verifies release base and asset manifest. Existing stamped and unstamped integration checks remain intact. CI must confirm the fix; no deployment performed.
