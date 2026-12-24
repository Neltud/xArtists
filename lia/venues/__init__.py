"""Venue plugins — plan-only adapters for the LIA decision workflow.

Phase A: interface + Hatom (supply / repay). Plugins never sign or submit
transactions; UniversalExecutor remains the only execution boundary and stays
paper unless LIA_LIVE_TRADING=1 and venue.live is true.
"""

from lia.venues.types import (
    AgentAction,
    PlannedTx,
    Quote,
    QuoteRequest,
    RiskCtx,
    VenueCapability,
    VenueId,
    VenuePlugin,
)
from lia.venues.hatom import HatomPlugin, HATOM_LIVE_ENV

__all__ = [
    "AgentAction",
    "PlannedTx",
    "Quote",
    "QuoteRequest",
    "RiskCtx",
    "VenueCapability",
    "VenueId",
    "VenuePlugin",
    "HatomPlugin",
    "HATOM_LIVE_ENV",
]
