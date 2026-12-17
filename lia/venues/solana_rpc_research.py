"""Read-only finalized Solana RPC research. No wallet access or execution."""
from __future__ import annotations
import argparse
import json
import re
import time
from datetime import datetime, timezone
from urllib.request import Request, urlopen

from lia.venues.solana_gems_risk import address, TOKEN_2022, TOKEN_LEGACY

RPC = "https://api.mainnet-beta.solana.com"
METHODS = {"getAccountInfo","getTokenLargestAccounts","getMultipleAccounts"}
MAX_SLOT_SPAN = 150


def rpc(method, params):
    if method not in METHODS:
        raise ValueError("unsupported read method")
    body=json.dumps({"jsonrpc":"2.0","id":1,"method":method,"params":params}).encode()
    req=Request(RPC,data=body,headers={"Content-Type":"application/json","Accept":"application/json"})
    with urlopen(req,timeout=12) as res:
        if res.geturl()!=RPC:
            raise ValueError("unexpected redirect")
        raw=res.read(2_000_001)
    if len(raw)>2_000_000:
        raise ValueError("oversized response")
    d=json.loads(raw)
    if d.get("id")!=1 or d.get("jsonrpc")!="2.0" or "error" in d:
        raise ValueError("RPC unavailable")
    return d["result"]


def atomic(v):
    if not isinstance(v,str) or not re.fullmatch(r"[0-9]{1,20}",v) or int(v)>=2**64:
        raise ValueError("invalid atomic amount")
    return int(v)


def unwrap(result):
    slot=result["context"]["slot"]
    if type(slot) is not int or slot<=0:
        raise ValueError("invalid slot")
    return slot,result["value"]


def parsed(value, kind, program=None):
    if not isinstance(value,dict) or value.get("executable") is not False:
        raise ValueError("invalid account")
    owner=value.get("owner")
    if owner not in (TOKEN_2022,TOKEN_LEGACY) or program is not None and owner!=program:
        raise ValueError("unexpected token program")
    p=value["data"]["parsed"]
    if p.get("type")!=kind or not isinstance(p.get("info"),dict):
        raise ValueError("unparsed account")
    return owner,p["info"]


def mint_fields(value):
    program,info=parsed(value,"mint")
    if info.get("isInitialized") is not True:
        raise ValueError("uninitialized mint")
    supply=atomic(info["supply"])
    decimals=info["decimals"]
    if not supply or type(decimals) is not int or not 0<=decimals<=255:
        raise ValueError("invalid mint")
    for key in ("mintAuthority","freezeAuthority"):
        if key not in info or info[key] is not None and not address(info[key]):
            raise ValueError("authority unavailable")
    ext=info.get("extensions")
    names=None
    if isinstance(ext,list):
        names=[]
        for e in ext:
            name=e.get("extension") if isinstance(e,dict) else None
            if not isinstance(name,str) or not re.fullmatch(r"[A-Za-z0-9_]{1,80}",name):
                raise ValueError("invalid extension")
            names.append(name)
        names=sorted(set(names))
    return {"program":program,"supply":str(supply),"decimals":decimals,
            "mint_authority_present":info["mintAuthority"] is not None,
            "freeze_authority_present":info["freezeAuthority"] is not None,
            "extension_names":names}


def inspect(mint, *, caller=rpc, clock=time.time):
    if not address(mint):
        raise ValueError("invalid mint")
    cfg={"commitment":"finalized","encoding":"jsonParsed"}
    start,value=unwrap(caller("getAccountInfo",[mint,cfg]))
    fields=mint_fields(value)
    out={"mint":mint,"source":RPC,"commitment":"finalized","mint_slot":start,
         "mint_evidence":fields,"holder_evidence":None,"paper_only":True,
         "actionable":False,"security_verified":False}
    flags=[]
    if fields["mint_authority_present"]: flags.append("mint_authority_present")
    if fields["freeze_authority_present"]: flags.append("freeze_authority_present")
    if fields["program"]==TOKEN_2022:
        flags.append("token_2022_extensions_require_review")
    try:
        s,largest=unwrap(caller("getTokenLargestAccounts",[mint,{"commitment":"finalized"}]))
        if s<start or s-start>MAX_SLOT_SPAN or not isinstance(largest,list) or not 1<=len(largest)<=20:
            raise ValueError("inconsistent sample")
        keys=[x["address"] for x in largest]
        if len(set(keys))!=len(keys) or not all(address(k) for k in keys):
            raise ValueError("invalid sample accounts")
        # Re-read mint and accounts together to measure balances against the same supply slot.
        end,values=unwrap(caller("getMultipleAccounts",[[mint,*keys],{**cfg,"minContextSlot":s}]))
        if not s<=end<=start+MAX_SLOT_SPAN or not isinstance(values,list) or len(values)!=len(keys)+1:
            raise ValueError("inconsistent context")
        current=mint_fields(values[0])
        if current!=fields:
            raise ValueError("mint changed during sample")
        owners={}
        for listed,value in zip(largest,values[1:]):
            _,info=parsed(value,"account",fields["program"])
            if info.get("mint")!=mint or not address(info.get("owner")):
                raise ValueError("token identity mismatch")
            bal=info["tokenAmount"]
            if bal.get("decimals")!=fields["decimals"] or listed.get("decimals")!=fields["decimals"]:
                raise ValueError("decimal mismatch")
            amount=atomic(bal["amount"])
            if amount!=atomic(listed["amount"]):
                raise ValueError("balances changed during sample")
            owners[info["owner"]]=owners.get(info["owner"],0)+amount
        supply=int(fields["supply"])
        amounts=sorted(owners.values(),reverse=True)
        if sum(amounts)>supply:
            raise ValueError("sample exceeds supply")
        pct=lambda n:round(100*n/supply,6)
        out["holder_evidence"]={"slot":end,"sampled_accounts":len(keys),
            "sampled_owners":len(owners),"sampled_supply_pct":pct(sum(amounts)),
            "largest_sampled_owner_pct":pct(amounts[0]),
            "top10_sampled_owner_pct":pct(sum(amounts[:10])),
            "includes_pool_vaults":True}
    except (OSError,ValueError,TypeError,KeyError,AttributeError,OverflowError):
        flags.append("holder_rpc_unavailable_or_inconsistent")
    flags.extend(("beneficial_ownership_unverified","liquidity_ownership_unverified","exit_quote_unverified"))
    out.update(flags=flags,status="manual_review_required",
               collected_at=datetime.fromtimestamp(clock(),timezone.utc).isoformat())
    return out


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("mint")
    args=p.parse_args()
    try:
        result=inspect(args.mint)
    except (OSError,ValueError,TypeError,KeyError,AttributeError,OverflowError) as exc:
        result={"status":"rpc_unavailable","reason":type(exc).__name__,"paper_only":True,"actionable":False,"security_verified":False}
    print(json.dumps(result,indent=2,allow_nan=False))
