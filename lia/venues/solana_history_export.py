"""Read-only local export of recorded pool observations. No public redistribution."""
import argparse
import json
import sqlite3
import time
from pathlib import Path
from lia.venues.solana_gems_radar import ADDRESS, ROOT, number

def export_history(path, pool, now=None):
    if not isinstance(pool,str) or not ADDRESS.fullmatch(pool):
        raise ValueError("invalid pool")
    now=int(time.time()) if now is None else int(now)
    uri=Path(path).resolve().as_uri()+"?mode=ro"
    with sqlite3.connect(uri,uri=True) as db:
        identity=db.execute("SELECT mint,quote FROM pool_watch WHERE pool=?",(pool,)).fetchone()
        if not identity:
            raise ValueError("unknown pool")
        rows=db.execute("SELECT at,payload FROM pool_points WHERE pool=? AND at BETWEEN ? AND ? ORDER BY at DESC LIMIT 288",(pool,now-86400,now)).fetchall()
    points=[]
    for at,payload in reversed(rows):
        p=json.loads(payload)
        if (p.get("pool"),p.get("mint"),p.get("quote_mint"))!=(pool,*identity) or p.get("observed_at")!=at or p.get("source")!=ROOT+"pools/"+pool:
            raise ValueError("inconsistent observation")
        liquidity=number(p.get("liquidity_usd"))
        if liquidity is None:
            raise ValueError("invalid liquidity")
        points.append({"observed_at":at,"liquidity_usd":liquidity,"price_usd":number(p.get("price_usd"))})
    return {"schema":"solana_pool_history/v1","pool":pool,"mint":identity[0],"quote_mint":identity[1],"source":ROOT+"pools/"+pool,"exported_at":now,"points":points,"paper_only":True,"actionable":False,"public_redistribution":False,"source_license_verified":False}

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db",required=True)
    parser.add_argument("--pool",required=True)
    args=parser.parse_args()
    print(json.dumps(export_history(args.db,args.pool),allow_nan=False))
