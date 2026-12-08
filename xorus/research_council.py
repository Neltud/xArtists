"""Research reviewers for xOrus. Models receive only a locally generated gate summary.

No market data with unknown rights, wallet data, secrets, tools or execution routes
are passed to reviewers. External inference is opt-in and may incur charges.
"""
import json
import os
from xorus.provider_readiness import read_json

PROVIDERS={
    "grok":("https://api.x.ai/v1/chat/completions","XAI_API_KEY","XAI_MODEL"),
    "openai":("https://api.openai.com/v1/chat/completions","OPENAI_API_KEY","OPENAI_MODEL"),
}
ALLOWED={"insufficient_data","unverified_license","no_validated_edge","cost_model_incomplete",
         "need_independent_test","provider_unavailable"}

def review_packet():
    # Fixed research-methodology checklist, not a financial signal or raw market data.
    return {"task":"identify missing research controls","strategy_validated":False,
            "license_verified":False,"funding_model_complete":False,
            "live_execution":False}

def validate(content):
    result=json.loads(content)
    if not isinstance(result,dict) or set(result)!={"concerns"}:
        raise ValueError("invalid_schema")
    concerns=result["concerns"]
    if not isinstance(concerns,list) or len(concerns)>len(ALLOWED) or any(
        not isinstance(x,str) or x not in ALLOWED for x in concerns):
        raise ValueError("invalid_concerns")
    return sorted(set(concerns))

def reviewer(name,read=read_json,env=None):
    env=os.environ if env is None else env
    endpoint,keyvar,modelvar=PROVIDERS[name]
    if env.get("XORUS_EXTERNAL_REVIEW")!="1":
        return {"status":"disabled"}
    if not env.get(keyvar) or not env.get(modelvar):
        return {"status":"configuration_required"}
    body={"model":env[modelvar],"messages":[
        {"role":"system","content":"Review research methodology only. Return JSON with exactly one key concerns, an array using only these values: "+", ".join(sorted(ALLOWED))+". No financial recommendations."},
        {"role":"user","content":json.dumps(review_packet())}],
        "response_format":{"type":"json_object"},"max_tokens":250}
    try:
        result=read(endpoint,body,token=env[keyvar])
        if result["choices"][0]["finish_reason"]!="stop":
            raise ValueError("incomplete")
        return {"status":"reviewed","concerns":validate(result["choices"][0]["message"]["content"])}
    except Exception as exc:
        return {"status":"unavailable","error_type":type(exc).__name__}

def council(read=read_json,env=None):
    return {"reviewers":{name:reviewer(name,read,env) for name in PROVIDERS},
            "local_veto":["unverified_license","no_validated_edge","cost_model_incomplete"],
            "decision":"ABSTAIN","executable":False,"live_trading":False,"funding_enabled":False}

if __name__=="__main__":
    print(json.dumps(council(),indent=2))
