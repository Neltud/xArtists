"""Private Solana pool research; not a recommendation, trade signal or executor.

Public GeckoTerminal API. Redistribution rights pending review. No wallet access.
"""
from __future__ import annotations

import json
import math
import re
import time
from datetime import datetime, timezone
from urllib.request import Request, urlopen

ROOT = "https://api.geckoterminal.com/api/v2/networks/solana/"
SOURCES = tuple(ROOT + "trending_pools?duration=1h&page=" + str(i) for i in range(1, 4)) + (ROOT + "new_pools?page=1",)
ADDRESS = re.compile(r"[1-9A-HJ-NP-Za-km-z]{32,44}")
SOL = "So11111111111111111111111111111111111111112"
USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"


def number(value, *, signed=False):
    if isinstance(value, bool) or not isinstance(value, (str, int, float)):
        return None
    try:
        n = float(value)
    except (ValueError, OverflowError):
        return None
    return n if math.isfinite(n) and (signed or n >= 0) else None


def count(value):
    return value if type(value) is int and value >= 0 else None


def token_id(row, key):
    value = row.get("relationships", {}).get(key, {}).get("data", {}).get("id", "")
    if isinstance(value, str) and value.startswith("solana_") and ADDRESS.fullmatch(value[7:]):
        return value[7:]
    raise ValueError("invalid token identity")


def normalize(row, now):
    a = row["attributes"]
    pool = a["address"]
    if not isinstance(pool, str) or not ADDRESS.fullmatch(pool) or row.get("id") != "solana_" + pool:
        raise ValueError("invalid pool identity")
    mint, quote = token_id(row, "base_token"), token_id(row, "quote_token")
    if mint in (SOL, USDC) or mint == quote or quote not in (SOL, USDC):
        raise ValueError("unsupported quote asset")
    created = datetime.fromisoformat(a["pool_created_at"].replace("Z", "+00:00"))
    if created.tzinfo is None or created.timestamp() > now:
        raise ValueError("invalid timestamp")
    cap, fdv, liq = (number(a.get(k)) for k in ("market_cap_usd", "fdv_usd", "reserve_in_usd"))
    cap = cap if cap and cap > 0 else None
    valuation = cap if cap is not None else fdv
    chg = {k: number(a.get("price_change_percentage", {}).get(k), signed=True) for k in ("m5","h1","h6","h24")}
    vol = {k: number(a.get("volume_usd", {}).get(k)) for k in ("m5","h1","h24")}
    trades = a.get("transactions", {}).get("h1", {})
    tx = {k: count(trades.get(k)) for k in ("buys","sells","buyers","sellers","unique_traders")}
    age = (now - created.timestamp()) / 3600
    flags = []
    if valuation is None or not 50_000 <= valuation <= 2_000_000: flags.append("valuation_outside_range")
    if cap is None: flags.append("circulating_cap_unknown")
    if liq is None or liq < 50_000: flags.append("low_or_unknown_liquidity")
    if age < 1: flags.append("less_than_one_hour_history")
    if any(v is None for v in (*chg.values(), *vol.values(), *tx.values())): flags.append("missing_activity_data")
    if chg["h24"] is not None and chg["h24"] >= 300: flags.append("already_extended")
    if chg["h1"] is not None and chg["h1"] <= -10: flags.append("hourly_selloff")
    if chg["m5"] is not None and chg["m5"] < 0: flags.append("recent_pullback")
    if tx["unique_traders"] is not None and tx["unique_traders"] < 50: flags.append("few_traders")
    if tx["buyers"] and tx["sellers"] is not None and tx["sellers"]/tx["buyers"] < .1: flags.append("seller_concentration_review")
    if tx["buys"] is not None and tx["sells"] is not None and tx["unique_traders"] and (tx["buys"]+tx["sells"])/tx["unique_traders"] > 20: flags.append("repeated_activity_review")
    acceleration = None
    if age >= 1 and vol["m5"] is not None and vol["h1"] is not None and vol["h1"] > vol["m5"]:
        acceleration = 11 * vol["m5"] / (vol["h1"] - vol["m5"])
    # These are screening thresholds, not evidence of manipulation or predictive scores.
    status = "observe" if not flags else "review"
    if any(x in flags for x in ("valuation_outside_range","low_or_unknown_liquidity","less_than_one_hour_history","missing_activity_data","already_extended","hourly_selloff","seller_concentration_review")):
        status = "excluded_from_shortlist"
    return {"pool":pool,"mint":mint,"quote_mint":quote,"name":str(a.get("name",""))[:120],
            "market_cap_usd":cap,"fdv_usd":fdv,"liquidity_usd":liq,"age_hours":age,
            "changes_pct":chg,"volume_usd":vol,"transactions_h1":tx,
            "volume_rate_ratio_5m_vs_prior_55m":acceleration,"flags":flags,
            "status":status,"security_verified":False,"actionable":False,
            "pool_created_at":created.isoformat()}


def get_json(url):
    if url not in SOURCES:
        raise ValueError("unexpected source")
    with urlopen(Request(url, headers={"Accept":"application/json","User-Agent":"xArtists-private-research/1"}), timeout=12) as res:
        if res.geturl() != url:
            raise ValueError("unexpected redirect")
        raw = res.read(2_000_001)
    if len(raw) > 2_000_000:
        raise ValueError("response too large")
    return json.loads(raw)


def scan(*, getter=get_json, clock=time.time):
    observations, errors, pages = {}, {}, []
    for source in SOURCES:
        try:
            payload = getter(source)
            collected = clock()
            rows = payload.get("data")
            if not isinstance(rows, list) or len(rows) > 20:
                raise ValueError("unexpected data envelope")
            rejected = 0
            for row in rows:
                try:
                    obs = normalize(row, collected)
                    obs.update(source=source, collected_at=datetime.fromtimestamp(collected, timezone.utc).isoformat())
                    observations[obs["pool"]] = obs
                except (KeyError, TypeError, AttributeError, ValueError, OverflowError):
                    rejected += 1
            pages.append({"source":source,"entries":len(rows),"rejected":rejected})
        except (OSError, ValueError, TypeError, AttributeError) as exc:
            errors[source] = type(exc).__name__
    # One representative per exact mint; prefer deeper liquidity, not ticker.
    by_mint = {}
    for obs in observations.values():
        prev = by_mint.get(obs["mint"])
        if prev is None or (obs["liquidity_usd"] or 0) > (prev["liquidity_usd"] or 0):
            by_mint[obs["mint"]] = obs
    return {"schema":"solana_gems_research/v1","paper_only":True,"actionable":False,
            "complete":not errors and all(not p["rejected"] for p in pages),
            "pages":pages,"errors":errors,"unique_pools":len(observations),
            "unique_mints":len(by_mint),"source_license_verified":False,
            "public_redistribution":False,"observations":list(by_mint.values()),
            "limitations":"Provider snapshots; collection time is not quote time. No holder, mint/freeze authority, liquidity lock or exit quote verification. No prediction of future returns."}


if __name__ == "__main__":
    print(json.dumps(scan(), indent=2, allow_nan=False))
