import unittest
from copy import deepcopy
from lia.venues.solana_promotion_research import research,FEEDS,ORDER_ROOT
from lia.venues.solana_whale_research import compare

MINT="11111111111111111111111111111112"

class SocialWhaleTests(unittest.TestCase):
    def test_promotions_are_not_organic_demand(self):
        def getter(url):
            if url==FEEDS["boosts"]:
                return [{"chainId":"solana","tokenAddress":MINT,"amount":10,"totalAmount":20}]
            if url==FEEDS["ads"]:
                raise TimeoutError()
            self.assertEqual(url,ORDER_ROOT+MINT)
            return {"orders":[],"boosts":[]}
        r=research([MINT],getter=getter)
        row=r["observations"][0]
        self.assertEqual(row["boost_feed_entries"][0]["amount"],10)
        self.assertIsNone(row["ad_feed_entries"])
        self.assertEqual(row["paid_orders"]["order_entries"],0)
        self.assertFalse(row["organic_interest_verified"])
        self.assertFalse(r["public_redistribution"])

    def test_concentration_not_transfer(self):
        a={"mint":MINT,"commitment":"finalized","paper_only":True,"actionable":False,
           "collected_at":"2026-12-17T10:00:00Z",
           "mint_evidence":{"program":"example","supply":"1000","decimals":6},
           "holder_evidence":{"slot":100,"sampled_accounts":20,"sampled_owners":15,
               "sampled_supply_pct":60,"largest_sampled_owner_pct":20,
               "top10_sampled_owner_pct":50,"includes_pool_vaults":True}}
        b=deepcopy(a)
        b["collected_at"]="2026-12-17T10:10:00Z"
        b["holder_evidence"].update(slot=200,largest_sampled_owner_pct=26)
        r=compare(a,b)
        self.assertEqual(r["status"],"concentration_review")
        self.assertEqual(r["changes_pp"]["largest_sampled_owner_pct"],6)
        self.assertFalse(r["transfer_verified"])
        self.assertFalse(r["actionable"])
        b["mint_evidence"]["supply"]="1100"
        self.assertEqual(compare(a,b)["status"],"incomparable_sample")
        b["holder_evidence"]["slot"]=99
        with self.assertRaises(ValueError): compare(a,b)
