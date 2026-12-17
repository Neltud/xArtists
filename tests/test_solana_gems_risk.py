import unittest
from copy import deepcopy
from lia.venues.solana_gems_risk import assess, enrich, TOKEN_2022, REVIEW_EXTENSIONS
from lia.venues.solana_gems_radar import SOL

MINT="11111111111111111111111111111112"
POOL="11111111111111111111111111111113"
OTHER="11111111111111111111111111111114"
OWNER="11111111111111111111111111111115"
NOW=1797454200
OBS={"mint":MINT,"pool":POOL,"quote_mint":SOL,"status":"review","liquidity_usd":60000}

def fixture():
    # Synthetic test values, not market observations.
    return {"mint":MINT,"tokenProgram":TOKEN_2022,
            "token":{"isInitialized":True,"supply":1000,"mintAuthority":None,"freezeAuthority":None},
            "mintAuthority":None,"freezeAuthority":None,
            "token_extensions":{**{k:None for k in REVIEW_EXTENSIONS},"nonTransferable":False},
            "markets":[{"pubkey":POOL,"lp":{"baseMint":SOL,"quoteMint":MINT,"lpLockedPct":0}},
                       {"pubkey":OTHER,"lp":{"baseMint":MINT,"quoteMint":SOL,"lpLockedPct":100}}],
            "totalLPProviders":1,
            "topHolders":[{"address":"11111111111111111111111111111116","owner":POOL,"amount":400},
                          {"address":"11111111111111111111111111111117","owner":OWNER,"amount":60},
                          {"address":"11111111111111111111111111111118","owner":OWNER,"amount":50}],
            "graphInsidersDetected":2,"rugged":False,"risks":[],"score_normalised":14}

class RiskTests(unittest.TestCase):
    def test_exact_pool_and_owner_aggregation(self):
        r=assess(OBS,fixture(),NOW)
        self.assertEqual(r["target_pool_lp_locked_pct"],0)
        self.assertEqual(r["largest_sampled_nonmarket_owner_pct"],11)
        self.assertEqual(r["reported_market_owner_supply_pct"],40)
        self.assertEqual(r["sampled_supply_pct"],51)
        self.assertIn("target_pool_lock_below_research_threshold",r["flags"])
        self.assertIn("sampled_nonmarket_owner_concentration",r["flags"])
        self.assertFalse(r["actionable"])
        self.assertFalse(r["security_verified"])

    def test_missing_and_conflicting_evidence(self):
        d=fixture()
        d["token"]["freezeAuthority"]=OWNER
        d["token_extensions"]["transferHook"]={"programId":OWNER}
        d["markets"][0]["lp"]["baseMint"]=OTHER
        r=assess(OBS,d,NOW)
        self.assertIn("freezeAuthority_unknown",r["flags"])
        self.assertIn("extension_review_transferHook",r["flags"])
        self.assertIsNone(r["target_pool_lp_locked_pct"])
        self.assertIn("target_pool_lock_unknown",r["flags"])
        self.assertIn("report_freshness_unverified",r["flags"])

    def test_invalid_supply_and_wrong_mint(self):
        for d in ({**fixture(),"mint":OTHER}, {**fixture(),"token":{**fixture()["token"],"supply":0}}):
            with self.assertRaises(ValueError):
                assess(OBS,d,NOW)
        d=fixture()
        d["topHolders"].append(deepcopy(d["topHolders"][0]))
        with self.assertRaises(ValueError):
            assess(OBS,d,NOW)

    def test_bounded_collection_and_unavailable_report(self):
        rows=[{**OBS,"liquidity_usd":60000+i} for i in range(7)]
        r=enrich({"observations":rows},getter=lambda _:fixture(),clock=lambda:NOW)
        self.assertEqual(len(r["risk_checks"]),5)
        self.assertEqual(r["unchecked_candidates"],2)
        def fail(_): raise TimeoutError()
        r=enrich({"observations":[OBS]},getter=fail,clock=lambda:NOW)
        self.assertEqual(r["risk_checks"][0]["status"],"risk_report_unavailable")
        self.assertFalse(r["public_redistribution"])
