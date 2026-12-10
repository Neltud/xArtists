"""Opt-in operator research cycle. No auto-trading or public report publishing.

Example: python -m lia.board.multi_dex_research --journal /private/lia-research.sqlite3
"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
from urllib.request import Request, urlopen

from lia.board.research_journal import ALLOWED, record
from lia.venues.ashswap_quote_research import read_quote as ash_quote, reference_check
from lia.venues.onedex_quote_research import read_quote as one_quote, TOKEN_DECIMALS, amount_atomic

MEX = "MEX-455c57"
WEGLD = "WEGLD-bd4d79"
USDC = "USDC-c76f1f"


def reference_price(token):
    if token not in TOKEN_DECIMALS:
        raise ValueError("unsupported token")
    url = "https://api.multiversx.com/tokens/" + token
    with urlopen(Request(url, headers={"Accept": "application/json"}), timeout=10) as response:
        payload = json.loads(response.read(1_000_001))
    if payload.get("identifier") != token or payload.get("isPaused") is not False:
        raise ValueError("invalid token reference")
    return payload["price"]


def run_cycle(path, *, amount="8000000", target=WEGLD,
              ash=ash_quote, one=one_quote, reference=reference_price):
    if target not in (WEGLD, USDC):
        raise ValueError("unsupported target")
    n = amount_atomic(amount, 18)
    results = []
    for venue, getter in (("ashswap", ash), ("onedex", one)):
        try:
            observation = getter(MEX, target, amount)
            if observation.get("token_in") != MEX or observation.get("token_out") != target or observation.get("input_atomic") != str(n):
                raise ValueError("unexpected quote identity")
            observation = {k: v for k, v in observation.items() if k in ALLOWED}
            observation["venue"] = venue
            try:
                check = reference_check(observation, reference(MEX), reference(target))
                observation["reference_status"] = check["status"]
                observation["deviation_bps"] = check["deviation_bps"]
            except Exception:
                observation["reference_status"] = "reference_unavailable"
        except Exception as exc:
            observation = {"venue": venue, "paper_only": True, "actionable": False,
                           "status": "quote_unavailable", "reason": type(exc).__name__,
                           "token_in": MEX, "token_out": target, "input_atomic": str(n),
                           "collected_at": datetime.now(timezone.utc).isoformat()}
        digest = record(Path(path), observation)
        results.append({"digest": digest, **observation})
    return {"paper_only": True, "actionable": False, "observations": results}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--journal", type=Path, required=True)
    parser.add_argument("--amount", default="8000000")
    parser.add_argument("--target", choices=(WEGLD, USDC), default=WEGLD)
    args = parser.parse_args()
    print(json.dumps(run_cycle(args.journal, amount=args.amount, target=args.target), indent=2))


if __name__ == "__main__":
    main()
