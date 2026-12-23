// Local game collectibles. No token, NFT, ownership, or service authorization.
export const freshTreasure=()=>({keys:[],claims:[]});
export function readTreasure(raw,ids){try{const p=JSON.parse(raw),keys=[...new Set((Array.isArray(p?.keys)?p.keys:[]).filter(id=>ids.includes(id)))],claims=[...new Set((Array.isArray(p?.claims)?p.claims:[]).filter(id=>keys.includes(id)))];return {keys,claims}}catch{return freshTreasure()}}
export function treasureSpot(room){if(!room||!['wing','upper'].includes(room.zone))return null;return {x:room.treasureSpot?.x??-room.width/2+1.6,z:room.treasureSpot?.z??room.entry.z,kind:room.zone==='wing'?'key':'chest'}}
export function nearbyTreasure(room,p){const t=treasureSpot(room);return t&&p&&[p.x,p.z].every(Number.isFinite)&&Math.hypot(p.x-t.x,p.z-t.z)<=1.15?t:null}
export function earnKey(state,id,quest,choice){if(!quest||!Number.isInteger(choice)||choice!==quest.correct||state.keys.includes(id))return false;state.keys.push(id);return true}
export function claimChest(state,id){if(!state.keys.includes(id)||state.claims.includes(id))return false;state.claims.push(id);return true}
