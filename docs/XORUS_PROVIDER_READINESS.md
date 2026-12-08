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
