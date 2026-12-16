import unittest
from xorus.provider_readiness import paybox_discovery, solana_status, grok_status, moonpay_status, market_snapshot, report, PAYBOX

class ReadinessTests(unittest.TestCase):
    def test_paybox_metadata(self):
        def read(url):
            if url.endswith("authorization-server"):
                return {"issuer":PAYBOX,"authorization_endpoint":PAYBOX+"/oauth/authorize",
                        "token_endpoint":PAYBOX+"/oauth/token","code_challenge_methods_supported":["S256"]}
            return {"resource":PAYBOX+"/mcp","authorization_servers":[PAYBOX]}
        self.assertFalse(paybox_discovery(read)["wallet_linked"])
        with self.assertRaises(ValueError):
            paybox_discovery(lambda url: {})
    def test_solana(self):
        def read(url,payload):
            return {"id":payload["id"],"result":"ok" if payload["method"]=="getHealth" else 123}
        self.assertEqual(solana_status(read)["finalized_slot"],123)
        with self.assertRaises(ValueError):
            solana_status(lambda url,payload: {"id":1,"error":{}})
    def test_grok_config(self):
        self.assertEqual(grok_status(env={})["status"],"configuration_required")
        result=grok_status(lambda url,token: {"data":[{"id":"test-model"}]},
                           {"XAI_API_KEY":"fake","XAI_MODEL":"test-model"})
        self.assertFalse(result["inference_tested"])
    def test_moonpay(self):
        self.assertFalse(moonpay_status({"MOONPAY_PUBLIC_KEY":"pk_test_abcdefgh",
                                        "MOONPAY_SECRET_KEY":"sk_live_abcdefgh"})["checkout_verified"])
        self.assertEqual(moonpay_status(env={})["status"],"configuration_required")
    def test_market(self):
        rows=[[i*300000,100,101,99,100,1,i*300000+299999] for i in range(40)]
        out=market_snapshot(lambda url: rows,now_ms=40*300000)
        self.assertEqual(out["commercial_admission"],"ABSTAIN")
        with self.assertRaises(ValueError):
            market_snapshot(lambda url: rows,now_ms=50*300000)
        with self.assertRaises(ValueError):
            market_snapshot(lambda url: rows[:10]+rows[11:],now_ms=40*300000)
    def test_report_locked(self):
        def failure():
            raise RuntimeError("secret")
        out=report({"bad":failure})
        self.assertFalse(out["executable"])
        self.assertFalse(out["funding_enabled"])
        self.assertNotIn("secret",str(out))

if __name__ == "__main__":
    unittest.main()
