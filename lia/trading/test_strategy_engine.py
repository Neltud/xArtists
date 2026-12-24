"""Strategy engine + network profile tests (no network)."""

from __future__ import annotations

import os
import unittest

from lia.brain.strategies import STRATEGIES
from lia.trading.network import get_network_profile, resolve_network
from lia.trading.strategy_engine import MarketSnapshot, StrategyEngine, run_all_strategies


class NetworkTests(unittest.TestCase):
    def test_default_paper(self) -> None:
        os.environ.pop("LIA_NETWORK", None)
        self.assertEqual(resolve_network(), "paper")
        p = get_network_profile()
        self.assertEqual(p.id, "paper")
        self.assertFalse(p.allows_signed_tx)

    def test_devnet_profile(self) -> None:
        p = get_network_profile("devnet")
        self.assertEqual(p.chain_id, "D")
        self.assertIn("devnet", p.api_url)
        self.assertTrue(p.allows_signed_tx)

    def test_mainnet_caps(self) -> None:
        p = get_network_profile("mainnet")
        self.assertEqual(p.chain_id, "1")
        self.assertEqual(p.max_trade_usd, 15.0)
        self.assertEqual(p.max_trades_per_day, 3)


class StrategyEngineTests(unittest.TestCase):
    def test_catalog_covers_all_strategies(self) -> None:
        snap = MarketSnapshot(trend="UP", volatility=0.6, confidence=0.8, equity_usd=200)
        eng = StrategyEngine(network="paper")
        decisions = eng.evaluate_all(snap)
        self.assertEqual(len(decisions), len(STRATEGIES))
        selected = [d for d in decisions if d.selected]
        self.assertEqual(len(selected), 1)

    def test_trend_up_selects_directional(self) -> None:
        snap = MarketSnapshot(
            trend="UP",
            volatility=0.6,
            confidence=0.8,
            distance=0.4,
            equity_usd=500,
        )
        d = StrategyEngine().decide(snap)
        self.assertIn(
            d.strategy_id,
            ("STRAT_TREND_FOLLOW", "STRAT_MOMENTUM_BREAKOUT", "STRAT_COMPOUND_MAX"),
        )
        self.assertTrue(d.selected)

    def test_sentinel_on_locked(self) -> None:
        snap = MarketSnapshot(asset_state="Locked")
        d = StrategyEngine().decide(snap)
        self.assertEqual(d.strategy_id, "STRAT_SENTINEL")
        self.assertEqual(d.action, "HOLD")

    def test_sizing_capped_mainnet(self) -> None:
        snap = MarketSnapshot(equity_usd=10_000, trend="SIDEWAYS", confidence=0.5)
        eng = StrategyEngine(network="mainnet", trade_frac=0.5)
        self.assertEqual(eng.size_usd(snap), 15.0)

    def test_run_all_payload(self) -> None:
        out = run_all_strategies(
            MarketSnapshot(token="EGLD", trend="DOWN", volatility=0.7, equity_usd=100),
            network="paper",
        )
        self.assertEqual(out["network"]["id"], "paper")
        self.assertIn("primary", out)
        self.assertEqual(len(out["catalog"]), len(STRATEGIES))
        self.assertTrue(any(c["selected"] for c in out["catalog"]))

    def test_agent_action_shape_buy(self) -> None:
        snap = MarketSnapshot(
            token="USDC-c76f1f",
            trend="UP",
            volatility=0.6,
            confidence=0.9,
            distance=0.5,
            equity_usd=200,
        )
        d = StrategyEngine(network="devnet").decide(snap)
        plan = d.to_agent_action()
        self.assertIn(plan["type"].split("_")[0], ("BUY", "SELL", "HOLD", "HATOM", "COMPOUND", "MICRO"))
        self.assertEqual(plan["venue"] in ("mvx", "hatom"), True)


if __name__ == "__main__":
    unittest.main()
