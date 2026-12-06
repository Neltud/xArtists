import copy
import json
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch

import generate_daily_signal as worker
from verify_pages_signals import verify


class SignalFreshnessTest(unittest.TestCase):
    def test_open_candle_is_not_scored(self):
        # Both published regressions used the final, still-open hourly row.
        for day, seconds in [(5, 26), (6, 22)]:
            with self.subTest(day=day):
                cutoff = datetime(2026, 12, day, 16, 50, seconds, tzinfo=timezone.utc)
                rows = [
                    [0, 0, 24, 21, 22, 400, int(datetime(2026, 12, day, hour, 59, 59, tzinfo=timezone.utc).timestamp() * 1000)]
                    for hour in range(4, 17)
                ]
                rows[-1][4] = 9999
                with patch.object(worker, "http_get_json", return_value=rows):
                    tape = worker.fetch_binance_tape(cutoff)
                self.assertEqual(tape["candles"], 12)
                self.assertEqual(tape["source_ts"], f"2026-12-{day:02d}T15:59:59Z")
                self.assertEqual(tape["closes"][-1], 22)

    def test_documentary_issue_never_contacts_market_feeds_or_llms(self):
        rows = [{"observation": "Eurostat observation"}]
        with patch.object(worker, "http_get_json", side_effect=AssertionError), patch.object(worker, "optional_llm_polish", side_effect=AssertionError):
            signal, dual = worker.build_signal(rows)
        self.assertEqual(signal["headline"], rows[0]["observation"])
        self.assertEqual(signal["decision"]["stance"], "ABSTAIN")
        self.assertEqual(dual["scores"], [])
        self.assertFalse(dual["executable"])

    def test_pages_artifact_rejects_bad_digest_and_open_candle(self):
        signal, dual = worker.build_signal([])
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "data" / "signals"
            root.mkdir(parents=True)
            sf, df = root / "daily_signal.json", root / "daily_dual_reports.json"
            sf.write_text(json.dumps(signal))
            df.write_text(json.dumps(dual))
            self.assertEqual(verify(Path(tmp)), signal["report_sha256"])
            bad = copy.deepcopy(dual)
            bad["collection"].update(ok=True, source_ts="2099-12-05T16:59:59Z")
            df.write_text(json.dumps(bad))
            with self.assertRaisesRegex(ValueError, "same verified issue"):
                verify(Path(tmp))
            del bad["report_sha256"]
            digest = worker.sha256_hex(bad)
            df.write_text(json.dumps({**bad, "report_sha256": digest}))
            sf.write_text(json.dumps({**signal, "report_sha256": digest}))
            with self.assertRaisesRegex(ValueError, "still open"):
                verify(Path(tmp))
