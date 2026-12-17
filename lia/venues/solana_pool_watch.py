"""Operator-local Solana liquidity monitoring, never a trading signal.

Run explicitly with a private SQLite path. No scheduler, wallet or public publication.
Provider collection timestamps are not proof of on-chain freshness.
"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import sqlite3
import time
from urllib.request import Request, urlopen

from lia.venues.solana_gems_radar import ROOT, ADDRESS, normalize, scan, number

MAX_WATCH = 20
MAX_AGE = 48 * 3600
MIN_INTERVAL = 300
MAX_HISTORY = 500


def fetch_pool(pool):
    if not isinstance(pool,str) or not ADDRESS.fullmatch(pool):
        raise ValueError("invalid pool")
    url = ROOT+"pools/"+pool
    with urlopen(Request(url,headers={"Accept":"application/json","User-Agent":"xArtists-private-research/1"}),timeout=12) as res:
        if res.geturl()!=url:
            raise ValueError("redirect refused")
        raw=res.read(2_000_001)
    if len(raw)>2_000_000:
        raise ValueError("oversized response")
    return json.loads(raw)


def point(row, now):
    obs=normalize(row,now)
    liq=obs["liquidity_usd"]
    if liq is None:
        raise ValueError("liquidity unknown")
    return {"pool":obs["pool"],"mint":obs["mint"],"quote_mint":obs["quote_mint"],
            "liquidity_usd":liq,"price_usd":number(row["attributes"].get("base_token_price_usd")),
            "volume_h1_usd":obs["volume_usd"]["h1"],"observed_at":int(now),
            "source":ROOT+"pools/"+obs["pool"]}


def compare(previous,current):
    if any(previous[k]!=current[k] for k in ("pool","mint","quote_mint")):
        raise ValueError("pool identity mismatch")
    elapsed=current["observed_at"]-previous["observed_at"]
    a,b=previous["liquidity_usd"],current["liquidity_usd"]
    if not MIN_INTERVAL<=elapsed<=MAX_AGE or a<=0:
        return []
    change=(b/a-1)*100
    kinds=[]
    if a>=50000 and b<1000:
        kinds.append("liquidity_collapse")
    elif change<=-50:
        kinds.append("liquidity_drop")
    elif change>=25 and a>=50000:
        kinds.append("liquidity_increase_review")
    if b<1000 and current["volume_h1_usd"]==0:
        kinds.append("inactive_low_liquidity")
    return [{"kind":kind,"pool":current["pool"],"mint":current["mint"],
             "previous_liquidity_usd":a,"current_liquidity_usd":b,"change_pct":change,
             "elapsed_seconds":elapsed,"previous_observed_at":previous["observed_at"],
             "observed_at":current["observed_at"],"paper_only":True,"actionable":False,
             "cause_verified":False,"source":current["source"]} for kind in kinds]


def connect(path):
    path=Path(path)
    path.parent.mkdir(parents=True,exist_ok=True)
    db=sqlite3.connect(path,timeout=10)
    db.execute("CREATE TABLE IF NOT EXISTS pool_watch(pool TEXT PRIMARY KEY,mint TEXT NOT NULL,quote TEXT NOT NULL)")
    db.execute("CREATE TABLE IF NOT EXISTS pool_points(pool TEXT NOT NULL,at INTEGER NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(pool,at))")
    db.execute("CREATE TABLE IF NOT EXISTS pool_alerts(pool TEXT NOT NULL,at INTEGER NOT NULL,kind TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(pool,at,kind))")
    db.commit()
    return db


def remember(db,p):
    with db:
        db.execute("BEGIN IMMEDIATE")
        row=db.execute("SELECT mint,quote FROM pool_watch WHERE pool=?",(p["pool"],)).fetchone()
        if row and row!=(p["mint"],p["quote_mint"]):
            raise ValueError("watch identity changed")
        if not row:
            if db.execute("SELECT COUNT(*) FROM pool_watch").fetchone()[0]>=MAX_WATCH:
                return {"status":"watch_full","alerts":[]}
            db.execute("INSERT INTO pool_watch VALUES(?,?,?)",(p["pool"],p["mint"],p["quote_mint"]))
        last=db.execute("SELECT payload FROM pool_points WHERE pool=? ORDER BY at DESC LIMIT 1",(p["pool"],)).fetchone()
        prior=json.loads(last[0]) if last else None
        if prior and p["observed_at"]-prior["observed_at"]<MIN_INTERVAL:
            return {"status":"duplicate_or_out_of_order","alerts":[]}
        alerts=compare(prior,p) if prior else []
        db.execute("INSERT INTO pool_points VALUES(?,?,?)",(p["pool"],p["observed_at"],json.dumps(p,allow_nan=False)))
        for a in alerts:
            db.execute("INSERT INTO pool_alerts VALUES(?,?,?,?)",(p["pool"],p["observed_at"],a["kind"],json.dumps(a,allow_nan=False)))
        for table in ("pool_points","pool_alerts"):
            db.execute(f"DELETE FROM {table} WHERE pool=? AND rowid NOT IN (SELECT rowid FROM {table} WHERE pool=? ORDER BY at DESC,rowid DESC LIMIT ?)",(p["pool"],p["pool"],MAX_HISTORY))
        return {"status":"recorded","alerts":alerts}


def run(path, *, scanner=scan, getter=fetch_pool, clock=time.time):
    discovery=scanner()
    db=connect(path)
    try:
        # Keep watching the exact original pool after it disappears from trending.
        watched={r[0] for r in db.execute("SELECT pool FROM pool_watch")}
        candidates=sorted((o for o in discovery["observations"] if o["status"] in ("observe","review") and o["pool"] not in watched),
                          key=lambda o:o.get("liquidity_usd") or 0,reverse=True)
        requested=sorted(watched)+[o["pool"] for o in candidates[:max(0,MAX_WATCH-len(watched))]]
        outcomes=[]
        for pool in requested:
            try:
                p=point(getter(pool)["data"],clock())
                if p["pool"]!=pool:
                    raise ValueError("unexpected pool")
                outcomes.append({"pool":pool,**remember(db,p)})
            except (OSError,ValueError,TypeError,KeyError,AttributeError,OverflowError) as exc:
                outcomes.append({"pool":pool,"status":"observation_unavailable","reason":type(exc).__name__,"alerts":[]})
        return {"schema":"solana_pool_watch/v1","paper_only":True,"actionable":False,
                "source_license_verified":False,"public_redistribution":False,
                "discovery_errors":discovery.get("errors",{}),"outcomes":outcomes}
    finally:
        db.close()


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db",required=True,type=Path,help="private database outside the repo")
    args=parser.parse_args()
    print(json.dumps(run(args.db),indent=2,allow_nan=False))
