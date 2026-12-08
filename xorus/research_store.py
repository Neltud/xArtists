"""Private research provenance log; not a wallet or the existing paper ledger.

Unknown rights: retain only source metadata, never prices, raw payload or signals.
SQLite is intended for a private persistent directory, not the public web root.
"""
import argparse
import hashlib
import json
import sqlite3
from pathlib import Path
from datetime import datetime, timezone
from xorus import market_evidence

SOURCES={
    "binance_book":(market_evidence.BINANCE_BOOK,"binance"),
    "binance_oi":(market_evidence.BINANCE_OI,"binance"),
    "binance_funding":(market_evidence.BINANCE_FUND,"binance"),
    "bybit_book":(market_evidence.BYBIT_BOOK,"bybit"),
    "bybit_funding":(market_evidence.BYBIT_FUND,"bybit"),
}
SCHEMA="""
CREATE TABLE IF NOT EXISTS observation (
  fingerprint TEXT PRIMARY KEY,
  name TEXT NOT NULL, source_id TEXT NOT NULL,
  independence_group TEXT NOT NULL, published_at TEXT NOT NULL,
  collected_at TEXT NOT NULL, license_status TEXT NOT NULL CHECK(license_status='unverified'),
  admission TEXT NOT NULL CHECK(admission='ABSTAIN')
);
CREATE TRIGGER IF NOT EXISTS observation_no_update BEFORE UPDATE ON observation
BEGIN SELECT RAISE(ABORT,'append_only'); END;
CREATE TRIGGER IF NOT EXISTS observation_no_delete BEFORE DELETE ON observation
BEGIN SELECT RAISE(ABORT,'append_only'); END;
"""

def stamp(value):
    dt=datetime.fromisoformat(value)
    if dt.tzinfo is None:
        raise ValueError("timezone_required")
    return dt.astimezone(timezone.utc)

def metadata(name,row):
    source,group=SOURCES[name]
    if (row["source_id"],row["independence_group"])!=(source,group):
        raise ValueError("source_mismatch")
    pub,col=stamp(row["published_at"]),stamp(row["collected_at"])
    if pub>col:
        raise ValueError("future_publication")
    # Canonical provider identity; mirrors do not manufacture independence.
    return (name,source,group,pub.isoformat(),col.isoformat(),"unverified","ABSTAIN")

def open_store(path):
    p=Path(path).expanduser().resolve()
    if not p.parent.is_dir():
        raise ValueError("private_directory_required")
    db=sqlite3.connect(p,timeout=10)
    db.executescript(SCHEMA)
    return db

def append(db,report):
    records=[]
    for name,row in report["observations"].items():
        record=metadata(name,row)
        # Repeated observation of the same publication is idempotent.
        key=hashlib.sha256(json.dumps(record[:4],separators=(",",":")).encode()).hexdigest()
        records.append((key,*record))
    inserted=0
    with db:
        for record in records:
            inserted+=db.execute("INSERT INTO observation VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(fingerprint) DO NOTHING",record).rowcount
    return {"received":len(records),"inserted":inserted,"duplicates":len(records)-inserted,
            "decision":"ABSTAIN","executable":False,"funding_enabled":False}

def status(db):
    n=db.execute("SELECT COUNT(*) FROM observation").fetchone()[0]
    groups=[r[0] for r in db.execute("SELECT DISTINCT independence_group FROM observation ORDER BY 1")]
    return {"stored_metadata":n,"independence_groups":groups,"commercially_admitted":0,
            "decision":"ABSTAIN","executable":False,"funding_enabled":False}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--db",required=True)
    parser.add_argument("--collect",action="store_true",help="Collect one read-only snapshot")
    args=parser.parse_args()
    db=open_store(args.db)
    try:
        result=append(db,market_evidence.collect()) if args.collect else None
        print(json.dumps({"collection":result,"store":status(db)},indent=2))
    finally:
        db.close()

if __name__=="__main__":
    main()
