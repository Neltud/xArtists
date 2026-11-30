"""Single-iteration native worker. Only public, read-only handlers are enabled."""
import argparse
from datetime import datetime, timezone
import json
import re
from urllib.request import Request, urlopen

from .native_job_policy import JobState
from .native_job_store import JobStore

LIA_PUBLIC_ADDRESS = "erd1p4zyy5476u5nkw4hprhk6dh63znvksm4ppkxglxqasz2kum0lerqu0crn6"
ACCOUNT_URL = "https://api.multiversx.com/accounts/" + LIA_PUBLIC_ADDRESS

def observe_portfolio():
    request = Request(ACCOUNT_URL, headers={"Accept": "application/json"})
    with urlopen(request, timeout=15) as response:
        if response.geturl() != ACCOUNT_URL:
            raise ValueError("Unexpected API redirect")
        raw = response.read(262145)
    if len(raw) > 262144:
        raise ValueError("Oversized API response")
    data = json.loads(raw)
    if not isinstance(data, dict) or data.get("address") != LIA_PUBLIC_ADDRESS:
        raise ValueError("Account identity mismatch")
    balance, nonce = data.get("balance"), data.get("nonce")
    if not isinstance(balance, str) or not re.fullmatch(r"[0-9]{1,100}", balance):
        raise ValueError("Invalid balance")
    if type(nonce) is not int or nonce < 0:
        raise ValueError("Invalid nonce")
    return {"address": LIA_PUBLIC_ADDRESS, "balance_atomic": balance, "nonce": nonce,
            "network": "multiversx-mainnet", "source": ACCOUNT_URL,
            "observed_at": datetime.now(timezone.utc).isoformat(),
            "read_only": True, "scope": "native_account_only"}

def run_once(store, handlers=None):
    handlers = {"portfolio.read": observe_portfolio} if handlers is None else handlers
    store.fail_stalled()
    job = store.claim(set(handlers))
    if job is None:
        return None
    try:
        result = handlers[job["kind"]]()
        if not isinstance(result, dict):
            raise ValueError("Handler result must be an object")
        store.complete_claim(job["principal"], job["id"], result)
    except Exception:
        # Never persist raw exceptions that might contain credentials or response data.
        try:
            store.advance(job["principal"], job["id"], JobState.RUNNING, JobState.FAILED)
        except ValueError:
            pass  # stale job already failed; no replay
    return store.get(job["principal"], job["id"])

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", required=True, help="Private SQLite file")
    args = parser.parse_args()
    result = run_once(JobStore(args.db))
    print(json.dumps({"job_id": result["id"], "state": result["state"]} if result else {"state": "idle"}))
    return 1 if result and result["state"] == "failed" else 0

if __name__ == "__main__":
    raise SystemExit(main())
