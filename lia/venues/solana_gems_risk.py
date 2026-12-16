"""Private research only. Provider-reported evidence, not independent on-chain proof."""
from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from urllib.request import Request, urlopen

from lia.venues.solana_gems_radar import ADDRESS, number, scan

ROOT = "https://api.rugcheck.xyz/v1/tokens/"
TOKEN_2022 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"
TOKEN_LEGACY = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
REVIEW_EXTENSIONS = ("transferFeeConfig", "defaultAccountState", "permanentDelegate",
                     "transferHook", "pausableConfig", "confidentialTransferMint",
                     "confidentialTransferFeeConfig", "mintCloseAuthority")
MAX_REPORTS = 5


def address(v):
    return isinstance(v, str) and ADDRESS.fullmatch(v) is not None


def get_report(mint):
    if not address(mint):
        raise ValueError("invalid mint")
    url = ROOT + mint + "/report"
    with urlopen(Request(url, headers={"Accept":"application/json","User-Agent":"xArtists-private-research/1"}), timeout=12) as res:
        if res.geturl() != url:
            raise ValueError("redirect refused")
        raw = res.read(2_000_001)
    if len(raw) > 2_000_000:
        raise ValueError("oversized response")
    return json.loads(raw)


def assess(obs, report, now):
    mint, pool, quote = (obs[k] for k in ("mint","pool","quote_mint"))
    if not all(address(x) for x in (mint,pool,quote)) or report.get("mint") != mint:
        raise ValueError("mint mismatch")
    flags = []
    token = report.get("token")
    if not isinstance(token, dict) or token.get("isInitialized") is not True:
        raise ValueError("invalid token")
    supply = token.get("supply")
    if type(supply) is not int or not 0 < supply < 2**64:
        raise ValueError("invalid supply")
    for key in ("mintAuthority","freezeAuthority"):
        if key not in token or key not in report or token[key] != report[key]:
            flags.append(key+"_unknown")
        elif token[key] is not None:
            flags.append(key+"_present")
    program = report.get("tokenProgram")
    if program not in (TOKEN_2022,TOKEN_LEGACY):
        flags.append("unknown_token_program")
    extensions = report.get("token_extensions")
    if program == TOKEN_2022:
        if not isinstance(extensions, dict):
            flags.append("extensions_unknown")
        else:
            for key in REVIEW_EXTENSIONS:
                if key not in extensions:
                    flags.append("extension_unknown_"+key)
                elif extensions[key] is not None:
                    flags.append("extension_review_"+key)
            if extensions.get("nonTransferable") is not False:
                flags.append("nontransferable_or_unknown")
    markets = report.get("markets")
    if not isinstance(markets,list) or len(markets)>500:
        raise ValueError("invalid markets")
    matched = [m for m in markets if isinstance(m,dict) and m.get("pubkey")==pool]
    lp = matched[0].get("lp") if len(matched)==1 else None
    locked = None
    if isinstance(lp,dict) and {lp.get("baseMint"),lp.get("quoteMint")} == {mint,quote}:
        locked = number(lp.get("lpLockedPct"))
        if locked is not None and locked > 100:
            locked = None
    if locked is None:
        flags.append("target_pool_lock_unknown")
    elif locked < 90:
        flags.append("target_pool_lock_below_research_threshold")
    providers = report.get("totalLPProviders")
    if type(providers) is not int or providers < 2:
        flags.append("few_or_unknown_lp_providers")
    holders = report.get("topHolders")
    if not isinstance(holders,list) or not 1<=len(holders)<=100:
        raise ValueError("invalid top accounts")
    market_owners = {m["pubkey"] for m in markets if isinstance(m,dict) and address(m.get("pubkey"))}
    seen, owners, sampled, excluded = set(), {}, 0, 0
    for h in holders:
        account, owner, amount = h.get("address"), h.get("owner"), h.get("amount")
        if not address(account) or not address(owner) or account in seen or type(amount) is not int or not 0<=amount<=supply:
            raise ValueError("invalid holder account")
        seen.add(account)
        sampled += amount
        if owner in market_owners:
            excluded += amount
        else:
            owners[owner] = owners.get(owner,0)+amount
    if sampled > supply:
        raise ValueError("inconsistent supply")
    largest = sorted(owners.values(), reverse=True)
    pct = lambda amount: round(100*amount/supply,6)
    if largest and pct(largest[0])>=10:
        flags.append("sampled_nonmarket_owner_concentration")
    graph = report.get("graphInsidersDetected")
    if type(graph) is not int or graph<0:
        graph=None
        flags.append("insider_graph_unknown")
    elif graph>0:
        flags.append("provider_transfer_clusters_review")
    if report.get("rugged") is not False:
        flags.append("rugged_or_unknown")
    risks = report.get("risks")
    if not isinstance(risks,list):
        flags.append("provider_risks_unknown")
    elif any(not isinstance(r,dict) or r.get("level") not in ("info","warn") for r in risks):
        flags.append("provider_high_or_unknown_risk")
    # detectedAt refers to token detection, not a guaranteed report freshness time.
    flags.extend(("report_freshness_unverified","independent_rpc_unverified","exit_quote_unverified"))
    return {"mint":mint,"pool":pool,"source":ROOT+mint+"/report",
            "collected_at":datetime.fromtimestamp(now,timezone.utc).isoformat(),
            "provider_detected_at":report.get("detectedAt"),
            "token_program":program,"mint_authority_present":token.get("mintAuthority") is not None if "mintAuthority" in token else None,
            "freeze_authority_present":token.get("freezeAuthority") is not None if "freezeAuthority" in token else None,
            "provider_score_normalised":number(report.get("score_normalised")),
            "target_pool_lp_locked_pct":locked,"reported_lp_providers":providers if type(providers) is int else None,
            "sampled_token_accounts":len(seen),"sampled_supply_pct":pct(sampled),
            "reported_market_owner_supply_pct":pct(excluded),
            "largest_sampled_nonmarket_owner_pct":pct(largest[0]) if largest else None,
            "top10_sampled_nonmarket_owner_pct":pct(sum(largest[:10])),
            "provider_graph_insiders":graph,"flags":flags,
            "security_verified":False,"actionable":False,"status":"manual_review_required"}


def enrich(result, *, getter=get_report, clock=time.time):
    # Bounded collection, never automatically trade or promote a candidate.
    candidates=[o for o in result["observations"] if o["status"] in ("observe","review")]
    candidates.sort(key=lambda o:(o.get("liquidity_usd") or 0),reverse=True)
    checks=[]
    for o in candidates[:MAX_REPORTS]:
        try:
            checks.append(assess(o,getter(o["mint"]),clock()))
        except (OSError,ValueError,TypeError,KeyError,AttributeError,OverflowError) as exc:
            checks.append({"mint":o["mint"],"pool":o["pool"],"status":"risk_report_unavailable",
                           "reason":type(exc).__name__,"security_verified":False,"actionable":False})
    return {"schema":"solana_gems_risk/v1","paper_only":True,"actionable":False,
            "source_license_verified":False,"public_redistribution":False,
            "market_scan":result,"risk_checks":checks,"unchecked_candidates":max(0,len(candidates)-MAX_REPORTS)}


if __name__ == "__main__":
    print(json.dumps(enrich(scan()),indent=2,allow_nan=False))
