// Immutable release receipt: hashes only, no trace, profile or local origin published.
const deepFreeze=value=>{if(value&&typeof value==='object'&&!Object.isFrozen(value)){for(const child of Object.values(value))deepFreeze(child);Object.freeze(value)}return value};
export const BUCEGI_PUBLIC_ALLOWLIST=Object.freeze(['bucegi']);
export const BUCEGI_RELEASE_RECEIPT=deepFreeze({
  "schema": "xartists-bucegi-release-receipt/v1",
  "site": "bucegi",
  "bundleSHA256": "c610a314b34cea8b5fa481826e7a6c40b1ffc68f740ae296c8434bf4fa346193",
  "scope": "public route release candidate; standalone virtual mission FR/EN only",
  "desktop": {
    "width": 960,
    "language": "en",
    "localeSource": "atlas-referrer",
    "count": 14,
    "continuity": "14 fresh continuous",
    "receiptSHA256": "3ffd8fcec56743a7d3693ea62c35b7a9d42056d7af73603992f7178ce5f166fd"
  },
  "mobile": {
    "width": 390,
    "language": "fr",
    "localeSource": "default",
    "count": 14,
    "continuity": "7 fresh + 7 ordinary saved resume, not continuous",
    "freshSHA256": "281c6a420efb44b0c2d1e3b62f826e41bc00ad3128462b21b71a11bcdf1e88ca",
    "resumeSHA256": "f6b015f2981f0d41143b9c1a383c7383da3e361eaddcc91cfd67f6551f260d4b"
  },
  "integrated": [
    {
      "width": 390,
      "language": "fr",
      "firstObjective": 1,
      "returnedAtlas": true,
      "freshSHA256": "281c6a420efb44b0c2d1e3b62f826e41bc00ad3128462b21b71a11bcdf1e88ca",
      "receiptSHA256": "f6b015f2981f0d41143b9c1a383c7383da3e361eaddcc91cfd67f6551f260d4b"
    },
    {
      "width": 960,
      "language": "en",
      "firstObjective": 1,
      "returnedAtlas": true,
      "receiptSHA256": "3ffd8fcec56743a7d3693ea62c35b7a9d42056d7af73603992f7178ce5f166fd"
    }
  ],
  "integrationManifestSHA256": "b4b460a8bb620487a2ff7f1685028f41f03831e47c4374b3e128e71f9109e45d",
  "sourceManifestSHA256": "6228b17fa908736e58fcc9f2f42381ecbad247b7e5e38d893d298b20fce9471f",
  "limitations": [
    "Interpreted natural formations, not a measured rock scan",
    "Regional Copernicus surface, no exact cave interior",
    "Fictional later passages, no physical access directions",
    "Local reward only, no commerce, no sales, no transaction, no NPC travel"
  ],
  "publicRoute": "../bucegi/?mode=story"
});
