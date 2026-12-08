"""Fail closed if the exact Pages artifact contains unsourced, mismatched or forward-dated reports."""
import json
import sys
from datetime import datetime
from pathlib import Path

from generate_daily_signal import has_documentary_provenance, sha256_hex


def verify(directory: Path) -> str:
    root = directory / "data" / "signals"
    signal = json.loads((root / "daily_signal.json").read_text())
    dual = json.loads((root / "daily_dual_reports.json").read_text())
    digest = dual.pop("report_sha256")
    generated = datetime.fromisoformat(dual["generated_at"].replace("Z", "+00:00"))
    signal_time = datetime.fromisoformat(signal["generated_at"].replace("Z", "+00:00"))
    if generated != signal_time.replace(microsecond=0) or signal["report_sha256"] != digest or sha256_hex(dual) != digest:
        raise ValueError("xOrus Pages reports are not the same verified issue")
    if signal["documentary_observations"] != dual["documentary_observations"]:
        raise ValueError("xOrus Pages documentary observations do not match")
    if not has_documentary_provenance(dual["documentary_observations"]):
        raise ValueError("xOrus Pages reports require documentary observations with provenance")
    source = dual["collection"]["source_ts"]
    if source and datetime.fromisoformat(source.replace("Z", "+00:00")) > generated:
        raise ValueError("xOrus report includes a candle that was still open at generation")
    if dual["collection"]["ok"] and not source:
        raise ValueError("xOrus report uses market data without a candle timestamp")
    return digest


if __name__ == "__main__":
    print(verify(Path(sys.argv[1])))
