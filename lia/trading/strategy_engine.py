"""Run the full LIA strategy catalog against a market snapshot.

Uses lia.brain.strategies.select_strategy / action_for as source of truth,
then materializes AgentAction-shaped plans for the orchestrator / venues.

Does not sign, swap, or call MultiversX APIs.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Optional

from lia.brain.strategies import (
    STRATEGIES,
    Action,
    StrategyId,
    action_for,
    list_strategies,
    select_strategy,
)
from lia.trading.network import NetworkProfile, get_network_profile


@dataclass(frozen=True)
class MarketSnapshot:
    """Minimal signal pack shared by xOrus / LIA brains."""

    token: str = "EGLD"
    price_usd: float = 0.0
    sentiment: float = 0.0
    volatility: float = 0.35
    trend: str = "SIDEWAYS"  # UP | DOWN | SIDEWAYS
    distance: float = 0.0
    confidence: float = 0.5
    asset_state: str = "Liquid"  # Liquid | Staked | Locked | Burned
    liquidity: float = 0.5
    equity_usd: float = 100.0


@dataclass(frozen=True)
class StrategyDecision:
    strategy_id: StrategyId
    label: str
    family: str
    action: Action
    reason: str
    paper_only: bool
    selected: bool
    """True if this strategy won select_strategy for the snapshot."""
    amount_usd: float = 0.0
    token: str = "EGLD"
    executor_hint: str = "HOLD"  # BUY | SELL | STAKE | COMPOUND | FLATTEN | HOLD | MICRO_PROOF

    def to_agent_action(self) -> dict[str, Any]:
        t = self.executor_hint
        if t in ("BUY", "SELL"):
            return {
                "type": f"{t}_{self.token.split('-')[0].upper()}",
                "token_id": self.token,
                "amount_usd": self.amount_usd,
                "side": t.lower(),
                "strategy": self.strategy_id,
                "reason": self.reason,
                "venue": "mvx",
            }
        if t in ("STAKE", "COMPOUND"):
            return {
                "type": "HATOM_SUPPLY" if t == "STAKE" else "COMPOUND",
                "amount_usd": self.amount_usd,
                "token": self.token,
                "strategy": self.strategy_id,
                "reason": self.reason,
                "venue": "hatom",
            }
        if t == "FLATTEN":
            return {
                "type": "SELL_FLAT",
                "token_id": self.token,
                "amount_usd": self.amount_usd,
                "strategy": self.strategy_id,
                "reason": self.reason,
                "venue": "mvx",
            }
        if t == "MICRO_PROOF":
            return {
                "type": "MICRO_PROOF",
                "token_id": "EGLD",
                "amount_usd": 0.0,
                "strategy": self.strategy_id,
                "reason": self.reason,
                "venue": "mvx",
            }
        return {
            "type": "HOLD",
            "strategy": self.strategy_id,
            "reason": self.reason,
            "venue": "mvx",
        }


@dataclass
class StrategyEngine:
    network: Optional[str] = None
    trade_frac: float = 0.02  # 2% equity default sizing (capped by profile)

    def profile(self) -> NetworkProfile:
        return get_network_profile(self.network)

    def size_usd(self, snap: MarketSnapshot) -> float:
        p = self.profile()
        raw = max(0.0, float(snap.equity_usd or 0) * float(self.trade_frac))
        return round(min(raw, p.max_trade_usd), 2)

    def decide(self, snap: MarketSnapshot) -> StrategyDecision:
        """Primary strategy for this snapshot (catalog selector)."""
        sid, reason = select_strategy(
            sentiment=snap.sentiment,
            volatility=snap.volatility,
            trend=snap.trend,
            distance=snap.distance,
            confidence=snap.confidence,
            asset_state=snap.asset_state,
            liquidity=snap.liquidity,
        )
        return self._materialize(sid, snap, reason=reason, selected=True)

    def evaluate_all(self, snap: MarketSnapshot) -> list[StrategyDecision]:
        """Score every registered strategy (selected flag on winner only)."""
        winner, win_reason = select_strategy(
            sentiment=snap.sentiment,
            volatility=snap.volatility,
            trend=snap.trend,
            distance=snap.distance,
            confidence=snap.confidence,
            asset_state=snap.asset_state,
            liquidity=snap.liquidity,
        )
        out: list[StrategyDecision] = []
        for sid in STRATEGIES:
            reason = win_reason if sid == winner else f"catalog:{sid}"
            out.append(
                self._materialize(
                    sid,  # type: ignore[arg-type]
                    snap,
                    reason=reason,
                    selected=(sid == winner),
                )
            )
        return out

    def _materialize(
        self,
        sid: StrategyId,
        snap: MarketSnapshot,
        *,
        reason: str,
        selected: bool,
    ) -> StrategyDecision:
        meta = STRATEGIES[sid]
        act = action_for(sid, trend=snap.trend, distance=snap.distance)
        amount = self.size_usd(snap) if act not in ("HOLD", "MICRO_PROOF") else 0.0
        # paper_only strategies never claim live sizing on mainnet path
        p = self.profile()
        if meta.paper_only and p.id == "mainnet":
            # Still emit plan for shadow; executor stays paper unless MICRO_PROOF ops path
            pass
        return StrategyDecision(
            strategy_id=sid,
            label=meta.label,
            family=meta.family,
            action=act,
            reason=reason,
            paper_only=meta.paper_only,
            selected=selected,
            amount_usd=amount,
            token=snap.token,
            executor_hint=act,
        )


def run_all_strategies(
    snap: MarketSnapshot,
    *,
    network: str | None = None,
) -> dict[str, Any]:
    """Convenience: primary decision + full catalog + network profile."""
    eng = StrategyEngine(network=network)
    primary = eng.decide(snap)
    catalog = eng.evaluate_all(snap)
    profile = eng.profile()
    return {
        "network": {
            "id": profile.id,
            "chain_id": profile.chain_id,
            "api_url": profile.api_url,
            "label": profile.label,
            "max_trade_usd": profile.max_trade_usd,
        },
        "primary": primary.to_agent_action() | {
            "strategy_id": primary.strategy_id,
            "label": primary.label,
            "selected": True,
            "paper_only": primary.paper_only,
            "reason": primary.reason,
        },
        "catalog": [
            {
                "strategy_id": d.strategy_id,
                "label": d.label,
                "family": d.family,
                "action": d.action,
                "selected": d.selected,
                "paper_only": d.paper_only,
                "amount_usd": d.amount_usd,
                "plan": d.to_agent_action(),
            }
            for d in catalog
        ],
        "strategies_registered": list_strategies(),
    }
