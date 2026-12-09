"""Operator-local paper engine. Run one cycle per UTC day via an external scheduler.
No public API, wallet custody, live executor, or automatic scheduler installation.
"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
from decimal import Decimal
import json
from pathlib import Path
import sqlite3

from lia.brain.esdt_research_backtest import DAY, collect, source_url
from lia.brain.personal_paper_engine import PaperPolicy, new_state, control, step, ASSETS
from lia.venues.onedex_quote_research import amount_atomic


def store(path: Path, action: str, *, initial=None, series=None, today=None):
    """Serialize state mutations and append the event in the same transaction."""
    path = Path(path)
    if action != "init" and not path.is_file():
        raise ValueError("initialize an explicit private session first")
    path.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(path, timeout=10) as db:
        db.execute("BEGIN IMMEDIATE")
        db.execute("CREATE TABLE IF NOT EXISTS paper_state(id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)")
        db.execute("CREATE TABLE IF NOT EXISTS paper_events(id INTEGER PRIMARY KEY, at TEXT NOT NULL, payload TEXT NOT NULL)")
        row = db.execute("SELECT payload FROM paper_state WHERE id=1").fetchone()
        if action == "init":
            if row or initial is None:
                raise ValueError("session already exists or missing initial policy")
            state, event = initial, {"reason":"initialized"}
        else:
            if not row:
                raise ValueError("missing session")
            state = json.loads(row[0])
            if state.get("paper_only") is not True or state.get("schema") != 1:
                raise ValueError("invalid paper state")
            if action == "status":
                return {"state":state, "journal": [json.loads(r[0]) for r in db.execute(
                    "SELECT payload FROM paper_events ORDER BY id DESC LIMIT 20")]}
            if action == "tick":
                if today is None or series is None:
                    raise ValueError("missing research inputs")
                state, event = step(state, series, today-DAY, today=today)
                if event["reason"] in ("already_processed", "session_not_running"):
                    return {"state":state, "event":event}
                event["source_urls"] = {a: source_url(a) for a in ("MEX", *ASSETS)}
            else:
                state = control(state, action)
                event = {"reason":action}
        event = {**event, "paper_only":True, "actionable":False, "status":state["status"],
                 "recorded_at":datetime.now(timezone.utc).isoformat()}
        db.execute("INSERT INTO paper_state VALUES(1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload",
                   (json.dumps(state, allow_nan=False),))
        db.execute("INSERT INTO paper_events(at,payload) VALUES(?,?)",
                   (event["recorded_at"],json.dumps(event, allow_nan=False)))
        return {"state":state, "event":event}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", type=Path, required=True, help="private path outside public web directories")
    sub = parser.add_subparsers(dest="action", required=True)
    init = sub.add_parser("init")
    init.add_argument("--capital-mex", default="8000000")
    init.add_argument("--fee-bps", type=int, required=True)
    init.add_argument("--slip-bps", type=int, required=True)
    init.add_argument("--gas-usd", required=True)
    for action in ("start", "pause", "stop", "status", "tick"):
        sub.add_parser(action)
    args = parser.parse_args()
    if args.action == "init":
        result = store(args.db, "init", initial=new_state(amount_atomic(args.capital_mex, 18),
            PaperPolicy(args.fee_bps, args.slip_bps, args.gas_usd)))
    elif args.action == "tick":
        current = store(args.db, "status")["state"]
        if current["status"] != "running":
            result = {"state":current, "event":{"reason":"session_not_running"}}
        else:
            today = int(datetime.now(timezone.utc).timestamp()*1000)//DAY*DAY
            series = {}
            for asset in ("MEX", *ASSETS):
                try:
                    series[asset] = collect(asset, today)
                except (OSError, ValueError, TypeError, KeyError):
                    series[asset] = {}
            result = store(args.db, "tick", series=series, today=today)
    else:
        result = store(args.db, args.action)
    print(json.dumps(result, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
