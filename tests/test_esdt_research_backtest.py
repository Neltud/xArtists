import unittest
from lia.brain.esdt_research_backtest import DAY, daily_prices, replay


class ResearchReplayTests(unittest.TestCase):
    def setUp(self):
        self.end = 100 * DAY
        self.mex = {i * DAY: 1.0 for i in range(101)}
        self.asset = {i * DAY: 1.0 + i / 100 for i in range(101)}

    def test_deterministic(self):
        a = replay(self.mex, self.asset, self.end, 7, 100, 30, 10, .01, "momentum")
        b = replay(self.mex, self.asset, self.end, 7, 100, 30, 10, .01, "momentum")
        self.assertEqual(a, b)
        self.assertEqual(a["switches"], 2)
        self.assertEqual(a["hold_mex_usd"], 100)
        self.assertGreater(a["costs_usd"], 0)

    def test_gaps_fail_closed(self):
        del self.mex[95 * DAY]
        r = replay(self.mex, self.asset, self.end, 7, 100, 0, 0, 0, "momentum")
        self.assertEqual(r["status"], "insufficient_history")
        self.assertNotIn("final_usd", r)

    def test_signal_uses_prior_days(self):
        asset = dict(self.mex)
        asset[94 * DAY] = 4
        r = replay(self.mex, asset, self.end, 7, 100, 0, 0, 0, "momentum")
        self.assertEqual(r["events"][0]["at"], "1970-04-06")
        self.assertEqual(r["final_usd"], 100)

    def test_daily_excludes_intraday_and_today(self):
        self.assertEqual(daily_prices({"prices": [[DAY, 2], [DAY + 1, 3], [2 * DAY, 4]]}, 2 * DAY), {DAY: 2})
        with self.assertRaises(ValueError):
            daily_prices({"prices": [[DAY, 2], [DAY, 3]]}, 2 * DAY)

    def test_costs_can_exhaust_capital(self):
        r = replay(self.mex, self.asset, self.end, 7, 100, 0, 0, 101, "momentum")
        self.assertEqual(r["final_usd"], 0)
        self.assertEqual(r["max_drawdown"], 1)


if __name__ == "__main__":
    unittest.main()
