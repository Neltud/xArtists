// Product release gate, not a secrecy mechanism. Public approval belongs to
// the immutable, reviewed atlas release module; query/storage/referrer cannot grant it.
export const SACSAY_PUBLIC_ALLOWLIST=Object.freeze([]); // no local public certificate
export const SACSAY_CANONICAL_ORIGIN='https://xartists.art';
export const SACSAY_CANONICAL_PATH='/game/heritage/sacsayhuaman/';
export const SACSAY_REVIEWED_ROUTE='../sacsayhuaman/?mode=story';
export function localPreviewAllowed(location){return !!location&&['http:','https:'].includes(location.protocol)&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)}
export function canonicalPublicEntry(location){return !!location&&location.protocol==='https:'&&location.origin===SACSAY_CANONICAL_ORIGIN&&location.hostname==='xartists.art'&&location.pathname===SACSAY_CANONICAL_PATH&&!location.port&&!location.username&&!location.password}
export function missionEntryMode(location,reviewedRoute=null){if(localPreviewAllowed(location))return 'local-preview';if(canonicalPublicEntry(location)&&reviewedRoute===SACSAY_REVIEWED_ROUTE)return 'public-approved';return 'blocked'}
export function missionEntryAllowed(location,reviewedRoute=null){return missionEntryMode(location,reviewedRoute)!=='blocked'}
