from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from lia.brain.esdt_research_backtest import DAY
from lia.brain.personal_paper_engine import SCALE, PaperPolicy, new_state, control, step
from lia.brain.personal_paper_runner import store


def references(day, mex=1, asset=2):
    # Synthetic test fixture, never a market observation.
    dates = range(day-6*DAY, day+DAY, DAY)
    return {"MEX": {t:mex for t in dates},
            "EGLD": {t:asset*(1+(t-day)/DAY/20) for t in dates},
            "HTM": {t:1 for t in dates}}


class PaperEngineTests(unittest.TestCase):
    def setUp(self):
        self.day = 100*DAY
        self.policy = PaperPolicy(30, 10, "0.01")

    def test_guardian_floor_unchanged(self):
        state = control(new_state(8_000_000*SCALE, self.policy), "start")
        s, e = step(state, references(self.day, mex=0.00000024), self.day, today=self.day+DAY)
        self.assertEqual(e["reason"], "guardian_equity_floor")
        self.assertIsNone(s["position"])
        self.assertEqual(s["mex"], state["mex"])

    def test_entry_take_profit_lock_and_resume(self):
        state = control(new_state(100*SCALE, self.policy), "start")
        s, e = step(state, references(self.day), self.day, today=self.day+DAY)
        self.assertEqual(e["reason"], "paper_reference_entry")
        self.assertEqual(int(s["mex"]),75*SCALE)
        self.assertIsNotNone(s["position"])
        tomorrow = self.day+DAY
        s, e = step(s, references(tomorrow, asset=3), tomorrow, today=tomorrow+DAY)
        self.assertEqual(e["reason"], "take_profit")
        self.assertIsNone(s["position"])
        self.assertGreater(int(s["realized_mex"]),0)
        self.assertEqual(int(s["locked_mex"]), int(s["realized_mex"])*7000//10000)
        self.assertFalse(e["actionable"])
        unchanged, duplicate = step(s, references(tomorrow), tomorrow, today=tomorrow+DAY)
        self.assertEqual(unchanged, s)
        self.assertEqual(duplicate["reason"],"already_processed")

    def test_missing_prices_and_gap(self):
        s = control(new_state(100*SCALE, self.policy), "start")
        same, e = step(s, {}, self.day, today=self.day+DAY)
        self.assertEqual(same,s)
        self.assertEqual(e["reason"],"missing_or_invalid_reference")
        s, _ = step(s, references(self.day), self.day, today=self.day+DAY)
        gap = self.day+2*DAY
        s, e = step(s, references(gap), gap, today=gap+DAY)
        self.assertEqual(s["status"],"paused")
        self.assertEqual(e["reason"],"missing_cycle_requires_review")

    def test_sqlite_reopen_and_idempotence(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp)/"paper.sqlite"
            store(path,"init",initial=new_state(100*SCALE,self.policy))
            store(path,"start")
            store(path,"tick",series=references(self.day),today=self.day+DAY)
            store(path,"tick",series=references(self.day),today=self.day+DAY)
            result = store(path,"status")
            self.assertEqual(len(result["journal"]),3)
            self.assertIsNotNone(result["state"]["position"])
            store(path,"stop")
            result = store(path,"tick",series=references(self.day+DAY),today=self.day+2*DAY)
            self.assertEqual(result["event"]["reason"],"session_not_running")
            self.assertEqual(result["state"]["status"],"stopped")
