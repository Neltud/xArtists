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
        row = dict.fromkeys(worker.DOCUMENTARY_FIELDS, "test")
        signal, dual = worker.build_signal([row])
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

    def test_pages_artifact_rejects_empty_or_incomplete_source_records(self):
        row = dict.fromkeys(worker.DOCUMENTARY_FIELDS, "test")
        for observations in ([], [{**row, "reuse_license": "  "}], [{"observation": "no source"}]):
            with self.subTest(observations=observations), tempfile.TemporaryDirectory() as tmp:
                signal, dual = worker.build_signal(observations)
                root = Path(tmp) / "data" / "signals"
                root.mkdir(parents=True)
                (root / "daily_signal.json").write_text(json.dumps(signal))
                (root / "daily_dual_reports.json").write_text(json.dumps(dual))
                with self.assertRaisesRegex(ValueError, "require documentary observations with provenance"):
                    verify(Path(tmp))

    def test_paper_cli_cannot_replace_the_public_pair(self):
        with tempfile.TemporaryDirectory() as repo, tempfile.TemporaryDirectory() as paper:
            refs = [Path(repo) / name for name in ("daily_signal.json", "daily_dual_reports.json")]
            for ref in refs:
                ref.write_bytes(b"last documentary edition")
            with patch.object(worker, "ROOT", Path(repo)), patch.object(worker, "OUTS", refs[:1]), patch.object(worker, "REPORT_OUTS", refs[1:]), patch.object(worker, "build_signal", return_value=({"paper": True}, {"paper": True})) as generate:
                for args in ([], ["--paper-output-dir", repo]):
                    with self.assertRaises(SystemExit) as error:
                        worker.main(args)
                    self.assertEqual(error.exception.code, 2)
                generate.assert_not_called()
                self.assertEqual(worker.main(["--paper-output-dir", paper]), 0)
                generate.assert_called_once_with()
            self.assertEqual([x.read_bytes() for x in refs], [b"last documentary edition"] * 2)
            self.assertEqual({x.name for x in Path(paper).iterdir()}, {"paper_signal.json", "paper_dual_reports.json"})
