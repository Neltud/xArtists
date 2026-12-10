"""Read-only round-trip research. Never authorizes execution or supplies live intents.

Normalized evidence is supplied by independently verified adapters, not inferred
from an aggregator's brand, indicative USD price, or collection timestamp.
"""
from __future__ import annotations

from dataclasses import dataclass
import re
import time

TOKEN = re.compile(r"[A-Z0-9]{3,10}-[a-f0-9]{6}")
POOL = re.compile(r"erd1[ac-hj-np-z02-9]{58}")
VENUES = {"xexchange", "onedex", "ashswap", "jexchange", "xoxno"}
MAX_AGE = 20  # conservative paper research policy, seconds


@dataclass(frozen=True)
class QuoteEvidence:
    venue: str
    token_in: str
    token_out: str
    input_atomic: int
    min_output_atomic: int
    quoted_at: int
    pools: tuple[str, ...]
    gas_in_start_token_atomic: int
    protected_minimum: bool
    route_verified: bool
    gas_verified: bool
    network: str = "mainnet"


def _valid(q: QuoteEvidence, now: int) -> bool:
    return (
        q.network == "mainnet" and q.venue in VENUES
        and TOKEN.fullmatch(q.token_in) is not None
        and TOKEN.fullmatch(q.token_out) is not None
        and q.token_in != q.token_out
        and type(q.input_atomic) is int and 0 < q.input_atomic < 2**256
        and type(q.min_output_atomic) is int and 0 < q.min_output_atomic < 2**256
        and type(q.gas_in_start_token_atomic) is int
        and 0 <= q.gas_in_start_token_atomic < 2**256
        and type(q.quoted_at) is int and 0 <= now-q.quoted_at <= MAX_AGE
        and q.protected_minimum is True and q.route_verified is True and q.gas_verified is True
        and isinstance(q.pools, tuple) and 0 < len(q.pools) <= 16
        and all(isinstance(p, str) and POOL.fullmatch(p) for p in q.pools)
        and len(set(q.pools)) == len(q.pools)
    )


def compare_round_trip(first: QuoteEvidence, second: QuoteEvidence,
                       *, now: int | None = None, margin_bps: int = 40) -> dict:
    now = int(time.time()) if now is None else now
    def reject(reason: str) -> dict:
        return {"paper_only": True, "actionable": False, "status": "insufficient_evidence", "reason": reason}
    if type(now) is not int or type(margin_bps) is not int or not 0 <= margin_bps <= 10000:
        return reject("invalid_policy")
    if not _valid(first, now) or not _valid(second, now):
        return reject("invalid_stale_or_unverified_quote")
    if first.venue == second.venue or set(first.pools) & set(second.pools):
        return reject("routes_not_independent")
    if first.token_in != second.token_out or first.token_out != second.token_in:
        return reject("not_a_closed_token_cycle")
    if second.input_atomic != first.min_output_atomic:
        return reject("return_quote_must_use_protected_first_output")
    if second.quoted_at < first.quoted_at or second.quoted_at-first.quoted_at > 10:
        return reject("quote_time_mismatch")
    # Both gas bounds must be denominated in the initial token by the adapter.
    # Min outputs already include provider swap fees; do not subtract them twice.
    cost = first.gas_in_start_token_atomic + second.gas_in_start_token_atomic
    net = second.min_output_atomic - first.input_atomic - cost
    margin = (first.input_atomic * margin_bps + 9999)//10000
    return {"paper_only": True, "actionable": False,
            "status": "positive_paper_edge" if net > margin else "no_positive_edge",
            "token": first.token_in, "input_atomic": str(first.input_atomic),
            "minimum_return_atomic": str(second.min_output_atomic),
            "gas_bound_atomic": str(cost), "net_atomic": str(net),
            "required_margin_atomic": str(margin), "quoted_at": [first.quoted_at, second.quoted_at],
            "venues": [first.venue, second.venue],
            "note": "Non-atomic hypothetical comparison. No transaction simulation or execution authorization."}
