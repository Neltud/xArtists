"""Daily reference-mark research only. No signing, custody, orders or live intents."""
from __future__ import annotations

from dataclasses import dataclass, asdict
from decimal import Decimal, localcontext, ROUND_DOWN
from datetime import datetime, timezone

from lia.brain.esdt_research_backtest import DAY
from lia.guardian.spiral import guardian_gate, PolicyLimits

SCALE = 10**18
ASSETS = ("EGLD", "HTM")
BPS = 10000


@dataclass(frozen=True)
class PaperPolicy:
    fee_bps: int
    slip_bps: int
    gas_usd: str  # explicit hypothetical total per exposure change
    allocation_bps: int = 2500
    stop_bps: int = 600
    take_bps: int = 1200
    max_drawdown_bps: int = 1200
    lock_bps: int = 7000
    min_signal_bps: int = 400

    def validate(self):
        for name in ("fee_bps", "slip_bps", "allocation_bps", "stop_bps", "take_bps",
                     "max_drawdown_bps", "lock_bps", "min_signal_bps"):
            n = getattr(self, name)
            if type(n) is not int or not 0 <= n < BPS:
                raise ValueError("invalid " + name)
        if not 0 < self.allocation_bps <= 5000 or min(self.stop_bps, self.take_bps, self.max_drawdown_bps) <= 0:
            raise ValueError("invalid limits")
        gas = Decimal(self.gas_usd)
        if not gas.is_finite() or not 0 <= gas <= 100:
            raise ValueError("invalid gas assumption")


def new_state(capital_atomic: int, policy: PaperPolicy) -> dict:
    policy.validate()
    if type(capital_atomic) is not int or not 0 < capital_atomic <= 10**30:
        raise ValueError("invalid virtual capital")
    return {"schema": 1, "paper_only": True, "status": "idle", "policy": asdict(policy),
            "initial_mex": str(capital_atomic), "mex": str(capital_atomic), "locked_mex": "0",
            "position": None, "last_day": None, "peak_usd": None, "realized_mex": "0",
            "cost_mex": "0", "events": 0}


def control(state: dict, action: str) -> dict:
    transitions = {"idle": {"start": "running"}, "running": {"pause": "paused", "stop": "stopped"},
                   "paused": {"start": "running", "stop": "stopped"}, "stopped": {}}
    status = transitions.get(state["status"], {}).get(action)
    if status is None:
        raise ValueError("invalid transition")
    return {**state, "status": status}


def _price(series, asset, t):
    price = Decimal(str(series[asset][t]))
    if not price.is_finite() or not Decimal("1e-18") <= price <= Decimal("1e9"):
        raise ValueError("invalid reference")
    return price


def _atomic(n):
    return int(n.to_integral_value(rounding=ROUND_DOWN))


def _event(state, day, reason, **extra):
    return {"paper_only": True, "actionable": False, "day": day, "reason": reason,
            "status": state["status"], **extra}


def step(state: dict, series: dict, day: int, *, today: int) -> tuple[dict, dict]:
    """One completed daily reference sample. A gap pauses; no fabricated catch-up."""
    if type(day) is not int or day % DAY or day != today-DAY or today % DAY:
        raise ValueError("not latest completed UTC reference day")
    if state["status"] != "running":
        return state, _event(state, day, "session_not_running")
    last = state["last_day"]
    if last is not None and day <= last:
        return state, _event(state, day, "already_processed")
    if last is not None and day != last+DAY:
        paused = {**state, "status": "paused"}
        return paused, _event(paused, day, "missing_cycle_requires_review")
    p = PaperPolicy(**state["policy"])
    p.validate()
    with localcontext() as ctx:
        ctx.prec = 50
        try:
            prices = {a: _price(series, a, day) for a in ("MEX", *ASSETS)}
            history = {a: [_price(series, a, t) for t in range(day-6*DAY, day, DAY)]
                       for a in ("MEX", *ASSETS)}
        except (KeyError, ValueError, ArithmeticError):
            return state, _event(state, day, "missing_or_invalid_reference")
        s = {**state, "last_day": day, "events": state["events"]+1}
        mex, locked = int(s["mex"]), int(s["locked_mex"])
        pos = s["position"]
        mark = lambda asset, qty: Decimal(qty)*prices[asset]/SCALE
        equity = mark("MEX", mex+locked) + (mark(pos["asset"], int(pos["quantity"])) if pos else 0)
        peak = max(equity, Decimal(s["peak_usd"]) if s["peak_usd"] is not None else equity)
        drawdown = (peak-equity)/peak if peak else Decimal(1)
        factor = ((1-Decimal(p.fee_bps)/BPS)*(1-Decimal(p.slip_bps)/BPS))**2
        gas_mex = _atomic(Decimal(p.gas_usd)*SCALE/prices["MEX"])
        reason = "hold_reference"
        scores = {a: (history[a][-1]/history["MEX"][-1])/(history[a][0]/history["MEX"][0])-1
                  for a in ASSETS}
        halt = drawdown*BPS >= p.max_drawdown_bps
        if pos:
            value = _atomic(Decimal(pos["quantity"])*prices[pos["asset"]]/prices["MEX"])
            after = _atomic(Decimal(value)*factor)-gas_mex
            pnl = after-int(pos["basis_mex"])
            ret = Decimal(pnl)/int(pos["basis_mex"])
            exit_reason = ("drawdown_stop" if halt else "stop_loss" if ret*BPS <= -p.stop_bps
                           else "take_profit" if ret*BPS >= p.take_bps
                           else "signal_exit" if scores[pos["asset"]] <= 0 else None)
            if exit_reason and after < 0:
                s["status"] = "paused"
                reason = "exit_cost_exceeds_position"
            elif exit_reason:
                lock = max(0, pnl)*p.lock_bps//BPS
                s.update(mex=str(mex+after-lock), locked_mex=str(locked+lock), position=None,
                         realized_mex=str(int(s["realized_mex"])+pnl),
                         cost_mex=str(int(s["cost_mex"])+value-after))
                reason = exit_reason
        elif not halt:
            asset = max(ASSETS, key=lambda a: scores[a])
            budget = mex*p.allocation_bps//BPS
            guard = guardian_gate(equity=float(equity), notional=float(mark("MEX", budget)),
                                  ret_roe=0, drawdown=-float(drawdown),
                                  compound_intensity=(BPS-p.lock_bps)/BPS,
                                  mode="MOMENTUM", policy=PolicyLimits())
            if not guard.allow:
                reason = "guardian_" + guard.reason
            elif scores[asset]*BPS <= p.min_signal_bps:
                reason = "signal_below_threshold"
            else:
                budget = min(budget, _atomic(Decimal(str(guard.max_notional))*SCALE/prices["MEX"]))
                # Do not mistake historic momentum for expected returns. This is a hypothesis.
                net_budget = max(0, _atomic(Decimal(budget)*factor)-gas_mex)
                # Refuse when assumed round-trip costs exceed the research threshold.
                roundtrip = _atomic(Decimal(net_budget)*factor)-gas_mex
                cost_bps = Decimal(budget-roundtrip)*BPS/budget if budget else Decimal(BPS)
                qty = _atomic(Decimal(net_budget)*prices["MEX"]/prices[asset])
                if qty <= 0 or cost_bps >= p.min_signal_bps:
                    reason = "assumed_cost_too_high"
                else:
                    s.update(mex=str(mex-budget), position={"asset": asset, "quantity": str(qty),
                             "basis_mex": str(budget), "entry_day": day},
                             cost_mex=str(int(s["cost_mex"])+budget-net_budget))
                    reason = "paper_reference_entry"
        if halt:
            s["status"] = "paused"
            if reason == "hold_reference":
                reason = "portfolio_drawdown_pause"
        pos = s["position"]
        final = mark("MEX", int(s["mex"])+int(s["locked_mex"])) + (mark(pos["asset"], int(pos["quantity"])) if pos else 0)
        peak = max(peak, final)
        post_drawdown = (peak-final)/peak if peak else Decimal(1)
        if post_drawdown*BPS >= p.max_drawdown_bps:
            s["status"] = "paused"
        s["peak_usd"] = str(peak)
        event = _event(s, day, reason, reference_equity_usd=str(final),
                       mex_equivalent_atomic=str(_atomic(final*SCALE/prices["MEX"])),
                       hold_mex_usd=str(mark("MEX", int(s["initial_mex"]))),
                       drawdown_bps=str(post_drawdown*BPS), position=pos,
                       realized_mex_atomic=s["realized_mex"], locked_mex_atomic=s["locked_mex"],
                       assumed_cost_mex_atomic=s["cost_mex"], scores={k:str(v) for k,v in scores.items()},
                       source="CoinGecko daily USD reference; hypothetical fills and costs only")
        return s, event
