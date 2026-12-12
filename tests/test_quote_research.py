from dataclasses import replace
import unittest
from unittest.mock import patch
from lia.board.quote_research import QuoteEvidence, compare_round_trip
from lia.board.arb import scan_block_arb

MEX = "MEX-455c57"
WEGLD = "WEGLD-bd4d79"
A = "erd1qqqqqqqqqqqqqpgqa0fsfshnff4n76jhcye6k7uvd7qacsq42jpsp6shh2"
B = "erd1qqqqqqqqqqqqqpgqeel2kumf0r8ffyhth7pqdujjat9nx0862jpsg2pqaq"


class QuoteResearchTests(unittest.TestCase):
    def setUp(self):
        # Fabricated amounts/route evidence for tests only.
        self.first = QuoteEvidence("xexchange", MEX, WEGLD, 100000, 5000,
                                   100, (A,), 100, True, True, True)
        self.second = QuoteEvidence("onedex", WEGLD, MEX, 5000, 101000,
                                    102, (B,), 100, True, True, True)

    def test_net_and_margin(self):
        result = compare_round_trip(self.first, self.second, now=105)
        self.assertEqual(result["net_atomic"], "800")
        self.assertEqual(result["status"], "positive_paper_edge")
        self.assertFalse(result["actionable"])
        self.assertEqual(compare_round_trip(self.first, replace(self.second, min_output_atomic=100100), now=105)["status"], "no_positive_edge")

    def test_reject_unverified_or_incompatible_quotes(self):
        for bad in (replace(self.second, pools=(A,)), replace(self.second, input_atomic=5001),
                    replace(self.second, token_out="USDC-c76f1f"), replace(self.second, gas_verified=False),
                    replace(self.second, protected_minimum=False), replace(self.second, quoted_at=90)):
            self.assertEqual(compare_round_trip(self.first, bad, now=105)["status"], "insufficient_evidence")
        self.assertEqual(compare_round_trip(self.first, self.second, now=125)["status"], "insufficient_evidence")

    @patch("lia.board.arb.network_block_meta", return_value={"ok": True})
    def test_legacy_index_never_authorizes_arbitrage(self, _):
        feeds = {"venues": {
            "xexchange": {"token": WEGLD, "mid_usd": 2, "ok": True},
            "ashswap": {"token": "USDC-c76f1f", "mid_usd": 1, "ok": True},
            "onedex": {"token": WEGLD, "mid_usd": 3, "ok": True, "partial": True},
        }}
        result = scan_block_arb(token=WEGLD, feeds=feeds)
        self.assertFalse(result["actionable"])
        self.assertEqual(result["mids"], {})
        self.assertEqual(result["pairs"], [])
        self.assertNotIn("ashswap", result["reference_mids"])


if __name__ == "__main__":
    unittest.main()
