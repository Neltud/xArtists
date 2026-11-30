// Structural publication gate. Editorial attestations must be verified upstream.
const text = v => typeof v === 'string' && v.trim().length > 0;
const https = v => { try { const u = new URL(v); return u.protocol === 'https:' && !u.username && !u.password; } catch { return false; } };
const instant = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(v) && Number.isFinite(Date.parse(v));
const DAY = 86400000;
export function validateArchive(data) {
  if (!Array.isArray(data)) throw new Error('Invalid archive');
  const dates = new Set();
  for (const e of data) {
    if (!e || !instant(e.publishedAt) || e.date !== e.publishedAt.slice(0,10) || dates.has(e.date)) throw new Error('Invalid or duplicate edition date');
    dates.add(e.date);
    if (![e.title,e.titleFr,e.analysis,e.manifestoFr,e.manifestoEn,e.provenance].every(text) || e.reviewStatus !== 'approved' || e.contradictionsResolved !== true || e.edition !== '1/1') throw new Error('Edition not approved');
    if (!Array.isArray(e.sources) || e.sources.length < 2) throw new Error('Insufficient sources');
    const groups = new Map(), urls = new Set();
    for (const s of e.sources) {
      if (!s || !https(s.url) || urls.has(s.url) || ![s.publisher,s.license,s.rightsEvidence,s.primaryId,s.independenceGroup].every(text) || /unknown|inconnu|unverified|unlicensed|^n\/?a$/i.test(s.license) || !https(s.rightsEvidence) || s.rightsVerified !== true || !instant(s.publishedAt) || !instant(s.collectedAt)) throw new Error('Unverified source');
      urls.add(s.url);
      const p=Date.parse(s.publishedAt), c=Date.parse(s.collectedAt), end=Date.parse(e.publishedAt);
      if (p > c || c > end || p < end-DAY) throw new Error('Source outside edition window');
      if (groups.has(s.primaryId) && groups.get(s.primaryId) !== s.independenceGroup) throw new Error('Mirror independence mismatch');
      groups.set(s.primaryId,s.independenceGroup);
    }
    if (new Set(groups.values()).size < 2) throw new Error('Insufficient independent sources');
    if (e.image != null && (!https(e.image) || e.imageGenerated !== true || e.imageRightsVerified !== true)) throw new Error('Unverified artwork');
    if (e.image == null && (e.imageGenerated !== false || !text(e.artPrompt))) throw new Error('Missing artwork fallback');
  }
  return [...data].sort((a,b)=>b.date.localeCompare(a.date));
}
