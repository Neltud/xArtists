"""Shared types for venue adapters (Phase A).

Design rules:
- plan() is pure and side-effect free (no RPC, no wallet).
- live defaults False; a plugin may only claim live when its env flag is set.
- REJECT is an explicit outcome, never a silent pass-through to the executor.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal, Optional, Protocol, Sequence, runtime_checkable

VenueId = Literal["hatom", "soul", "onedex", "xexchange", "burnify"]
VenueCapability = Literal["quote", "swap", "supply", "borrow", "repay", "burn"]

# Health-factor gates shared across lending venues (Hatom Phase A).
HF_BLOCK = 1.5
HF_SUPPLY_MIN = 1.8
HF_BORROW_MIN = 2.0
MAX_COLLATERAL_PCT = 0.35


@dataclass(frozen=True)
class RiskCtx:
    """Portfolio / risk snapshot passed into plan()."""

    health_factor: float = 999.0
    usdc_balance: float = 0.0
    egld_balance: float = 0.0
    borrow_usd: float = 0.0
    collateral_usd: float = 0.0
    circuit_breaker_active: bool = False
    gs_regime: str = "NEUTRAL"  # RISK_ON | RISK_OFF | NEUTRAL
    min_egld_gas: float = 0.02


@dataclass(frozen=True)
class AgentAction:
    """Normalized intent from YieldAgent / OrchestratorRouter."""

    type: str  # HATOM_SUPPLY | HATOM_REPAY | HATOM_BORROW | ...
    amount_usd: float = 0.0
    token: str = "USDC"
    reason: str = ""
    strategy: str = ""


@dataclass(frozen=True)
class QuoteRequest:
    token_in: str
    token_out: str
    amount_in: float


@dataclass(frozen=True)
class Quote:
    venue: VenueId
    token_in: str
    token_out: str
    amount_in: float
    amount_out: float
    price: float
    slippage_bps: int = 0
    paper: bool = True


@dataclass(frozen=True)
class PlannedTx:
    """Unsigned plan for UniversalExecutor (or paper log)."""

    venue: VenueId
    action_type: str
    amount_usd: float
    token: str
    reason: str
    paper: bool = True
    meta: dict = field(default_factory=dict)

    def to_executor_action(self) -> dict:
        """Shape expected by OrchestratorRouter / UniversalExecutor."""
        return {
            "type": self.action_type,
            "venue": self.venue,
            "amount_usd": self.amount_usd,
            "token": self.token,
            "reason": self.reason,
            "paper": self.paper,
            **self.meta,
        }


@runtime_checkable
class VenuePlugin(Protocol):
    id: VenueId
    live: bool
    capabilities: Sequence[VenueCapability]

    def plan(self, action: AgentAction, ctx: RiskCtx) -> PlannedTx | Literal["REJECT"]:
        """Return an unsigned plan or REJECT. Never signs."""
        ...

    def quote(self, req: QuoteRequest) -> Optional[Quote]:
        """Optional read-only quote; Phase A Hatom returns None."""
        ...
