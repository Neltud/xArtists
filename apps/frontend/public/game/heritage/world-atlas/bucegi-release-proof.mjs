// Immutable release receipt: hashes only, no trace, profile or local origin published.
const deepFreeze=value=>{if(value&&typeof value==='object'&&!Object.isFrozen(value)){for(const child of Object.values(value))deepFreeze(child);Object.freeze(value)}return value};
export const BUCEGI_PUBLIC_ALLOWLIST=Object.freeze(['bucegi']);
export const BUCEGI_RELEASE_RECEIPT=deepFreeze({
  "schema": "xartists-bucegi-release-receipt/v1",
  "site": "bucegi",
  "bundleSHA256": "c4b98606f28134c5150449666a66bd2b241c16c50680d46ff91ac833b3aecc0b",
  "scope": "public route release candidate; standalone virtual mission only",
  "desktop": {
    "width": 960,
    "count": 14,
    "continuity": "13 fresh + 1 ordinary saved resume, not continuous",
    "freshSHA256": "69765133b6a2d686fc7eaa11ef000ab72708d8031349eb987e144df78cb40ae1",
    "resumeSHA256": "4b7dea09afbc414312751afee3ac043690c2fa6b66a3720d342d647e25422b63",
    "summarySHA256": "01aae9a6437d9f04945a5ff55e847aae98b68b9231fa608658c2ed4d4b570ce9"
  },
  "mobile": {
    "width": 390,
    "count": 14,
    "fresh": true,
    "receiptSHA256": "65a6b8c68afe4990ccc7421ca9eb9babddb423a4584621a3c33d0221a5861984"
  },
  "integrated": [
    {
      "width": 390,
      "firstObjective": 1,
      "returnedAtlas": true,
      "receiptSHA256": "f06020e89c29210d59fb796a4888be679cff1b6d2aaac4cc51bca1fcb8efdfac"
    },
    {
      "width": 960,
      "firstObjective": 1,
      "returnedAtlas": true,
      "receiptSHA256": "e250954e8b82b610b35f4ad1d180ba3d56df49fa495f7718bf87caf55bf1a8a2"
    }
  ],
  "integrationManifestSHA256": "0bdc0e91764b8ad46c18d083c128dbab471434abf319d6e49a9014f11f381795",
  "limitations": [
    "Interpreted natural formations, not a measured rock scan",
    "Regional Copernicus surface, no exact cave interior",
    "Fictional later passages, no physical access directions",
    "Local reward only, no commerce, no sales, no transaction, no NPC travel"
  ],
  "publicRoute": "../bucegi/?mode=story"
});
