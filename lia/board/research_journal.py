"""Local operator research journal. No wallet address, signer, raw provider payload or live intent."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
import sqlite3

SCHEMA = "lia_quote_research/v1"
ALLOWED = {"venue", "paper_only", "actionable", "status", "reason",
           "token_in", "token_out", "input_atomic", "quoted_output_atomic",
           "minimum_output_atomic", "provider_timestamp", "collected_at",
           "route_verified", "gas_verified", "reported_pools",
           "protected_minimum", "provider_warning", "reference_status",
           "deviation_bps", "source"}


def record(path: Path, observation: dict) -> str:
    if observation.get("paper_only") is not True or observation.get("actionable") is not False:
        raise ValueError("only non-actionable research observations")
    if set(observation) - ALLOWED:
        raise ValueError("unexpected journal fields")
    if observation.get("venue") not in {"ashswap", "onedex", "xexchange"}:
        raise ValueError("unsupported venue")
    if not isinstance(observation.get("collected_at"), str):
        raise ValueError("missing collection timestamp")
    payload = json.dumps({"schema": SCHEMA, **observation}, sort_keys=True,
                         separators=(",", ":"), allow_nan=False)
    if len(payload) > 16000:
        raise ValueError("observation too large")
    digest = hashlib.sha256(payload.encode()).hexdigest()
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(path, timeout=5) as db:
        db.execute("""CREATE TABLE IF NOT EXISTS research_observations (
            digest TEXT PRIMARY KEY, collected_at TEXT NOT NULL, payload TEXT NOT NULL)""")
        db.execute("INSERT OR IGNORE INTO research_observations VALUES (?, ?, ?)",
                   (digest, observation["collected_at"], payload))
    return digest


def latest(path: Path, limit: int = 20) -> list[dict]:
    if type(limit) is not int or not 1 <= limit <= 100:
        raise ValueError("invalid limit")
    if not Path(path).is_file():
        return []
    with sqlite3.connect(path, timeout=5) as db:
        rows = db.execute("SELECT digest,payload FROM research_observations ORDER BY collected_at DESC,rowid DESC LIMIT ?", (limit,)).fetchall()
    return [{"digest": d, **json.loads(p)} for d, p in rows
            if hashlib.sha256(p.encode()).hexdigest() == d]
