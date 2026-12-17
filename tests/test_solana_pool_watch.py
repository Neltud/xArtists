import unittest
from tempfile import TemporaryDirectory
from pathlib import Path
from lia.venues.solana_pool_watch import point, compare, connect, remember, run
from lia.venues.solana_gems_radar import SOL

POOL="11111111111111111111111111111113"
MINT="11111111111111111111111111111112"
NOW=1797516000

def fixture(liq):
    return {"id":"solana_"+POOL,"attributes":{"address":POOL,"name":"Fixture / SOL",
            "pool_created_at":"2026-12-16T12:00:00Z","reserve_in_usd":str(liq),
            "fdv_usd":"100000","base_token_price_usd":"0.001",
            "volume_usd":{"h1":"0"}},
            "relationships":{"base_token":{"data":{"id":"solana_"+MINT}},
                             "quote_token":{"data":{"id":"solana_"+SOL}}}}

class PoolWatchTests(unittest.TestCase):
    def test_collapse_is_not_a_trade(self):
        a,b=point(fixture(55000),NOW),point(fixture(0),NOW+600)
        alerts=compare(a,b)
        self.assertEqual({x["kind"] for x in alerts},{"liquidity_collapse","inactive_low_liquidity"})
        self.assertEqual(alerts[0]["change_pct"],-100)
        self.assertFalse(alerts[0]["cause_verified"])
        self.assertFalse(alerts[0]["actionable"])
        self.assertEqual(compare(a,point(fixture(0),NOW+1)),[])
        with self.assertRaises(ValueError):
            compare(a,{**b,"mint":SOL})

    def test_watch_survives_disappearance_from_discovery(self):
        with TemporaryDirectory() as tmp:
            path=Path(tmp)/"watch.sqlite"
            first={"observations":[{"pool":POOL,"status":"review","liquidity_usd":55000}],"errors":{}}
            r=run(path,scanner=lambda:first,getter=lambda _:{"data":fixture(55000)},clock=lambda:NOW)
            self.assertEqual(r["outcomes"][0]["status"],"recorded")
            empty={"observations":[],"errors":{}}
            r=run(path,scanner=lambda:empty,getter=lambda _:{"data":fixture(0)},clock=lambda:NOW+600)
            self.assertEqual(r["outcomes"][0]["alerts"][0]["kind"],"liquidity_collapse")
            r=run(path,scanner=lambda:empty,getter=lambda _:{"data":fixture(0)},clock=lambda:NOW+601)
            self.assertEqual(r["outcomes"][0]["status"],"duplicate_or_out_of_order")
            db=connect(path)
            try:
                self.assertEqual(db.execute("SELECT COUNT(*) FROM pool_points").fetchone()[0],2)
                self.assertEqual(db.execute("SELECT COUNT(*) FROM pool_alerts").fetchone()[0],2)
            finally: db.close()
            def fail(_): raise TimeoutError()
            r=run(path,scanner=lambda:empty,getter=fail,clock=lambda:NOW+1200)
            self.assertEqual(r["outcomes"][0]["status"],"observation_unavailable")
            self.assertEqual(r["outcomes"][0]["alerts"],[])

    def test_unknown_liquidity_not_zero(self):
        row=fixture(0)
        row["attributes"]["reserve_in_usd"]=None
        with self.assertRaises(ValueError):
            point(row,NOW)
