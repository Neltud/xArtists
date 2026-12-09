"""Powered by AshSwap Aggregator. Observations only, never execution evidence."""
from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal
import json
import re
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from lia.venues.onedex_quote_research import TOKEN_DECIMALS, amount_atomic

API = "https://aggregator.ashswap.io/aggregate"
POOL = re.compile(r"erd1[ac-hj-np-z02-9]{58}")


def _get(url):
    with urlopen(Request(url, headers={"Accept": "application/json"}), timeout=12) as response:
        if response.geturl() != url:
            raise ValueError("unexpected redirect")
        return json.loads(response.read(1_000_001))


def _atomic(value):
    if not isinstance(value, str) or not re.fullmatch(r"[0-9]{1,78}", value):
        raise ValueError("invalid atomic amount")
    n = int(value)
    if not 0 < n < 2**256:
        raise ValueError("invalid amount")
    return n


def read_quote(token_in, token_out, amount, *, getter=_get):
    if token_in not in TOKEN_DECIMALS or token_out not in TOKEN_DECIMALS or token_in == token_out:
        raise ValueError("unsupported pilot token")
    n = amount_atomic(amount, TOKEN_DECIMALS[token_in])
    url = API + "?" + urlencode({"from": token_in, "to": token_out, "amount": str(n)})
    data = getter(url)
    if not isinstance(data, dict) or data.get("tokenIn") != token_in or data.get("tokenOut") != token_out:
        raise ValueError("token identity mismatch")
    if _atomic(data.get("swapAmountWithDecimal")) != n:
        raise ValueError("input mismatch")
    output = _atomic(data.get("returnAmountWithDecimal"))
    routes = data.get("routes")
    if not isinstance(routes, list) or not 1 <= len(routes) <= 16:
        raise ValueError("missing routes")
    pools = set()
    for route in routes:
        if route.get("tokenIn") != token_in or route.get("tokenOut") != token_out:
            raise ValueError("route mismatch")
        hops = route.get("hops")
        if not isinstance(hops, list) or not 1 <= len(hops) <= 16:
            raise ValueError("missing hops")
        current = token_in
        for hop in hops:
            pool = hop.get("poolId")
            if not isinstance(pool, str) or not POOL.fullmatch(pool) or hop.get("tokenIn") != current:
                raise ValueError("invalid pool or continuity")
            pools.add(pool)
            current = hop.get("tokenOut")
        if current != token_out:
            raise ValueError("incomplete route")
    warning = data.get("warning")
    return {"venue": "ashswap", "paper_only": True, "actionable": False,
            "status": "quote_observed" if warning == "None" else "provider_warning",
            "source": url, "token_in": token_in, "token_out": token_out,
            "input_atomic": str(n), "quoted_output_atomic": str(output),
            "reported_pools": sorted(pools), "route_verified": False, "gas_verified": False,
            "provider_timestamp": None, "protected_minimum": False,
            "collected_at": datetime.now(timezone.utc).isoformat(),
            "provider_warning": "none" if warning == "None" else "warning_or_unknown"}


def reference_check(quote, reference_in_usd, reference_out_usd, *, max_deviation_bps=300):
    """Diagnostic only: references are not executable prices or proof of freshness."""
    a, b = Decimal(str(reference_in_usd)), Decimal(str(reference_out_usd))
    if not a.is_finite() or not b.is_finite() or a <= 0 or b <= 0:
        raise ValueError("missing reference")
    n = Decimal(quote["input_atomic"]) / 10**TOKEN_DECIMALS[quote["token_in"]]
    out = Decimal(quote["quoted_output_atomic"]) / 10**TOKEN_DECIMALS[quote["token_out"]]
    deviation = abs(out*b/(n*a)-1)*10000
    return {"deviation_bps": str(deviation.quantize(Decimal("0.01"))),
            "status": "reference_conflict" if deviation > max_deviation_bps else "reference_close",
            "actionable": False}
