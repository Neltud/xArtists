"""MultiversX network profiles for LIA / xOrus.

Env:
  LIA_NETWORK = paper | devnet | testnet | mainnet  (default: paper)
  LIA_LIVE_TRADING = 1 required for any non-paper signed TX on mainnet
  LIA_CHAIN_API optional override of API URL

Wallet PEM is never read here — only by UniversalExecutor when live.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from typing import Literal

NetworkId = Literal["paper", "devnet", "testnet", "mainnet"]


@dataclass(frozen=True)
class NetworkProfile:
    id: NetworkId
    chain_id: str
    api_url: str
    explorer_tx: str
    allows_signed_tx: bool
    """If False, executor must force paper regardless of LIA_LIVE_TRADING."""
    max_trade_usd: float
    max_daily_usd: float
    max_trades_per_day: int
    label: str


_PROFILES: dict[str, NetworkProfile] = {
    "paper": NetworkProfile(
        id="paper",
        chain_id="T",  # unused
        api_url="",
        explorer_tx="",
        allows_signed_tx=False,
        max_trade_usd=1_000_000.0,
        max_daily_usd=1_000_000.0,
        max_trades_per_day=10_000,
        label="Paper simulation (no chain)",
    ),
    "devnet": NetworkProfile(
        id="devnet",
        chain_id="D",
        api_url="https://devnet-api.multiversx.com",
        explorer_tx="https://devnet-explorer.multiversx.com/transactions/",
        allows_signed_tx=True,
        max_trade_usd=50.0,
        max_daily_usd=200.0,
        max_trades_per_day=50,
        label="MultiversX Devnet",
    ),
    "testnet": NetworkProfile(
        id="testnet",
        chain_id="T",
        api_url="https://testnet-api.multiversx.com",
        explorer_tx="https://testnet-explorer.multiversx.com/transactions/",
        allows_signed_tx=True,
        max_trade_usd=25.0,
        max_daily_usd=100.0,
        max_trades_per_day=20,
        label="MultiversX Testnet",
    ),
    "mainnet": NetworkProfile(
        id="mainnet",
        chain_id="1",
        api_url="https://api.multiversx.com",
        explorer_tx="https://explorer.multiversx.com/transactions/",
        allows_signed_tx=True,
        # Align with lia.beta.allowlist mainnet micro path
        max_trade_usd=15.0,
        max_daily_usd=40.0,
        max_trades_per_day=3,
        label="MultiversX Mainnet (beta-capped)",
    ),
}


def resolve_network(raw: str | None = None) -> NetworkId:
    v = (raw or os.environ.get("LIA_NETWORK") or "paper").strip().lower()
    if v in ("dev", "d"):
        return "devnet"
    if v in ("test", "t"):
        return "testnet"
    if v in ("main", "mainnet", "1", "live"):
        return "mainnet"
    if v in ("paper", "sim", "shadow"):
        return "paper"
    if v in _PROFILES:
        return v  # type: ignore[return-value]
    return "paper"


def get_network_profile(network: str | None = None) -> NetworkProfile:
    nid = resolve_network(network)
    profile = _PROFILES[nid]
    api_override = (os.environ.get("LIA_CHAIN_API") or "").strip()
    if api_override and nid != "paper":
        return NetworkProfile(
            id=profile.id,
            chain_id=profile.chain_id,
            api_url=api_override,
            explorer_tx=profile.explorer_tx,
            allows_signed_tx=profile.allows_signed_tx,
            max_trade_usd=profile.max_trade_usd,
            max_daily_usd=profile.max_daily_usd,
            max_trades_per_day=profile.max_trades_per_day,
            label=profile.label,
        )
    return profile


def can_sign_on(network: str | None = None) -> bool:
    """Signed TX allowed only if profile permits AND (non-mainnet OR live flag)."""
    p = get_network_profile(network)
    if not p.allows_signed_tx:
        return False
    if p.id in ("devnet", "testnet"):
        # Explicit network switch is enough for test chains; still need PEM at executor.
        return True
    # mainnet
    return (os.environ.get("LIA_LIVE_TRADING") or "0").strip() == "1"
