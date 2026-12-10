"""Funding-aware BTCUSDT paper backtest. Stdlib only, no execution routes."""
import json
import math
import statistics as stats
from datetime import datetime, timezone
from xorus.provider_readiness import read_json

STEP=900000
PERIOD=28800000
MODES=("breakout","fade","mom")
BASE="https://fapi.binance.com/fapi/v1"

def prepare(raw, funding, end_ms):
    rows=sorted((r for r in raw if int(r[6])<=end_ms),key=lambda r:int(r[0]))
    bars=[]
    for r in rows:
        t=int(r[0])
        o,h,l,c=map(float,r[1:5])
        if (t%STEP or int(r[6])!=t+STEP-1 or
            not all(math.isfinite(x) and x>0 for x in (o,h,l,c)) or
            l>min(o,c) or h<max(o,c) or (bars and t-bars[-1][0]!=STEP)):
            raise ValueError("invalid_or_missing_bar")
        bars.append((t,o,h,l,c))
    if len(bars)<100:
        raise ValueError("insufficient_bars")
    expected={b[0] for b in bars if b[0]%PERIOD==0}
    fm={}
    for r in funding:
        t=int(r["fundingTime"])
        slot=((t+PERIOD//2)//PERIOD)*PERIOD
        rate,mark=float(r["fundingRate"]),float(r["markPrice"])
        if (r["symbol"]!="BTCUSDT" or abs(t-slot)>1000 or slot in fm or
            not math.isfinite(rate) or abs(rate)>1 or not math.isfinite(mark) or mark<=0):
            raise ValueError("invalid_funding")
        fm[slot]=(rate,mark)
    if set(fm)!=expected:
        raise ValueError("funding_gap")
    return bars,fm

def features(bars):
    out=[None]*49
    for i in range(49,len(bars)):
        r,p=bars[i],bars[i-48:i]
        closes=[b[4] for b in p]
        m,sd=stats.mean(closes),stats.pstdev(closes)
        vol=stats.mean(abs(b[4]/bars[i-49+j][4]-1) for j,b in enumerate(p))
        out.append({"breakout":1 if r[4]>max(b[2] for b in p) else -1 if r[4]<min(b[3] for b in p) else 0,
                    "fade":(-1 if r[4]>m else 1) if sd and abs((r[4]-m)/sd)>2.5 else 0,
                    "mom":(1 if r[4]>bars[i-4][4] else -1) if abs(r[4]/bars[i-4][4]-1)>max(.006,4*vol) else 0,
                    "vol":vol})
    return out

def simulate(bars,fm,signals,mode,start,end,cost=1):
    if mode not in MODES or not 50<=start<end<=len(bars) or cost not in (1,2):
        raise ValueError("invalid_simulation")
    equity=peak=121.
    fee,slip=.0005*cost,.0002*cost
    dd=fees=netfund=0.
    p=None
    trades=[]
    for i in range(start,end):
        t,o,h,l,c=bars[i]
        f=signals[i-1]
        if p and t in fm:
            rate,mark=fm[t]
            cash=-p["side"]*p["qty"]*mark*rate
            equity+=cash
            netfund+=cash
            p["funding"]+=cash
        if not p and i<end-1 and t not in fm and f[mode] and equity>0:
            s=f[mode]
            risk=min(.025,max(.006,4*f["vol"]))
            entry=o*(1+s*slip)
            qty=min(equity,equity*.005/(risk+2*(fee+slip)))/entry
            entry_fee=qty*entry*fee
            equity-=entry_fee
            fees+=entry_fee
            p=dict(side=s,entry=entry,qty=qty,risk=risk,index=i,time=t,funding=0.,entry_fee=entry_fee)
        if p:
            s,entry,qty,risk=p["side"],p["entry"],p["qty"],p["risk"]
            st,tp=entry*(1-s*risk),entry*(1+s*risk*2)
            stop=l<=st if s==1 else h>=st
            target=h>=tp if s==1 else l<=tp
            price,reason=None,None
            if stop:
                price,reason=(min(o,st) if s==1 else max(o,st)),"stop"
            elif target:
                price,reason=tp,"target"
            elif i-p["index"]>=23 or i==end-1:
                price,reason=c,"timeout_or_end"
            if price is not None:
                price*=1-s*slip
                exit_fee=qty*price*fee
                pnl=s*qty*(price-entry)-exit_fee
                equity+=pnl
                fees+=exit_fee
                trades.append({"entry_ms":p["time"],"exit_bar_ms":t,"side":s,"quantity_btc":qty,
                               "entry":entry,"exit":price,"reason":reason,"funding":p["funding"],
                               "fees":p["entry_fee"]+exit_fee,"net_pnl":pnl-p["entry_fee"]+p["funding"],
                               "equity":equity,"simulated":True})
                p=None
        marked=equity+(p["side"]*p["qty"]*(c-p["entry"]) if p else 0)
        peak=max(peak,marked)
        dd=max(dd,1-marked/peak)
    return {"capital_initial":121,"capital_final":equity,"return_pct":100*(equity/121-1),
            "trade_count":len(trades),"wins":sum(t["net_pnl"]>0 for t in trades),
            "funding_pnl":netfund,"fees":fees,"close_mark_drawdown_pct":100*dd,"journal":trades}

def research(raw,funding,end_ms):
    bars,fm=prepare(raw,funding,end_ms)
    signals=features(bars)
    split=int(len(bars)*.7)
    if split<=50: raise ValueError("insufficient_training")
    return {"source":"Binance Futures BTCUSDT","bar_count":len(bars),"funding_count":len(fm),
            "first_ms":bars[0][0],"last_ms":bars[-1][0],"split_ms":bars[split][0],
            "license_status":"unverified","commercial_admission":"ABSTAIN",
            "results":{m:{"train":simulate(bars,fm,signals,m,50,split),
                          "test":simulate(bars,fm,signals,m,split,len(bars)),
                          "stress":simulate(bars,fm,signals,m,split,len(bars),2)} for m in MODES},
            "decision":"ABSTAIN","executable":False,"live_trading":False,"funding_enabled":False}

def collect(end_ms,read=read_json):
    raw=[]
    for i in range(6):
        raw.extend(read(BASE+"/klines?symbol=BTCUSDT&interval=15m&limit=1000&endTime="+str(end_ms-i*1000*STEP)))
    closed=[r for r in raw if int(r[6])<=end_ms]
    if len(closed)!=6000: raise ValueError("unexpected_bar_count")
    first=min(int(r[0]) for r in closed)
    last=max(int(r[0]) for r in closed)
    fund=read(BASE+"/fundingRate?symbol=BTCUSDT&limit=1000&startTime="+str(first-1000)+"&endTime="+str(last+1000))
    return research(closed,fund,end_ms)

if __name__=="__main__":
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument("--end-ms",type=int,required=True,help="Inclusive UTC cutoff, aligned to final bar close")
    args=parser.parse_args()
    if (args.end_ms+1)%STEP or args.end_ms>=int(datetime.now(timezone.utc).timestamp()*1000):
        parser.error("cutoff must be a past 15-minute close")
    print(json.dumps(collect(args.end_ms),indent=2,allow_nan=False))
