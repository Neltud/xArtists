"""Private promotion research. No social sentiment inference, trade signal or execution."""
from __future__ import annotations

from datetime import datetime, timezone
import json
import time
from urllib.request import Request, urlopen

from lia.venues.solana_gems_risk import address
from lia.venues.solana_gems_radar import number

ROOT = "https://api.dexscreener.com/"
FEEDS = {"boosts": ROOT+"token-boosts/latest/v1", "ads": ROOT+"ads/latest/v1"}
ORDER_ROOT = ROOT+"orders/v1/solana/"
MAX_MINTS = 5


def get_json(url):
    if url not in FEEDS.values() and not (url.startswith(ORDER_ROOT) and address(url[len(ORDER_ROOT):])):
        raise ValueError("unapproved endpoint")
    req = Request(url, headers={"Accept":"application/json","User-Agent":"xArtists-private-research/1"})
    with urlopen(req, timeout=12) as res:
        if res.geturl()!=url:
            raise ValueError("redirect refused")
        raw=res.read(2_000_001)
    if len(raw)>2_000_000:
        raise ValueError("oversized response")
    return json.loads(raw)


def feed_rows(payload, kind):
    if not isinstance(payload,list) or len(payload)>100:
        raise ValueError("invalid feed")
    result={}
    for row in payload:
        if not isinstance(row,dict):
            raise ValueError("invalid feed entry")
        if row.get("chainId")!="solana":
            continue
        mint=row.get("tokenAddress")
        if not address(mint):
            raise ValueError("invalid mint")
        if kind=="boosts":
            amount,total=number(row.get("amount")),number(row.get("totalAmount"))
            if amount is None or total is None:
                raise ValueError("invalid boost amount")
            item={"amount":amount,"total_amount":total}
        else:
            item={"type":row.get("type") if row.get("type") in ("tokenAd","trendingBarAd") else "unknown"}
        result.setdefault(mint,[]).append(item)
    return result


def paid_orders(raw):
    # Current API envelope observed 2026-12-17. Unknown schemas fail closed.
    if not isinstance(raw,dict) or not all(isinstance(raw.get(k),list) and len(raw[k])<=100 for k in ("orders","boosts")):
        raise ValueError("invalid orders envelope")
    statuses={}
    for order in raw["orders"]:
        if not isinstance(order,dict):
            raise ValueError("invalid order")
        status=order.get("status")
        status=status if status in ("approved","processing","cancelled","rejected","on-hold") else "unknown"
        statuses[status]=statuses.get(status,0)+1
    return {"order_entries":len(raw["orders"]),"boost_entries":len(raw["boosts"]),
            "order_status_counts":statuses}


def research(mints, *, getter=get_json, clock=time.time):
    if not isinstance(mints,list) or len(mints)>MAX_MINTS or not all(address(m) for m in mints):
        raise ValueError("invalid bounded mint selection")
    mints=list(dict.fromkeys(mints))
    feeds,errors,timestamps={},{},{}
    for kind,url in FEEDS.items():
        try:
            feeds[kind]=feed_rows(getter(url),kind)
            timestamps[kind]=datetime.fromtimestamp(clock(),timezone.utc).isoformat()
        except (OSError,ValueError,TypeError,KeyError,AttributeError,OverflowError) as exc:
            errors[kind]=type(exc).__name__
    rows=[]
    for mint in mints:
        entry={"mint":mint,"boost_feed_entries":feeds["boosts"].get(mint,[]) if "boosts" in feeds else None,
               "ad_feed_entries":feeds["ads"].get(mint,[]) if "ads" in feeds else None,
               "paid_orders":None,"organic_interest_verified":False,"actionable":False}
        try:
            entry["paid_orders"]=paid_orders(getter(ORDER_ROOT+mint))
            entry["orders_collected_at"]=datetime.fromtimestamp(clock(),timezone.utc).isoformat()
        except (OSError,ValueError,TypeError,KeyError,AttributeError,OverflowError) as exc:
            entry["orders_error"]=type(exc).__name__
        rows.append(entry)
    return {"schema":"solana_promotion_research/v1","paper_only":True,"actionable":False,
            "source_license_verified":False,"public_redistribution":False,
            "sources":FEEDS,"feed_collected_at":timestamps,"errors":errors,
            "observations":rows,"limitations":"Bounded promotion feeds only. Missing entries do not establish absence of advertising. No social sentiment, reach or independent demand measurement."}


if __name__=="__main__":
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mints",nargs="+")
    args=parser.parse_args()
    print(json.dumps(research(args.mints),indent=2,allow_nan=False))
