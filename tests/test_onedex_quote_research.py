from datetime import datetime, timezone, timedelta
import unittest
from lia.venues.onedex_quote_research import read_quote, amount_atomic

MEX = "MEX-455c57"
WEGLD = "WEGLD-bd4d79"


def fixture():
    return {"network": "mainnet", "amountIn": {"raw": str(8_000_000 * 10**18)},
            "quotedOut": {"raw": "1000"}, "minOut": {"raw": "995"},
            "data": {"routeTokens": [MEX, WEGLD]},
            "quotedAt": datetime.now(timezone.utc).isoformat(),
            "cached": False, "minOutIsEstimate": False}


class OneDexResearchTests(unittest.TestCase):
    def test_exact_request_and_observation_only(self):
        def fake(name, args):
            self.assertEqual(name, "get_quote")
            self.assertEqual(args, {"network": "mainnet", "tokenIn": MEX,
                                   "tokenOut": WEGLD, "amountIn": "8000000", "slippageBps": 50})
            return fixture()
        result = read_quote(MEX, WEGLD, "8000000", caller=fake)
        self.assertEqual(result["status"], "quote_observed")
        self.assertFalse(result["actionable"])
        self.assertFalse(result["gas_verified"])
        self.assertFalse(result["route_verified"])

    def test_reject_unsafe_result(self):
        for changes in ({"cached": True}, {"minOutIsEstimate": True},
                        {"data": {"routeTokens": [WEGLD, MEX]}},
                        {"quotedAt": (datetime.now(timezone.utc)-timedelta(seconds=30)).isoformat()},
                        {"amountIn": {"raw": "1"}}, {"minOut": {"raw": "1001"}}):
            with self.assertRaises(ValueError):
                read_quote(MEX, WEGLD, "8000000", caller=lambda *_: {**fixture(), **changes})

    def test_exact_decimals(self):
        self.assertEqual(amount_atomic("1.000001", 6), 1000001)
        for value in ("0", "1e3", "0.0000001", "-1"):
            with self.assertRaises(ValueError):
                amount_atomic(value, 6)
