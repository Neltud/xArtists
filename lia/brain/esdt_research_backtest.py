"""Private, deterministic price-series research. No signer, order, or live selector.

Run: python -m lia.brain.esdt_research_backtest --fee-bps 30 --slip-bps 10 --gas-usd 0.01
Print derived research results only. Provider prices are not executable DEX quotes.
"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
import math
from urllib.request import Request, urlopen

DAY = 86400000
IDS = {"MEX": "maiar-dex", "EGLD": "elrond-erd-2", "HTM": "hatom"}


def source_url(symbol: str) -> str:
    return ("https://api.coingecko.com/api/v3/coins/" + IDS[symbol]
            + "/market_chart?vs_currency=usd&days=100&interval=daily")


def daily_prices(payload: dict, today_ms: int) -> dict[int, float]:
    rows = payload.get("prices")
    if not isinstance(rows, list):
        raise ValueError("missing prices")
    result = {}
    for row in rows:
        if not isinstance(row, list) or len(row) != 2:
            raise ValueError("invalid row")
        t, p = row
        if type(t) is not int or type(p) not in (int, float) or not math.isfinite(p) or p <= 0:
            raise ValueError("invalid price")
        if t % DAY or t >= today_ms:
            continue  # exclude intraday and current unfinished UTC day
        if t in result:
            raise ValueError("duplicate observation")
        result[t] = float(p)
    return result


def collect(symbol: str, today_ms: int) -> dict[int, float]:
    req = Request(source_url(symbol), headers={"Accept": "application/json", "User-Agent": "xArtists-LIA-research/1"})
    with urlopen(req, timeout=15) as response:
        payload = json.loads(response.read(2_000_001))
    return daily_prices(payload, today_ms)


def replay(mex: dict[int, float], asset: dict[int, float], end: int, days: int,
           capital_mex: float, fee_bps: int, slip_bps: int, gas_usd: float,
           strategy: str, hops: int = 2) -> dict:
    if days not in (7, 30, 90) or end % DAY or strategy not in ("momentum", "mean_reversion"):
        raise ValueError("invalid experiment")
    if not (math.isfinite(capital_mex) and capital_mex > 0 and
            type(fee_bps) is int and 0 <= fee_bps < 10000 and
            type(slip_bps) is int and 0 <= slip_bps < 10000 and
            math.isfinite(gas_usd) and gas_usd >= 0 and hops in (1, 2)):
        raise ValueError("invalid cost or capital assumption")
    start = end - days * DAY
    # Five previous days for the signal; trade at the following observation.
    dates = list(range(start - 6 * DAY, end + DAY, DAY))
    missing = [datetime.fromtimestamp(t / 1000, timezone.utc).date().isoformat()
               for t in dates if t not in mex or t not in asset]
    if missing:
        return {"status": "insufficient_history", "missing_dates": missing,
                "strategy": strategy, "days": days}
    if any(not math.isfinite(s[t]) or s[t] <= 0 for s in (mex, asset) for t in dates):
        raise ValueError("invalid series")
    initial = capital_mex * mex[start]
    equity = initial
    position = False
    peak = initial
    max_dd = 0.0
    switches = 0
    fees_paid = 0.0
    events = []
    cost_factor = ((1 - fee_bps / 10000) * (1 - slip_bps / 10000)) ** hops

    def switch(t: int, desired: bool) -> None:
        nonlocal equity, position, switches, fees_paid
        after = max(0.0, equity * cost_factor - gas_usd)
        fees_paid += equity - after
        equity = after
        position = desired
        switches += 1
        events.append({"at": datetime.fromtimestamp(t / 1000, timezone.utc).date().isoformat(),
                       "paper_exposure": "asset" if desired else "MEX",
                       "equity_usd_after_cost": equity})

    for t in range(start, end, DAY):
        # Signal only sees prices through t-1; no same-bar or future data.
        signal = ((asset[t-DAY] / mex[t-DAY]) /
                  (asset[t-6*DAY] / mex[t-6*DAY])) - 1
        desired = signal > 0 if strategy == "momentum" else signal < 0
        if desired != position and equity > 0:
            switch(t, desired)
        series = asset if position else mex
        equity *= series[t+DAY] / series[t]
        peak = max(peak, equity)
        max_dd = max(max_dd, (peak-equity)/peak)
    if position and equity > 0:
        switch(end, False)
        max_dd = max(max_dd, (peak-equity)/peak)
    hold = capital_mex * mex[end]
    return {"status": "paper_research", "strategy": strategy, "days": days,
            "initial_usd": initial, "final_usd": equity, "hold_mex_usd": hold,
            "delta_vs_hold_usd": equity-hold, "final_mex_equivalent": equity/mex[end],
            "max_drawdown": max_dd, "switches": switches, "costs_usd": fees_paid,
            "events": events}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--fee-bps", type=int, required=True)
    ap.add_argument("--slip-bps", type=int, required=True)
    ap.add_argument("--gas-usd", type=float, required=True, help="assumption per exposure switch")
    ap.add_argument("--capital-mex", type=float, default=8_000_000)
    args = ap.parse_args()
    now = datetime.now(timezone.utc)
    today = int(now.timestamp()*1000)//DAY*DAY
    series, errors = {}, {}
    for symbol in IDS:
        try:
            series[symbol] = collect(symbol, today)
        except (OSError, ValueError, TypeError, KeyError) as exc:
            errors[symbol] = type(exc).__name__
    results = []
    end = today-DAY  # fixed latest completed UTC day, never silently shorten
    for symbol in ("EGLD", "HTM"):
        if "MEX" not in series or symbol not in series:
            continue
        for days in (7, 30, 90):
            for strategy in ("momentum", "mean_reversion"):
                results.append({"asset": symbol, **replay(series["MEX"], series[symbol],
                    end, days, args.capital_mex, args.fee_bps, args.slip_bps,
                    args.gas_usd, strategy)})
    print(json.dumps({"schema": "lia_esdt_research/v1", "paper_only": True,
          "collected_at": now.isoformat(), "sources": {s: source_url(s) for s in IDS},
          "assumptions": vars(args), "errors": errors, "results": results,
          "limitations": "USD reference prices, assumed two hops per switch, no fills, no quote, no live strategy selection; private research only"}, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
