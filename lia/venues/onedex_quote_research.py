"""OneDex MCP quote research, never builds or signs a transaction.

Provider route labels are not pool identities. This adapter cannot emit verified
QuoteEvidence until route contract addresses and gas bounds have been proven.
"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
import re
from typing import Any

from xorus.execution.onedex_client import call_tool

TOKEN_DECIMALS = {"MEX-455c57": 18, "WEGLD-bd4d79": 18, "USDC-c76f1f": 6}


def amount_atomic(amount: str, decimals: int) -> int:
    if not isinstance(amount, str) or not re.fullmatch(r"[0-9]{1,24}(\.[0-9]{1,18})?", amount):
        raise ValueError("invalid decimal amount")
    whole, _, frac = amount.partition(".")
    if len(frac) > decimals:
        raise ValueError("too many decimals")
    n = int(whole) * 10**decimals + int(frac.ljust(decimals, "0") or "0")
    if not 0 < n < 2**256:
        raise ValueError("amount out of range")
    return n


def _raw(obj: Any) -> int:
    value = obj.get("raw") if isinstance(obj, dict) else None
    if not isinstance(value, str) or not re.fullmatch(r"[0-9]{1,78}", value):
        raise ValueError("invalid raw quote amount")
    n = int(value)
    if not 0 < n < 2**256:
        raise ValueError("raw amount out of range")
    return n


def read_quote(token_in: str, token_out: str, amount: str, *, caller=call_tool) -> dict:
    if token_in not in TOKEN_DECIMALS or token_out not in TOKEN_DECIMALS or token_in == token_out:
        raise ValueError("unsupported pilot token")
    expected = amount_atomic(amount, TOKEN_DECIMALS[token_in])
    # No high-impact / high-slippage confirmation and no wallet address.
    result = caller("get_quote", {"network": "mainnet", "tokenIn": token_in,
                                  "tokenOut": token_out, "amountIn": amount,
                                  "slippageBps": 50})
    if not isinstance(result, dict) or result.get("error") or result.get("network") != "mainnet":
        raise ValueError("provider quote unavailable")
    quoted, minimum = _raw(result.get("quotedOut")), _raw(result.get("minOut"))
    route_tokens = (result.get("data") or {}).get("routeTokens")
    if (_raw(result.get("amountIn")) != expected or minimum > quoted
            or not isinstance(route_tokens, list) or not route_tokens
            or route_tokens[0] != token_in or route_tokens[-1] != token_out):
        raise ValueError("quote identity mismatch")
    # Keep provider timestamps separately; receipt time is not quote time.
    provider_time = result.get("quotedAt")
    if not isinstance(provider_time, str) or len(provider_time) > 40:
        raise ValueError("missing provider timestamp")
    parsed = datetime.fromisoformat(provider_time.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        raise ValueError("missing timestamp timezone")
    now = datetime.now(timezone.utc)
    if not 0 <= (now-parsed).total_seconds() <= 20:
        raise ValueError("stale or future provider timestamp")
    if result.get("cached") is not False or result.get("minOutIsEstimate") is not False:
        raise ValueError("cached or unprotected quote")
    return {"paper_only": True, "actionable": False, "status": "quote_observed",
            "source": "https://aggregator.onedex.app/ai/mcp", "token_in": token_in,
            "token_out": token_out, "input_atomic": str(expected),
            "quoted_output_atomic": str(quoted), "minimum_output_atomic": str(minimum),
            "provider_timestamp": provider_time, "collected_at": now.isoformat(),
            "gas_verified": False, "route_verified": False,
            "note": "OneDex aggregator may use xExchange. No independent pool proof or verified gas bound."}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--token-in", default="MEX-455c57")
    ap.add_argument("--token-out", default="WEGLD-bd4d79")
    ap.add_argument("--amount", default="8000000")
    args = ap.parse_args()
    try:
        result = read_quote(args.token_in, args.token_out, args.amount)
    except Exception as exc:
        result = {"paper_only": True, "actionable": False, "status": "quote_unavailable", "reason": type(exc).__name__}
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
