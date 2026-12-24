"""Phase A — Hatom venue plugin unit tests (no network)."""

from __future__ import annotations

import os
import unittest

from lia.venues.hatom import HatomPlugin, plan_hatom_from_yield
from lia.venues.types import AgentAction, PlannedTx, RiskCtx


class HatomPluginTests(unittest.TestCase):
    def setUp(self) -> None:
        self.plugin = HatomPlugin(live=False)

    def test_default_not_live(self) -> None:
        os.environ.pop("HATOM_AGENT_LIVE", None)
        p = HatomPlugin()
        self.assertFalse(p.live)

    def test_supply_ok_when_hf_healthy(self) -> None:
        plan = self.plugin.plan(
            AgentAction(type="HATOM_SUPPLY", amount_usd=20),
            RiskCtx(health_factor=2.1, usdc_balance=100, egld_balance=0.5),
        )
        self.assertIsInstance(plan, PlannedTx)
        assert isinstance(plan, PlannedTx)
        self.assertEqual(plan.action_type, "HATOM_SUPPLY")
        self.assertEqual(plan.amount_usd, 20.0)
        self.assertTrue(plan.paper)
        self.assertEqual(plan.venue, "hatom")

    def test_supply_rejects_hf_below_1_8(self) -> None:
        plan = self.plugin.plan(
            AgentAction(type="HATOM_SUPPLY", amount_usd=20),
            RiskCtx(health_factor=1.7, usdc_balance=100, egld_balance=0.5),
        )
        self.assertEqual(plan, "REJECT")

    def test_supply_rejects_hf_critical(self) -> None:
        plan = self.plugin.plan(
            AgentAction(type="HATOM_SUPPLY", amount_usd=20),
            RiskCtx(health_factor=1.4, usdc_balance=100, egld_balance=0.5),
        )
        self.assertEqual(plan, "REJECT")

    def test_supply_rejects_circuit_breaker(self) -> None:
        plan = self.plugin.plan(
            AgentAction(type="HATOM_SUPPLY", amount_usd=20),
            RiskCtx(
                health_factor=3.0,
                usdc_balance=100,
                egld_balance=0.5,
                circuit_breaker_active=True,
            ),
        )
        self.assertEqual(plan, "REJECT")

    def test_supply_rejects_low_gas(self) -> None:
        plan = self.plugin.plan(
            AgentAction(type="HATOM_SUPPLY", amount_usd=20),
            RiskCtx(health_factor=3.0, usdc_balance=100, egld_balance=0.01),
        )
        self.assertEqual(plan, "REJECT")

    def test_supply_rejects_dust(self) -> None:
        plan = self.plugin.plan(
            AgentAction(type="HATOM_SUPPLY", amount_usd=3),
            RiskCtx(health_factor=3.0, usdc_balance=3, egld_balance=0.5),
        )
        self.assertEqual(plan, "REJECT")

    def test_supply_caps_to_balance(self) -> None:
        plan = self.plugin.plan(
            AgentAction(type="HATOM_SUPPLY", amount_usd=500),
            RiskCtx(health_factor=3.0, usdc_balance=40, egld_balance=0.5),
        )
        self.assertIsInstance(plan, PlannedTx)
        assert isinstance(plan, PlannedTx)
        self.assertEqual(plan.amount_usd, 40.0)

    def test_idle_pct_when_amount_zero(self) -> None:
        plan = plan_hatom_from_yield(usdc_balance=100, health_factor=2.5, amount_usd=0)
        self.assertIsInstance(plan, PlannedTx)
        assert isinstance(plan, PlannedTx)
        # 50% of 100, leave $1 → 49
        self.assertEqual(plan.amount_usd, 49.0)

    def test_repay_ok(self) -> None:
        plan = self.plugin.plan(
            AgentAction(type="HATOM_REPAY", amount_usd=15),
            RiskCtx(
                health_factor=1.6,
                usdc_balance=50,
                borrow_usd=30,
                egld_balance=0.5,
            ),
        )
        self.assertIsInstance(plan, PlannedTx)
        assert isinstance(plan, PlannedTx)
        self.assertEqual(plan.action_type, "HATOM_REPAY")
        self.assertEqual(plan.amount_usd, 15.0)
        self.assertTrue(plan.paper)

    def test_repay_rejects_no_borrow(self) -> None:
        plan = self.plugin.plan(
            AgentAction(type="HATOM_REPAY", amount_usd=10),
            RiskCtx(usdc_balance=50, borrow_usd=0, egld_balance=0.5),
        )
        self.assertEqual(plan, "REJECT")

    def test_borrow_always_rejected_phase_a(self) -> None:
        plan = self.plugin.plan(
            AgentAction(type="HATOM_BORROW", amount_usd=10),
            RiskCtx(health_factor=3.0, collateral_usd=100, egld_balance=0.5),
        )
        self.assertEqual(plan, "REJECT")

    def test_executor_action_shape(self) -> None:
        plan = self.plugin.plan(
            AgentAction(type="HATOM_SUPPLY", amount_usd=25, strategy="YieldAgent"),
            RiskCtx(health_factor=2.2, usdc_balance=80, egld_balance=1.0),
        )
        assert isinstance(plan, PlannedTx)
        payload = plan.to_executor_action()
        self.assertEqual(payload["type"], "HATOM_SUPPLY")
        self.assertEqual(payload["venue"], "hatom")
        self.assertTrue(payload["paper"])
        self.assertEqual(payload["executor_type"], "stake")

    def test_live_flag_marks_not_paper(self) -> None:
        live = HatomPlugin(live=True)
        plan = live.plan(
            AgentAction(type="HATOM_SUPPLY", amount_usd=20),
            RiskCtx(health_factor=2.5, usdc_balance=100, egld_balance=0.5),
        )
        assert isinstance(plan, PlannedTx)
        self.assertFalse(plan.paper)
        # Still no chain call — only the paper bit flips for downstream gates.


if __name__ == "__main__":
    unittest.main()
