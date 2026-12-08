# signals-worker

Daily **paper-only** signal generator for xArtists / xOrus.

## Outputs

| File | Role |
| --- | --- |
| `data/signals/daily_signal.json` | Widget-facing daily signal (`schema` v2, backward-compatible fields) |
| `data/signals/daily_dual_reports.json` | Full dual briefs + scores |
| Mirror under `apps/frontend/public/data/signals/` | GitHub Pages static read |

## Safety

- `executable=false`, `live_trading=false`, no mint, no signing
- ChatGPT external weight cap: **15%**
- Sentinel veto remains absolute
- Catalog: **120** signal **definitions**; only evidence-backed IDs are scored as `observed_unverified`

## Run

Generate a public documentary edition from a reviewed JSON array of source records:

```bash
python3 services/signals-worker/generate_daily_signal.py --documentary reviewed-sources.json
python3 services/signals-worker/verify_pages_signals.py apps/frontend/public
```

Records must include source ID, publication and collection dates, reuse license,
independence group, original URL and documented observation. Commit both file pairs
together for review. The normal Pages publication workflow verifies the pair before deployment.

Run a local paper-only analysis without modifying either public mirror:

```bash
python3 services/signals-worker/generate_daily_signal.py --paper-output-dir "$(mktemp -d)"
```

The scheduled workflow at 08:00 UTC runs paper analysis in a temporary directory.
It cannot push to the repository or update the public edition. The public edition
stays at the last reviewed documentary issue until a new one is published.
