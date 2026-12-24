# LIA / xOrus — stratégies & réseaux MultiversX

## Stratégies (catalog `lia/brain/strategies.py`)

| ID | Famille | Action typique | Mainnet |
|----|---------|----------------|---------|
| STRAT_TREND_FOLLOW | trend | BUY/SELL | paper_only |
| STRAT_MEAN_REVERSION | mean | BUY/SELL | paper_only |
| STRAT_SENTIMENT_DIV | mean | BUY/SELL | paper_only |
| STRAT_DELTA_NEUTRAL | hedge | FLATTEN | paper_only |
| STRAT_COMPOUND_MAX | yield | COMPOUND | paper_only |
| STRAT_YIELD_OPTIMIZER | yield | STAKE → Hatom | paper_only |
| STRAT_VOLATILITY_EXT | yield | STAKE | paper_only |
| STRAT_ARB_MARKET | meta | HOLD/arb | paper_only |
| STRAT_CORRELATION_ARB | meta | BUY/SELL | paper_only |
| STRAT_SENTINEL | hedge | HOLD | paper_only |
| STRAT_MOMENTUM_BREAKOUT | trend | BUY/SELL | paper_only |
| STRAT_LIQUIDITY_SNIPER | meta | BUY | paper_only |
| STRAT_MICRO_PROOF | meta | dust EGLD | **ops only** |

Runner: `lia/trading/strategy_engine.py` → `run_all_strategies(snapshot)`.

```bash
PYTHONPATH=. python -c "from lia.trading import run_all_strategies, MarketSnapshot; import json; print(json.dumps(run_all_strategies(MarketSnapshot(trend='UP', volatility=0.6, confidence=0.8)), indent=2))"
PYTHONPATH=. python -m unittest lia.trading.test_strategy_engine -v
```

## Réseaux (`LIA_NETWORK`)

| Valeur | chainId | Signé | Caps trade |
|--------|---------|-------|------------|
| `paper` (défaut) | — | non | illimité sim |
| `devnet` | D | oui si PEM | $50 / $200 / j |
| `testnet` | T | oui si PEM | $25 / $100 / j |
| `mainnet` | 1 | **seulement** `LIA_LIVE_TRADING=1` + PEM | $15 / $40 / 3 trades (beta) |

Allowlist mainnet beta: **EGLD**, **USDC-c76f1f**, **TRO-94c925** (`lia/beta/allowlist.py`).

## Wallet LIA

- PEM: `LIA_WALLET_PEM_PATH` (jamais commit)
- Live mainnet: double gate `LIA_LIVE_TRADING=1` + `resolve_mode`
- Micro-proof: `python -m lia.beta.micro_proof` (paper) / `--live` (dust)

## Slot casino (produit séparé)

- SC déployé @ **0.50 EGLD** spin — **module isolé** (`xArtists-Slot` / flags `SLOT_CASINO_LIVE`)
- **Ne pas** brancher le router LIA sur le slot
- Fail-closed: `SLOT_CASINO_LIVE=false` jusqu’à smoke + codehash

## Marketplace 3D in-game

- Achat / vente NFT dans Culture City = parcours spatial + listing
- Paiement réel = flags checkout séparés (pas via StrategyEngine)
- Quotes EGLD/MEX read-only OK; pas de mix avec stratégies live

## Roadmap exec

1. Paper catalog (ce module) ✅
2. Devnet: encode swap test token + PEM wallet LIA
3. Phase B venues: OneDex / xExchange quotes
4. Mainnet: micro-proof only → puis allowlist trades sous caps
5. Slot / marketplace: PRs produit isolées
