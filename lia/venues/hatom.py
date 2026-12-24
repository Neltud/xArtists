"""Hatom venue plugin — supply / repay planning (Phase A).

Fail-closed:
- HATOM_AGENT_LIVE default false → all plans paper=True
- HF < 1.5 → REJECT supply/borrow (RiskAgent still owns DELEVERAGE)
- HF < 1.8 → REJECT new supply
- borrow capability present but always REJECT in Phase A (Phase E)
- No RPC, no wallet, no calldata encoding here
"""

from __future__ import annotations

import os
from typing import Literal, Optional, Sequence

from lia.venues.types import (
    HF_BLOCK,
    HF_BORROW_MIN,
    HF_SUPPLY_MIN,
    AgentAction,
    PlannedTx,
    Quote,
    QuoteRequest,
    RiskCtx,
    VenueCapability,
    VenueId,
)

HATOM_LIVE_ENV = "HATOM_AGENT_LIVE"
MIN_SUPPLY_USD = 5.0
MIN_REPAY_USD = 1.0
DEFAULT_SUPPLY_PCT = 0.5


def _env_live() -> bool:
    return (os.environ.get(HATOM_LIVE_ENV) or "0").strip() == "1"


class HatomPlugin:
    id: VenueId = "hatom"
    capabilities: Sequence[VenueCapability] = ("supply", "repay", "borrow")

    def __init__(
        self,
        *,
        live: bool | None = None,
        min_supply_usd: float = MIN_SUPPLY_USD,
        supply_pct: float = DEFAULT_SUPPLY_PCT,
    ) -> None:
        # Explicit live= only for tests; production reads env.
        self._live_override = live
        self.min_supply_usd = float(min_supply_usd)
        self.supply_pct = float(supply_pct)

    @property
    def live(self) -> bool:
        if self._live_override is not None:
            return bool(self._live_override)
        return _env_live()

    def quote(self, req: QuoteRequest) -> Optional[Quote]:
        return None

    def plan(self, action: AgentAction, ctx: RiskCtx) -> PlannedTx | Literal["REJECT"]:
        if ctx.circuit_breaker_active:
            return "REJECT"
        if float(ctx.egld_balance or 0) < float(ctx.min_egld_gas or 0.02):
            return "REJECT"

        t = str(action.type or "").upper().strip()
        if t in ("HATOM_SUPPLY", "SUPPLY", "YIELD", "PARK_STABLE"):
            return self._plan_supply(action, ctx)
        if t in ("HATOM_REPAY", "REPAY"):
            return self._plan_repay(action, ctx)
        if t in ("HATOM_BORROW", "BORROW"):
            # Phase A: capability reserved, never plan borrow.
            return "REJECT"
        return "REJECT"

    def _plan_supply(self, action: AgentAction, ctx: RiskCtx) -> PlannedTx | Literal["REJECT"]:
        hf = float(ctx.health_factor or 999)
        if hf < HF_BLOCK:
            return "REJECT"
        if hf < HF_SUPPLY_MIN:
            return "REJECT"

        usdc = float(ctx.usdc_balance or 0)
        requested = float(action.amount_usd or 0)
        if requested <= 0:
            requested = round(max(0.0, min(usdc * self.supply_pct, usdc - 1.0)), 2)
        amount = round(min(requested, usdc), 2)
        if amount < self.min_supply_usd or amount < 2.0:
            return "REJECT"

        regime = str(ctx.gs_regime or "NEUTRAL").upper()
        reason = action.reason or (
            f"USDC idle ${usdc:.2f} -> Hatom supply ${amount:.2f} (HF={hf:.2f}, {regime})"
        )
        return PlannedTx(
            venue="hatom",
            action_type="HATOM_SUPPLY",
            amount_usd=amount,
            token=(action.token or "USDC").upper(),
            reason=reason,
            paper=not self.live,
            meta={
                "strategy": action.strategy or "YieldAgent",
                "health_factor": hf,
                "gs_regime": regime,
                "executor_type": "stake",
            },
        )

    def _plan_repay(self, action: AgentAction, ctx: RiskCtx) -> PlannedTx | Literal["REJECT"]:
        borrow = float(ctx.borrow_usd or 0)
        usdc = float(ctx.usdc_balance or 0)
        if borrow <= 0 or usdc < MIN_REPAY_USD:
            return "REJECT"

        requested = float(action.amount_usd or 0)
        if requested <= 0:
            requested = min(borrow, usdc)
        amount = round(min(requested, borrow, usdc), 2)
        if amount < MIN_REPAY_USD:
            return "REJECT"

        hf = float(ctx.health_factor or 999)
        reason = action.reason or f"Repay ${amount:.2f} on Hatom (borrow=${borrow:.2f}, HF={hf:.2f})"
        return PlannedTx(
            venue="hatom",
            action_type="HATOM_REPAY",
            amount_usd=amount,
            token=(action.token or "USDC").upper(),
            reason=reason,
            paper=not self.live,
            meta={
                "strategy": action.strategy or "RiskAgent",
                "health_factor": hf,
                "executor_type": "unstake",
            },
        )


def plan_hatom_from_yield(
    *,
    usdc_balance: float,
    health_factor: float = 999.0,
    gs_regime: str = "NEUTRAL",
    egld_balance: float = 1.0,
    amount_usd: float = 0.0,
    plugin: HatomPlugin | None = None,
) -> PlannedTx | Literal["REJECT"]:
    """Helper for YieldBrain / tests — same gates as HatomPlugin.plan."""
    p = plugin or HatomPlugin()
    return p.plan(
        AgentAction(type="HATOM_SUPPLY", amount_usd=amount_usd, strategy="YieldAgent"),
        RiskCtx(
            health_factor=health_factor,
            usdc_balance=usdc_balance,
            egld_balance=egld_balance,
            gs_regime=gs_regime,
        ),
    )
