import unittest
from copy import deepcopy
from lia.venues.solana_rpc_research import inspect, TOKEN_2022, compare_provider

MINT="11111111111111111111111111111112"
A="11111111111111111111111111111113"
B="11111111111111111111111111111114"
OWNER="11111111111111111111111111111115"


def account(kind, info):
    return {"owner":TOKEN_2022,"executable":False,"data":{"parsed":{"type":kind,"info":info}}}


def mint():
    return account("mint",{"isInitialized":True,"supply":"1000","decimals":6,
                           "mintAuthority":None,"freezeAuthority":None,
                           "extensions":[{"extension":"metadataPointer","state":{}}]})


def holder(amount):
    return account("account",{"mint":MINT,"owner":OWNER,
                              "tokenAmount":{"amount":str(amount),"decimals":6}})


def response(slot,value):
    return {"context":{"slot":slot},"value":value}


class RpcResearchTests(unittest.TestCase):
    def caller(self, method, params):
        if method=="getAccountInfo":
            self.assertEqual(params[1]["commitment"],"finalized")
            return response(100,mint())
        if method=="getTokenLargestAccounts":
            return response(101,[{"address":A,"amount":"200","decimals":6},
                                 {"address":B,"amount":"100","decimals":6}])
        self.assertEqual(method,"getMultipleAccounts")
        self.assertEqual(params[0],[MINT,A,B])
        self.assertEqual(params[1]["minContextSlot"],101)
        return response(102,[mint(),holder(200),holder(100)])

    def test_owner_aggregation_and_no_execution(self):
        r=inspect(MINT,caller=self.caller,clock=lambda:1797516000)
        self.assertFalse(r["mint_evidence"]["mint_authority_present"])
        self.assertFalse(r["mint_evidence"]["freeze_authority_present"])
        self.assertEqual(r["mint_evidence"]["extension_names"],["metadataPointer"])
        self.assertEqual(r["holder_evidence"]["sampled_accounts"],2)
        self.assertEqual(r["holder_evidence"]["sampled_owners"],1)
        self.assertEqual(r["holder_evidence"]["largest_sampled_owner_pct"],30)
        self.assertTrue(r["holder_evidence"]["includes_pool_vaults"])
        self.assertFalse(r["actionable"])
        self.assertFalse(r["security_verified"])
        self.assertNotIn(OWNER,str(r))

    def test_inconsistent_holder_data_is_unknown(self):
        for modification in ("balance","slot","mint","supply"):
            def caller(method,params):
                r=deepcopy(self.caller(method,params))
                if method=="getMultipleAccounts":
                    if modification=="balance": r["value"][1]=holder(201)
                    if modification=="slot": r["context"]["slot"]=999
                    if modification=="mint": r["value"][1]["data"]["parsed"]["info"]["mint"]=A
                    if modification=="supply": r["value"][0]["data"]["parsed"]["info"]["supply"]="999"
                return r
            r=inspect(MINT,caller=caller)
            self.assertIsNone(r["holder_evidence"])
            self.assertIn("holder_rpc_unavailable_or_inconsistent",r["flags"])

    def test_rate_limit_preserves_only_mint_evidence(self):
        def caller(method,params):
            if method=="getAccountInfo": return self.caller(method,params)
            raise TimeoutError()
        r=inspect(MINT,caller=caller)
        self.assertIsNone(r["holder_evidence"])
        self.assertEqual(r["mint_evidence"]["supply"],"1000")
        self.assertFalse(r["security_verified"])

    def test_provider_comparison_does_not_certify_safety(self):
        r=inspect(MINT,caller=self.caller)
        report={"mint":MINT,"tokenProgram":TOKEN_2022,"mintAuthority":None,
                "freezeAuthority":None,"token":{"mintAuthority":None,"freezeAuthority":None,
                                               "supply":1000,"decimals":6}}
        c=compare_provider(r,report)
        self.assertEqual(c["status"],"selected_fields_agree")
        self.assertFalse(c["security_verified"])
        report["token"]["supply"]=999
        self.assertEqual(compare_provider(r,report)["different_fields"],["supply"])
