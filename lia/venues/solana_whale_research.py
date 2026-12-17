"""Aggregate concentration changes, not wallet surveillance or verified transfers."""
from __future__ import annotations
from datetime import datetime
import math
from lia.venues.solana_gems_risk import address

FIELDS=("sampled_supply_pct","largest_sampled_owner_pct","top10_sampled_owner_pct")


def summarize(raw):
    if raw.get("commitment")!="finalized" or raw.get("paper_only") is not True or raw.get("actionable") is not False or not address(raw.get("mint")):
        raise ValueError("invalid research evidence")
    m,h=raw["mint_evidence"],raw["holder_evidence"]
    if not isinstance(h,dict) or h.get("includes_pool_vaults") is not True:
        raise ValueError("holder sample missing")
    if type(h.get("slot")) is not int or h["slot"]<=0:
        raise ValueError("invalid slot")
    if type(h.get("sampled_accounts")) is not int or not 1<=h["sampled_accounts"]<=20:
        raise ValueError("invalid sample size")
    if type(h.get("sampled_owners")) is not int or not 1<=h["sampled_owners"]<=h["sampled_accounts"]:
        raise ValueError("invalid owner count")
    values={k:h[k] for k in FIELDS}
    if any(type(v) not in (int,float) or not math.isfinite(v) or not 0<=v<=100 for v in values.values()):
        raise ValueError("invalid percentages")
    if not values[FIELDS[1]]<=values[FIELDS[2]]<=values[FIELDS[0]]:
        raise ValueError("inconsistent concentration")
    stamp=datetime.fromisoformat(raw["collected_at"].replace("Z","+00:00"))
    if stamp.tzinfo is None:
        raise ValueError("missing timezone")
    supply=m["supply"]
    if not isinstance(supply,str) or not supply.isascii() or not supply.isdigit() or not 0<int(supply)<2**64:
        raise ValueError("invalid supply")
    return {"mint":raw["mint"],"slot":h["slot"],"supply":supply,"program":m["program"],
            "decimals":m["decimals"],"collected_at":stamp.isoformat(),
            "sampled_accounts":h["sampled_accounts"],"sampled_owners":h["sampled_owners"],**values}


def compare(previous,current):
    a,b=summarize(previous),summarize(current)
    if a["mint"]!=b["mint"] or a["program"]!=b["program"] or a["decimals"]!=b["decimals"]:
        raise ValueError("incompatible mint evidence")
    elapsed=(datetime.fromisoformat(b["collected_at"])-datetime.fromisoformat(a["collected_at"])).total_seconds()
    if not 300<=elapsed<=172800 or b["slot"]<=a["slot"]:
        raise ValueError("incompatible observation window")
    base={"schema":"solana_concentration_comparison/v1","mint":a["mint"],
          "source":"https://api.mainnet-beta.solana.com","slots":[a["slot"],b["slot"]],
          "collected_at":[a["collected_at"],b["collected_at"]],
          "paper_only":True,"actionable":False,"security_verified":False,
          "transfer_verified":False,"includes_pool_vaults":True}
    if a["supply"]!=b["supply"] or a["sampled_accounts"]!=b["sampled_accounts"]:
        return {**base,"status":"incomparable_sample","changes_pp":None}
    delta={k:round(b[k]-a[k],6) for k in FIELDS}
    return {**base,"status":"concentration_review" if any(abs(v)>=5 for v in delta.values()) else "observed_change",
            "changes_pp":delta,"previous":a,"current":b,
            "note":"Different sampled accounts, liquidity vaults and ownership structures can explain changes. No whale purchase or sale inferred."}
