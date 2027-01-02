// Immutable release receipt: hashes only, no trace, profile or local origin published.
const deepFreeze=value=>{if(value&&typeof value==='object'&&!Object.isFrozen(value)){for(const child of Object.values(value))deepFreeze(child);Object.freeze(value)}return value};
export const BUCEGI_PUBLIC_ALLOWLIST=Object.freeze(['bucegi']);
export const BUCEGI_PREVIOUS_RELEASE_RECEIPT=deepFreeze({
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

// Native candidate receipts for this exact bundle. Historical v1 remains above.
export const BUCEGI_RELEASE_RECEIPT=deepFreeze({
  "schema": "xartists-bucegi-release-receipt/v2",
  "site": "bucegi",
  "bundleSHA256": "7447021384ea4c8e00baf9d295e91c6d0c9aa2d0768eadb5d4eb498f069f8976",
  "scope": "public route release candidate; standalone virtual mission FR/EN only; native candidate proofs, not public production",
  "desktop": {
    "width": 1280,
    "height": 720,
    "language": "fr",
    "localeSource": "query",
    "receiptSHA256": "3885f563c9bdad61ef8a222311ed3fc5a7462b990e7117f6894e51a0050d0a2b",
    "assertions": 122,
    "count": 14,
    "continuity": "14 fresh continuous"
  },
  "mobile": {
    "width": 390,
    "height": 844,
    "language": "fr",
    "localeSource": "query",
    "receiptSHA256": "43b4384fb8f2d87cb814506d6e0d1180da985c7e7eedfc0ca39bdd244f6d89a5",
    "assertions": 122,
    "count": 14,
    "continuity": "14 fresh continuous"
  },
  "integrated": [
    {
      "width": 390,
      "height": 844,
      "language": "fr",
      "localeSource": "atlas-referrer",
      "receiptSHA256": "673bc11c25c0392bb4e3ad278ff12e015e0ff5e5ef0f5cbd61a2fa7149bad416",
      "assertions": 22,
      "firstObjective": 1,
      "returnedAtlas": true,
      "atlasDestinations": 24
    },
    {
      "width": 960,
      "height": 720,
      "language": "en",
      "localeSource": "atlas-referrer",
      "receiptSHA256": "fdbb107c81c532d251c5ff0de1cabfcb929440097c9893c5dce474d232b12272",
      "assertions": 22,
      "firstObjective": 1,
      "returnedAtlas": true,
      "atlasDestinations": 24
    }
  ],
  "integrationManifestSHA256": "7b8d4219e5375006d6a3a75d924344b3461d22e73bd0d1951c6c0704a832a88c",
  "sourceManifestSHA256": "d9950cfd13bfa52edaa184173ac4e667005d3c0bd8e98bf8ca1209d90801dbaf",
  "limitations": [
    "Interpreted natural formations, not a measured rock scan",
    "Regional Copernicus surface, no exact cave interior",
    "Fictional later passages, no physical access directions",
    "Local reward only, no commerce, no sales, no transaction, no NPC travel"
  ],
  "publicRoute": "../bucegi/?mode=story"
});
