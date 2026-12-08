import unittest
from xorus.funding_backtest import prepare,simulate,research,STEP,PERIOD

class FundingTests(unittest.TestCase):
    def fixtures(self):
        rows=[[i*STEP,100,101,99,100,1,(i+1)*STEP-1] for i in range(120)]
        funds=[{"symbol":"BTCUSDT","fundingTime":i*PERIOD+7,"fundingRate":".001","markPrice":"100"} for i in range(4)]
        return rows,funds,120*STEP-1
    def test_alignment(self):
        rows,funds,end=self.fixtures()
        bars,fm=prepare(rows,funds,end)
        self.assertEqual(len(bars),120)
        self.assertEqual(set(fm),{i*PERIOD for i in range(4)})
    def test_gap_and_duplicate(self):
        rows,funds,end=self.fixtures()
        for bad in (funds[:-1],funds+[funds[0]]):
            with self.assertRaises(ValueError): prepare(rows,bad,end)
        with self.assertRaises(ValueError): prepare(rows[:10]+rows[11:],funds,end)
    def test_funding_sign_and_cash_reconciliation(self):
        bars=[(i*STEP,100,100,100,100) for i in range(80)]
        for s in (-1,1):
            signals=[{"mom":s,"vol":.001} for _ in bars]
            r=simulate(bars,{64*STEP:(.001,100)},signals,"mom",50,75)
            self.assertTrue(r["funding_pnl"]*s<0)
            self.assertAlmostEqual(r["capital_final"]-121,sum(t["net_pnl"] for t in r["journal"]))
    def test_no_trades_and_locked(self):
        rows,funds,end=self.fixtures()
        r=research(rows,funds,end)
        self.assertFalse(r["executable"])
        self.assertEqual(r["results"]["mom"]["test"]["trade_count"],0)
        self.assertEqual(r["results"]["mom"]["test"]["capital_final"],121)
