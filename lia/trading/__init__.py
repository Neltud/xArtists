"""LIA / xOrus trading layer — strategies + MultiversX network profiles.

Default remains paper. Devnet/testnet require explicit LIA_NETWORK=devnet|testnet.
Mainnet live still requires LIA_LIVE_TRADING=1 + PEM + beta allowlist caps.
"""

from lia.trading.network import (
    NetworkId,
    NetworkProfile,
    get_network_profile,
    resolve_network,
)
from lia.trading.strategy_engine import (
    MarketSnapshot,
    StrategyDecision,
    StrategyEngine,
    run_all_strategies,
)

__all__ = [
    "NetworkId",
    "NetworkProfile",
    "get_network_profile",
    "resolve_network",
    "MarketSnapshot",
    "StrategyDecision",
    "StrategyEngine",
    "run_all_strategies",
]
