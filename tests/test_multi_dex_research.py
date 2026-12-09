from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from lia.venues.ashswap_quote_research import read_quote, reference_check
from lia.board.multi_dex_research import run_cycle
from lia.board.research_journal import record, latest

MEX = "MEX-455c57"
WEGLD = "WEGLD-bd4d79"
POOL = "erd1qqqqqqqqqqqqqpgqa0fsfshnff4n76jhcye6k7uvd7qacsq42jpsp6shh2"


def fixture():
    # Fabricated amounts; not live evidence.
    return {"tokenIn": MEX, "tokenOut": WEGLD,
            "swapAmountWithDecimal": str(8_000_000 * 10**18),
            "returnAmountWithDecimal": str(7 * 10**17), "warning": "PriceImpactTooHigh",
            "routes": [{"tokenIn": MEX, "tokenOut": WEGLD,
                        "hops": [{"poolId": POOL, "tokenIn": MEX, "tokenOut": WEGLD}]}]}


class MultiDexTests(unittest.TestCase):
    def test_warning_and_reference_conflict(self):
        quote = read_quote(MEX, WEGLD, "8000000", getter=lambda _: fixture())
        self.assertEqual(quote["status"], "provider_warning")
        self.assertFalse(quote["actionable"])
        self.assertFalse(quote["protected_minimum"])
        self.assertIsNone(quote["provider_timestamp"])
        self.assertEqual(reference_check(quote, 0.00000024, 1.86)["status"], "reference_conflict")
        self.assertEqual(quote["reported_pools"], [POOL])

    def test_mismatch_and_invalid_route(self):
        for changes in ({"swapAmountWithDecimal": "1"}, {"tokenOut": MEX}, {"routes": []},
                        {"returnAmountWithDecimal": "0"}):
            with self.assertRaises(ValueError):
                read_quote(MEX, WEGLD, "8000000", getter=lambda _: {**fixture(), **changes})

    def test_cycle_persists_failure_and_success_without_duplicates(self):
        def ash(a, b, c):
            return read_quote(a, b, c, getter=lambda _: fixture())
        def unavailable(*_):
            raise TimeoutError()
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "research.sqlite"
            run = run_cycle(path, ash=ash, one=unavailable,
                            reference=lambda t: 0.00000024 if t == MEX else 1.86)
            self.assertFalse(run["actionable"])
            rows = latest(path)
            self.assertEqual(len(rows), 2)
            self.assertEqual({r["status"] for r in rows}, {"provider_warning", "quote_unavailable"})
            obs = run["observations"][0]
            original = {k: v for k, v in obs.items() if k != "digest"}
            self.assertEqual(record(path, original), obs["digest"])
            self.assertEqual(len(latest(path)), 2)
            with self.assertRaises(ValueError):
                record(path, {**original, "actionable": True})
            with self.assertRaises(ValueError):
                record(path, {**original, "wallet": "private"})
