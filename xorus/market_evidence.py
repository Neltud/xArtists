"""Read-only cross-venue evidence. Never a trading or payment authorization."""
import json
import math
from datetime import datetime, timezone
from xorus.provider_readiness import read_json

BINANCE_BOOK = "https://fapi.binance.com/fapi/v1/ticker/bookTicker?symbol=BTCUSDT"
BINANCE_OI = "https://fapi.binance.com/fapi/v1/openInterest?symbol=BTCUSDT"
BINANCE_FUND = "https://fapi.binance.com/fapi/v1/fundingRate?symbol=BTCUSDT&limit=1"
BYBIT_BOOK = "https://api.bybit.com/v5/market/orderbook?category=linear&symbol=BTCUSDT&limit=5"
BYBIT_FUND = "https://api.bybit.com/v5/market/funding/history?category=linear&symbol=BTCUSDT&limit=1"

def iso(ms):
    return datetime.fromtimestamp(ms/1000, timezone.utc).isoformat()

def positive(value):
    v = float(value)
    if not math.isfinite(v) or v <= 0:
        raise ValueError("invalid_positive")
    return v

def rate(value):
    v = float(value)
    if not math.isfinite(v) or abs(v) > 1:
        raise ValueError("invalid_rate")
    return v

def fresh(ts, now, max_age):
    ts = int(ts)
    if ts > now + 1000 or ts < now - max_age:
        raise ValueError("stale_or_future")
    return ts

def evidence(source, group, ts, now, value):
    return {"source_id":source, "independence_group":group, "published_at":iso(ts),
            "collected_at":iso(now), "license_status":"unverified", "admission":"ABSTAIN",
            "value":value}

def book(bid, ask, bqty, aqty):
    b,a,bq,aq = map(positive,(bid,ask,bqty,aqty))
    if a < b:
        raise ValueError("crossed_book")
    mid=(a+b)/2
    return {"bid":b,"ask":a,"mid":mid,"spread_bps":(a-b)/mid*10000,
            "top_level_imbalance":(bq-aq)/(bq+aq)}

def bybit_result(payload):
    if payload.get("retCode") != 0:
        raise ValueError("bybit_error")
    return payload["result"]

def collect(read=read_json, clock=None):
    clock = clock or (lambda: int(datetime.now(timezone.utc).timestamp()*1000))
    out, errors = {}, {}
    def probe(name, url, group, parser):
        try:
            raw=read(url)
            now=clock()
            ts, val=parser(raw,now)
            out[name]=evidence(url,group,ts,now,val)
        except Exception as exc:
            errors[name]=type(exc).__name__
    def bbook(raw, now):
        if raw["symbol"]!="BTCUSDT": raise ValueError("symbol")
        return fresh(raw["time"],now,15000),book(raw["bidPrice"],raw["askPrice"],raw["bidQty"],raw["askQty"])
    def ybook(raw,now):
        r=bybit_result(raw)
        if r["s"]!="BTCUSDT": raise ValueError("symbol")
        b,a=r["b"][0],r["a"][0]
        return fresh(r["ts"],now,15000),book(b[0],a[0],b[1],a[1])
    def oi(raw,now):
        if raw["symbol"]!="BTCUSDT": raise ValueError("symbol")
        return fresh(raw["time"],now,15000),{"open_interest_btc":positive(raw["openInterest"])}
    def funding(r,now,timekey,ratekey):
        if r["symbol"]!="BTCUSDT": raise ValueError("symbol")
        return fresh(r[timekey],now,86400000),{"settled_funding_rate":rate(r[ratekey])}
    probe("binance_book",BINANCE_BOOK,"binance",bbook)
    probe("bybit_book",BYBIT_BOOK,"bybit",ybook)
    probe("binance_oi",BINANCE_OI,"binance",oi)
    probe("binance_funding",BINANCE_FUND,"binance",lambda r,n:funding(r[-1],n,"fundingTime","fundingRate"))
    probe("bybit_funding",BYBIT_FUND,"bybit",lambda r,n:funding(bybit_result(r)["list"][0],n,"fundingRateTimestamp","fundingRate"))
    cross=None
    if "binance_book" in out and "bybit_book" in out:
        x,y=out["binance_book"],out["bybit_book"]
        lag=abs((datetime.fromisoformat(x["published_at"])-datetime.fromisoformat(y["published_at"])).total_seconds())
        if lag<=5:
            a,b=x["value"]["mid"],y["value"]["mid"]
            cross={"mid_difference_bps":(b-a)/a*10000,"source_time_difference_seconds":lag}
    return {"observations":out,"errors":errors,"cross_venue":cross,
            "independence_groups":sorted({x["independence_group"] for x in out.values()}),
            "decision":"ABSTAIN","executable":False,"live_trading":False,"funding_enabled":False}

if __name__=="__main__":
    print(json.dumps(collect(),indent=2,allow_nan=False))
