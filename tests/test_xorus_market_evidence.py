import unittest
from xorus.market_evidence import collect,book,fresh,BINANCE_BOOK,BYBIT_BOOK,BINANCE_OI,BINANCE_FUND,BYBIT_FUND
class MarketEvidenceTests(unittest.TestCase):
    def test_book(self):
        self.assertAlmostEqual(book(100,101,3,1)["top_level_imbalance"],.5)
        with self.assertRaises(ValueError): book(101,100,1,1)
        with self.assertRaises(ValueError): book("nan",100,1,1)
    def test_time(self):
        for t in (0,100000):
            with self.assertRaises(ValueError): fresh(t,50000,15000)
    def test_collect(self):
        now=100000000
        responses={
            BINANCE_BOOK:{"symbol":"BTCUSDT","time":now,"bidPrice":"100","askPrice":"101","bidQty":"3","askQty":"1"},
            BYBIT_BOOK:{"retCode":0,"result":{"s":"BTCUSDT","ts":now,"b":[["100","1"]],"a":[["101","3"]]}},
            BINANCE_OI:{"symbol":"BTCUSDT","time":now,"openInterest":"10"},
            BINANCE_FUND:[{"symbol":"BTCUSDT","fundingTime":now-1000,"fundingRate":"-.0001"}],
            BYBIT_FUND:{"retCode":0,"result":{"list":[{"symbol":"BTCUSDT","fundingRateTimestamp":now-1000,"fundingRate":".0001"}]}}}
        r=collect(responses.__getitem__,lambda:now)
        self.assertEqual(len(r["observations"]),5)
        self.assertEqual(r["independence_groups"],["binance","bybit"])
        self.assertEqual(r["cross_venue"]["mid_difference_bps"],0)
        self.assertTrue(all(x["admission"]=="ABSTAIN" for x in r["observations"].values()))
        self.assertFalse(r["executable"])
        responses[BYBIT_BOOK]["result"]["ts"]=now-6000
        self.assertIsNone(collect(responses.__getitem__,lambda:now)["cross_venue"])
    def test_error(self):
        def fail(url): raise RuntimeError("secret")
        r=collect(fail,lambda:0)
        self.assertEqual(len(r["errors"]),5)
        self.assertNotIn("secret",str(r))
