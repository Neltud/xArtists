"""xOrus provider readiness and paper-only market research. No financial writes."""
import json
import math
import os
import re
import statistics
import urllib.request
from datetime import datetime, timezone

PAYBOX = "https://api.paybox.sh"
SOLANA = "https://api.mainnet-beta.solana.com"
BINANCE = "https://fapi.binance.com/fapi/v1/klines?symbol=BTCUSDT&interval=5m&limit=100"
GROK_MODELS = "https://api.x.ai/v1/models"

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def utc_now():
    return datetime.now(timezone.utc).isoformat()

def read_json(url, payload=None, token=None):
    headers = {"Accept": "application/json"}
    if payload is not None:
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = "Bearer " + token
    req = urllib.request.Request(url, data=None if payload is None else json.dumps(payload).encode(),
                                 headers=headers)
    with urllib.request.build_opener(NoRedirect()).open(req, timeout=8) as res:
        raw = res.read(2_000_001)
    if len(raw) > 2_000_000:
        raise ValueError("oversized_response")
    return json.loads(raw)

def paybox_discovery(read=read_json):
    server = read(PAYBOX + "/.well-known/oauth-authorization-server")
    resource = read(PAYBOX + "/.well-known/oauth-protected-resource")
    if (server.get("issuer") != PAYBOX or
        server.get("authorization_endpoint") != PAYBOX + "/oauth/authorize" or
        server.get("token_endpoint") != PAYBOX + "/oauth/token" or
        "S256" not in server.get("code_challenge_methods_supported", []) or
        resource.get("resource") != PAYBOX + "/mcp" or
        PAYBOX not in resource.get("authorization_servers", [])):
        raise ValueError("invalid_oauth_metadata")
    return {"status": "discovery_verified", "wallet_linked": False, "mcp": PAYBOX + "/mcp"}

def solana_status(read=read_json):
    def rpc(method, params, ident):
        data = read(SOLANA, {"jsonrpc":"2.0", "id":ident, "method":method, "params":params})
        if data.get("id") != ident or data.get("error") or "result" not in data:
            raise ValueError("invalid_rpc")
        return data["result"]
    health = rpc("getHealth", [], 1)
    slot = rpc("getSlot", [{"commitment":"finalized"}], 2)
    if health != "ok" or type(slot) is not int or slot <= 0:
        raise ValueError("unhealthy_rpc")
    return {"status":"rpc_verified", "network":"mainnet-beta", "finalized_slot":slot,
            "wallet_linked":False}

def grok_status(read=read_json, env=None):
    env = os.environ if env is None else env
    key, model = env.get("XAI_API_KEY",""), env.get("XAI_MODEL","")
    if not key or not model:
        return {"status":"configuration_required", "inference_tested":False}
    data = read(GROK_MODELS, token=key)
    if model not in {x.get("id") for x in data.get("data", []) if isinstance(x,dict)}:
        raise ValueError("model_unavailable")
    return {"status":"model_list_verified", "model":model, "inference_tested":False}

def moonpay_status(env=None):
    env = os.environ if env is None else env
    pub, secret = env.get("MOONPAY_PUBLIC_KEY",""), env.get("MOONPAY_SECRET_KEY","")
    match = re.fullmatch(r"pk_(test|live)_[A-Za-z0-9_-]{8,}", pub)
    ready = bool(match and secret.startswith("sk_" + match.group(1) + "_"))
    return {"status":"configuration_present" if ready else "configuration_required",
            "mode":match.group(1) if ready else None, "checkout_verified":False}

def market_snapshot(read=read_json, now_ms=None):
    now_ms = int(datetime.now(timezone.utc).timestamp()*1000) if now_ms is None else now_ms
    rows = read(BINANCE)
    closed = [r for r in rows if int(r[6]) < now_ms]
    if len(closed) < 32 or now_ms-int(closed[-1][6]) > 360000:
        raise ValueError("stale_or_insufficient_data")
    for i,r in enumerate(closed):
        if int(r[6])-int(r[0]) != 299999 or (i and int(r[0])-int(closed[i-1][0]) != 300000):
            raise ValueError("non_contiguous_bars")
        if not all(math.isfinite(float(r[j])) and float(r[j]) > 0 for j in (1,2,3,4,5)):
            raise ValueError("invalid_bar")
        if float(r[3]) > min(float(r[1]),float(r[4])) or float(r[2]) < max(float(r[1]),float(r[4])):
            raise ValueError("invalid_ohlc")
    closes = [float(r[4]) for r in closed]
    vols = [float(r[5]) for r in closed]
    prior = closes[-31:-1]
    sigma = statistics.pstdev(math.log(b/a) for a,b in zip(closes[-32:-2], closes[-31:-1]))
    impulse = math.log(closes[-1]/closes[-4])
    ratio = vols[-1]/statistics.mean(vols[-31:-1])
    spread = statistics.pstdev(prior)
    z = (closes[-1]-statistics.mean(prior))/spread if spread else 0
    regime = "HUNT" if abs(impulse)>max(.003,3*sigma*math.sqrt(3)) and ratio>=1.2 else "WAIT"
    if regime=="WAIT" and sigma<.003 and abs(z)>=2.5:
        regime="CALM_CANDIDATE"
    return {"status":"observed", "source":"Binance Futures BTCUSDT 5m", "source_id":BINANCE,
            "published_at":datetime.fromtimestamp(int(closed[-1][6])/1000,timezone.utc).isoformat(),
            "collected_at":utc_now(), "license_status":"unverified", "independence_group":"binance",
            "commercial_admission":"ABSTAIN", "close":closes[-1], "regime_candidate":regime,
            "impulse_log":impulse, "volume_ratio":ratio, "z_score":z,
            "strategy_validated":False}

def report(probes=None):
    probes = probes if probes is not None else {
        "grok":grok_status, "paybox":paybox_discovery, "solana":solana_status,
        "moonpay":moonpay_status, "market":market_snapshot}
    results = {}
    for name, probe in probes.items():
        try:
            results[name] = probe()
        except Exception as exc:
            results[name] = {"status":"unavailable", "error_type":type(exc).__name__}
    return {"engine":"xorus", "version":"0.3", "generated_at":utc_now(),
            "providers":results, "decision":"ABSTAIN", "executable":False,
            "live_trading":False, "live_locked":True, "funding_enabled":False}

if __name__ == "__main__":
    print(json.dumps(report(), indent=2, allow_nan=False))
