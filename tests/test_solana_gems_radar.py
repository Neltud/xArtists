import unittest
from lia.venues.solana_gems_radar import normalize, scan, SOURCES, SOL

NOW=1797454200
MINT="11111111111111111111111111111112"
POOL="11111111111111111111111111111113"


def fixture(pool=POOL):
    return {"id":"solana_"+pool,"attributes":{"address":pool,"name":"Example / SOL",
            "pool_created_at":"2026-12-16T12:00:00Z","market_cap_usd":None,
            "fdv_usd":"100000","reserve_in_usd":"60000",
            "price_change_percentage":{"m5":"2","h1":"10","h6":"20","h24":"30"},
            "volume_usd":{"m5":"200","h1":"1300","h24":"5000"},
            "transactions":{"h1":{"buys":100,"sells":80,"buyers":80,"sellers":60,"unique_traders":100}}},
            "relationships":{"base_token":{"data":{"id":"solana_"+MINT}},"quote_token":{"data":{"id":"solana_"+SOL}}}}


class GemsTests(unittest.TestCase):
    def test_fdv_distinct_and_no_execution(self):
        r=normalize(fixture(),NOW)
        self.assertIsNone(r["market_cap_usd"])
        self.assertEqual(r["fdv_usd"],100000)
        self.assertIn("circulating_cap_unknown",r["flags"])
        self.assertEqual(r["volume_rate_ratio_5m_vs_prior_55m"],2)
        self.assertFalse(r["actionable"])
        self.assertFalse(r["security_verified"])

    def test_suspicious_activity_is_review_not_proof(self):
        x=fixture()
        x["attributes"]["transactions"]["h1"]["sellers"]=1
        x["attributes"]["price_change_percentage"]["h24"]="999"
        r=normalize(x,NOW)
        self.assertIn("seller_concentration_review",r["flags"])
        self.assertIn("already_extended",r["flags"])
        self.assertEqual(r["status"],"excluded_from_shortlist")

    def test_missing_and_invalid_pool(self):
        x=fixture()
        x["attributes"]["reserve_in_usd"]="NaN"
        self.assertIn("low_or_unknown_liquidity",normalize(x,NOW)["flags"])
        x["id"]="ethereum_"+POOL
        with self.assertRaises(ValueError):
            normalize(x,NOW)

    def test_partial_sources_and_dedup(self):
        def get(url):
            if url==SOURCES[-1]:
                raise TimeoutError()
            return {"data":[fixture(),fixture("11111111111111111111111111111114")]}
        r=scan(getter=get,clock=lambda:NOW)
        self.assertEqual(r["unique_pools"],2)
        self.assertEqual(r["unique_mints"],1)
        self.assertFalse(r["complete"])
        self.assertFalse(r["public_redistribution"])
